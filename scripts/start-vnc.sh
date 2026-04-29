#!/usr/bin/env bash
set -euo pipefail

DISPLAY_NUM=${VNC_DISPLAY:-1}
GEOMETRY=${VNC_GEOMETRY:-1280x800}
DEPTH=${VNC_DEPTH:-24}
VNC_DIR="${HOME}/.vnc"
PASSWD_FILE="${VNC_DIR}/passwd"
AUTOSTART_FILE="${VNC_DIR}/autostart.json"
PASSWORD=${VNC_PASSWORD:-replit}

mkdir -p "${VNC_DIR}"

if [[ ! -f "${PASSWD_FILE}" || -n "${VNC_PASSWORD:-}" ]]; then
  echo "[vnc] writing password file at ${PASSWD_FILE}"
  printf '%s\n%s\n' "${PASSWORD}" "${PASSWORD}" | vncpasswd -f > "${PASSWD_FILE}"
  chmod 600 "${PASSWD_FILE}"
fi

# Seed the autostart file with sensible defaults if it doesn't exist yet
if [[ ! -f "${AUTOSTART_FILE}" ]]; then
  echo "[vnc] creating default autostart file at ${AUTOSTART_FILE}"
  cat > "${AUTOSTART_FILE}" <<'JSON'
{
  "programs": [
    {
      "id": "chromium",
      "name": "Chromium",
      "command": "chromium --no-sandbox --no-first-run --no-default-browser-check --disable-dev-shm-usage --disable-blink-features=AutomationControlled --user-data-dir=\"$HOME/.config/chromium-vnc\" --start-maximized",
      "enabled": true
    },
    {
      "id": "firefox",
      "name": "Firefox",
      "command": "firefox",
      "enabled": false
    },
    {
      "id": "brave",
      "name": "Brave",
      "command": "brave --no-sandbox --no-first-run --disable-dev-shm-usage --user-data-dir=\"$HOME/.config/brave-vnc\" --start-maximized",
      "enabled": false
    }
  ]
}
JSON
fi

LOCK_FILE="/tmp/.X${DISPLAY_NUM}-lock"
SOCKET_FILE="/tmp/.X11-unix/X${DISPLAY_NUM}"
if [[ -e "${LOCK_FILE}" || -e "${SOCKET_FILE}" ]]; then
  echo "[vnc] cleaning up stale display :${DISPLAY_NUM}"
  rm -f "${LOCK_FILE}" "${SOCKET_FILE}" || true
fi

PORT=$((5900 + DISPLAY_NUM))
echo "[vnc] starting Xvnc on display :${DISPLAY_NUM} (port ${PORT}), geometry ${GEOMETRY}"

Xvnc ":${DISPLAY_NUM}" \
  -geometry "${GEOMETRY}" \
  -depth "${DEPTH}" \
  -rfbport "${PORT}" \
  -rfbauth "${PASSWD_FILE}" \
  -localhost no \
  -SecurityTypes VncAuth \
  -AlwaysShared \
  -desktop "Replit-VNC" &
XVNC_PID=$!

cleanup() {
  echo "[vnc] shutting down (pid ${XVNC_PID})"
  kill "${XVNC_PID}" 2>/dev/null || true
  wait "${XVNC_PID}" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# Wait for the X server to be ready
for _ in $(seq 1 50); do
  if [[ -S "${SOCKET_FILE}" ]]; then break; fi
  sleep 0.1
done

export DISPLAY=":${DISPLAY_NUM}"

# Write a fluxbox menu so the user can relaunch apps from the right-click menu
FB_DIR="${HOME}/.fluxbox"
mkdir -p "${FB_DIR}"
cat > "${FB_DIR}/menu" <<'EOF'
[begin] (Replit Desktop)
  [submenu] (Browsers)
    [exec] (Chromium) {chromium --no-sandbox --no-first-run --disable-dev-shm-usage --disable-blink-features=AutomationControlled --user-data-dir=$HOME/.config/chromium-vnc --start-maximized}
    [exec] (Firefox) {firefox}
    [exec] (Brave) {brave --no-sandbox --no-first-run --disable-dev-shm-usage --user-data-dir=$HOME/.config/brave-vnc --start-maximized}
  [end]
  [exec] (Terminal) {xterm -geometry 100x30 -title "Replit Shell" -e bash -l}
  [separator]
  [submenu] (Fluxbox)
    [config] (Configure)
    [reconfig] (Reload config)
    [restart] (Restart fluxbox)
  [end]
  [exit] (Exit)
[end]
EOF

# Launch a window manager and a terminal so the desktop isn't empty
fluxbox >/dev/null 2>&1 &
sleep 0.6
xterm -geometry 100x30+50+50 -title "Replit Shell" -e bash -l >/dev/null 2>&1 &

# Read the autostart file and launch every enabled program
launch_autostart() {
  if ! command -v jq >/dev/null; then
    echo "[vnc] jq not available — skipping autostart"
    return
  fi
  local count
  count=$(jq '.programs | length' "${AUTOSTART_FILE}" 2>/dev/null || echo 0)
  for ((i = 0; i < count; i++)); do
    local enabled name cmd
    enabled=$(jq -r ".programs[$i].enabled" "${AUTOSTART_FILE}")
    if [[ "${enabled}" != "true" ]]; then
      continue
    fi
    name=$(jq -r ".programs[$i].name" "${AUTOSTART_FILE}")
    cmd=$(jq -r ".programs[$i].command" "${AUTOSTART_FILE}")
    echo "[vnc] autostart: ${name}"
    bash -lc "${cmd}" >/dev/null 2>&1 &
    sleep 0.4
  done
}

sleep 0.4
launch_autostart

echo "[vnc] ready: connect to localhost:${PORT} (password: configured via VNC_PASSWORD or 'replit')"

wait "${XVNC_PID}"
