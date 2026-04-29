export type SavedConnection = {
  id: string;
  name: string;
  host: string;
  port: number;
  viewOnly: boolean;
  createdAt: number;
};

const STORAGE_KEY = "vnc-viewer:saved-connections";

export function loadSavedConnections(): SavedConnection[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is SavedConnection =>
        c &&
        typeof c.id === "string" &&
        typeof c.name === "string" &&
        typeof c.host === "string" &&
        typeof c.port === "number",
    );
  } catch {
    return [];
  }
}

export function saveConnection(conn: Omit<SavedConnection, "id" | "createdAt">): SavedConnection {
  const all = loadSavedConnections();
  const newConn: SavedConnection = {
    ...conn,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };
  all.unshift(newConn);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, 20)));
  return newConn;
}

export function deleteConnection(id: string): void {
  const all = loadSavedConnections().filter((c) => c.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}
