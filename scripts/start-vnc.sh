#!/usr/bin/env bash
set -euo pipefail

DISPLAY_NUM=${VNC_DISPLAY:-1}
GEOMETRY=${VNC_GEOMETRY:-1280x800}
DEPTH=${VNC_DEPTH:-24}
VNC_DIR="${HOME}/.vnc"
PASSWD_FILE="${VNC_DIR}/passwd"
PASSWORD=${VNC_PASSWORD:-replit}

mkdir -p "${VNC_DIR}"

if [[ ! -f "${PASSWD_FILE}" || -n "${VNC_PASSWORD:-}" ]]; then
  echo "[vnc] writing password file at ${PASSWD_FILE}"
  printf '%s\n%s\n' "${PASSWORD}" "${PASSWORD}" | vncpasswd -f > "${PASSWD_FILE}"
  chmod 600 "${PASSWD_FILE}"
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

# Launch a window manager and a terminal so the desktop isn't empty
fluxbox >/dev/null 2>&1 &
sleep 0.5
xterm -geometry 100x30+50+50 -title "Replit Shell" -e bash -l >/dev/null 2>&1 &

echo "[vnc] ready: connect to localhost:${PORT} (password: configured via VNC_PASSWORD or 'replit')"

wait "${XVNC_PID}"
