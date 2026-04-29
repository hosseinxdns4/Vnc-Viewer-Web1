import { createServer, type Server as HttpServer } from "node:http";
import { Socket } from "node:net";
import { WebSocketServer, type WebSocket } from "ws";
import { logger } from "./logger";

const VNC_PROXY_PATH = "/ws/vnc";

const ALLOWED_PORTS = (() => {
  const raw = process.env["VNC_ALLOWED_PORTS"]?.trim();
  if (!raw) {
    return null;
  }
  return raw
    .split(",")
    .map((p) => Number(p.trim()))
    .filter((n) => Number.isInteger(n) && n > 0 && n < 65536);
})();

function isPortAllowed(port: number): boolean {
  if (!ALLOWED_PORTS || ALLOWED_PORTS.length === 0) {
    return port > 0 && port < 65536;
  }
  return ALLOWED_PORTS.includes(port);
}

export function attachVncProxy(httpServer: HttpServer): void {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname !== VNC_PROXY_PATH) {
      return;
    }

    const host = url.searchParams.get("host");
    const portRaw = url.searchParams.get("port");

    if (!host) {
      socket.write("HTTP/1.1 400 Bad Request\r\n\r\nMissing host parameter\n");
      socket.destroy();
      return;
    }

    const port = Number(portRaw ?? "5900");
    if (!Number.isInteger(port) || !isPortAllowed(port)) {
      socket.write("HTTP/1.1 400 Bad Request\r\n\r\nInvalid or disallowed port\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      handleVncConnection(ws, host, port);
    });
  });
}

function handleVncConnection(ws: WebSocket, host: string, port: number): void {
  logger.info({ host, port }, "VNC proxy: client connected, dialing target");

  const tcp = new Socket();
  let tcpConnected = false;

  const queuedFromClient: Buffer[] = [];

  ws.on("message", (data) => {
    const buf = toBuffer(data);
    if (!tcpConnected) {
      queuedFromClient.push(buf);
      return;
    }
    tcp.write(buf);
  });

  ws.on("close", () => {
    logger.info({ host, port }, "VNC proxy: client disconnected");
    tcp.destroy();
  });

  ws.on("error", (err) => {
    logger.warn({ err: err.message }, "VNC proxy: ws error");
    tcp.destroy();
  });

  tcp.on("connect", () => {
    tcpConnected = true;
    logger.info({ host, port }, "VNC proxy: connected to VNC server");
    for (const buf of queuedFromClient) {
      tcp.write(buf);
    }
    queuedFromClient.length = 0;
  });

  tcp.on("data", (data) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  });

  tcp.on("close", () => {
    logger.info({ host, port }, "VNC proxy: target closed connection");
    if (ws.readyState === ws.OPEN || ws.readyState === ws.CONNECTING) {
      ws.close(1000, "VNC server closed connection");
    }
  });

  tcp.on("error", (err) => {
    logger.warn(
      { host, port, err: err.message },
      "VNC proxy: target connection error",
    );
    if (ws.readyState === ws.OPEN || ws.readyState === ws.CONNECTING) {
      ws.close(1011, `VNC connect error: ${err.message}`);
    }
  });

  tcp.connect(port, host);
}

function toBuffer(data: unknown): Buffer {
  if (Buffer.isBuffer(data)) return data;
  if (data instanceof ArrayBuffer) return Buffer.from(data);
  if (Array.isArray(data)) return Buffer.concat(data.map(toBuffer));
  if (typeof data === "string") return Buffer.from(data, "utf8");
  return Buffer.from(String(data));
}

export { createServer };
