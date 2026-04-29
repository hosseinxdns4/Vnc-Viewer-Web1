import { useEffect, useRef, useState } from "react";
// @ts-expect-error - @novnc/novnc lacks bundled type declarations
import RFB from "@novnc/novnc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Maximize2,
  Minimize2,
  Power,
  Keyboard,
  Loader2,
  Monitor,
  AlertCircle,
} from "lucide-react";

type Props = {
  host: string;
  port: number;
  password: string;
  viewOnly: boolean;
  label: string;
  onDisconnect: (reason?: string) => void;
};

type Status = "connecting" | "connected" | "disconnected" | "error";

export function VncScreen({ host, port, password, viewOnly, label, onDisconnect }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rfbRef = useRef<any>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [desktopName, setDesktopName] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${proto}//${window.location.host}/ws/vnc?host=${encodeURIComponent(
      host,
    )}&port=${encodeURIComponent(String(port))}`;

    const rfb: any = new RFB(containerRef.current, wsUrl, {
      credentials: { password },
    });

    rfb.viewOnly = viewOnly;
    rfb.scaleViewport = true;
    rfb.resizeSession = false;
    rfb.background = "rgb(15, 18, 24)";
    rfb.showDotCursor = true;

    rfbRef.current = rfb;

    const onConnect = () => {
      setStatus("connected");
      setErrorMsg(null);
    };

    const onDisconnectEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ clean: boolean; reason?: string }>).detail;
      const cleanly = detail?.clean ?? false;
      const reason = detail?.reason;
      if (cleanly) {
        setStatus("disconnected");
      } else {
        setStatus("error");
        setErrorMsg(reason || "Connection lost.");
      }
    };

    const onCredsRequired = () => {
      setStatus("error");
      setErrorMsg("Password required or password incorrect.");
      try {
        rfb.disconnect();
      } catch {
        /* ignore */
      }
    };

    const onSecurityFailure = (e: Event) => {
      const detail = (e as CustomEvent<{ status: number; reason?: string }>).detail;
      setStatus("error");
      setErrorMsg(detail?.reason || "Authentication failed.");
    };

    const onDesktopName = (e: Event) => {
      const detail = (e as CustomEvent<{ name: string }>).detail;
      if (detail?.name) setDesktopName(detail.name);
    };

    rfb.addEventListener("connect", onConnect);
    rfb.addEventListener("disconnect", onDisconnectEvt);
    rfb.addEventListener("credentialsrequired", onCredsRequired);
    rfb.addEventListener("securityfailure", onSecurityFailure);
    rfb.addEventListener("desktopname", onDesktopName);

    return () => {
      rfb.removeEventListener("connect", onConnect);
      rfb.removeEventListener("disconnect", onDisconnectEvt);
      rfb.removeEventListener("credentialsrequired", onCredsRequired);
      rfb.removeEventListener("securityfailure", onSecurityFailure);
      rfb.removeEventListener("desktopname", onDesktopName);
      try {
        rfb.disconnect();
      } catch {
        /* ignore */
      }
      rfbRef.current = null;
    };
  }, [host, port, password, viewOnly]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.parentElement?.requestFullscreen?.().catch(() => {
        /* ignore */
      });
    } else {
      document.exitFullscreen?.().catch(() => {
        /* ignore */
      });
    }
  };

  const sendKey = (combo: string) => {
    const rfb = rfbRef.current;
    if (!rfb) return;
    switch (combo) {
      case "ctrl-alt-del":
        rfb.sendCtrlAltDel();
        break;
      case "ctrl-alt-f1":
        // 0xffe3 ctrl, 0xffe9 alt, 0xffbe F1
        rfb.sendKey(0xffe3, "ControlLeft", true);
        rfb.sendKey(0xffe9, "AltLeft", true);
        rfb.sendKey(0xffbe, "F1", true);
        rfb.sendKey(0xffbe, "F1", false);
        rfb.sendKey(0xffe9, "AltLeft", false);
        rfb.sendKey(0xffe3, "ControlLeft", false);
        break;
      case "alt-tab":
        rfb.sendKey(0xffe9, "AltLeft", true);
        rfb.sendKey(0xff09, "Tab", true);
        rfb.sendKey(0xff09, "Tab", false);
        rfb.sendKey(0xffe9, "AltLeft", false);
        break;
      case "super":
        rfb.sendKey(0xffeb, "MetaLeft", true);
        rfb.sendKey(0xffeb, "MetaLeft", false);
        break;
      case "escape":
        rfb.sendKey(0xff1b, "Escape", true);
        rfb.sendKey(0xff1b, "Escape", false);
        break;
    }
  };

  const handleDisconnect = () => {
    try {
      rfbRef.current?.disconnect();
    } catch {
      /* ignore */
    }
    onDisconnect();
  };

  const statusBadge = (() => {
    switch (status) {
      case "connecting":
        return (
          <Badge variant="secondary" className="gap-1.5">
            <Loader2 className="size-3 animate-spin" /> Connecting
          </Badge>
        );
      case "connected":
        return (
          <Badge className="gap-1.5 bg-emerald-500/15 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/15 dark:text-emerald-400">
            <span className="size-1.5 rounded-full bg-emerald-500" /> Connected
          </Badge>
        );
      case "disconnected":
        return <Badge variant="outline">Disconnected</Badge>;
      case "error":
        return (
          <Badge variant="destructive" className="gap-1.5">
            <AlertCircle className="size-3" /> Error
          </Badge>
        );
    }
  })();

  return (
    <div className="flex h-screen w-full flex-col bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/80 px-3 py-2 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary/15 text-primary">
            <Monitor className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">
              {desktopName || label}
            </div>
            <div className="truncate text-xs text-zinc-400">
              {host}:{port}
              {viewOnly && " · view-only"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {statusBadge}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                disabled={status !== "connected" || viewOnly}
              >
                <Keyboard className="size-4" />
                Send keys
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Special key combos</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => sendKey("ctrl-alt-del")}>
                Ctrl + Alt + Del
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => sendKey("ctrl-alt-f1")}>
                Ctrl + Alt + F1
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => sendKey("alt-tab")}>
                Alt + Tab
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => sendKey("super")}>
                Super (Win/Cmd) key
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => sendKey("escape")}>
                Escape
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
            onClick={toggleFullscreen}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="size-4" /> Exit fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="size-4" /> Fullscreen
              </>
            )}
          </Button>

          <Button
            variant="destructive"
            size="sm"
            className="gap-1.5"
            onClick={handleDisconnect}
          >
            <Power className="size-4" /> Disconnect
          </Button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div ref={containerRef} className="absolute inset-0" />

        {status === "connecting" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950/70">
            <div className="flex flex-col items-center gap-3 text-zinc-300">
              <Loader2 className="size-8 animate-spin" />
              <div className="text-sm">Connecting to {host}:{port}…</div>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/85 p-6">
            <div className="max-w-md rounded-lg border border-destructive/40 bg-zinc-900 p-6 text-center shadow-xl">
              <AlertCircle className="mx-auto mb-3 size-8 text-destructive" />
              <h3 className="mb-2 text-base font-semibold">Connection failed</h3>
              <p className="mb-4 text-sm text-zinc-400">{errorMsg}</p>
              <Button onClick={handleDisconnect} variant="secondary">
                Back to connection form
              </Button>
            </div>
          </div>
        )}

        {status === "disconnected" && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/85 p-6">
            <div className="max-w-md rounded-lg border border-zinc-800 bg-zinc-900 p-6 text-center shadow-xl">
              <Power className="mx-auto mb-3 size-8 text-zinc-400" />
              <h3 className="mb-2 text-base font-semibold">Session ended</h3>
              <p className="mb-4 text-sm text-zinc-400">
                The VNC server closed the connection.
              </p>
              <Button onClick={handleDisconnect} variant="secondary">
                Back to connection form
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
