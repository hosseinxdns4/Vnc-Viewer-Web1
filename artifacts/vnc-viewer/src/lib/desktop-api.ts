const API_BASE = `${import.meta.env.BASE_URL}api/desktop`.replace(/\/+/g, "/");

export type Program = {
  id: string;
  name: string;
  command: string;
  enabled: boolean;
};

export async function fetchPrograms(): Promise<Program[]> {
  const r = await fetch(`/api/desktop/programs`, {
    headers: { Accept: "application/json" },
  });
  if (!r.ok) throw new Error(`Failed to load programs (${r.status})`);
  const data = (await r.json()) as { programs: Program[] };
  return data.programs;
}

export async function savePrograms(programs: Program[]): Promise<Program[]> {
  const r = await fetch(`/api/desktop/programs`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ programs }),
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(text || `Failed to save (${r.status})`);
  }
  const data = (await r.json()) as { programs: Program[] };
  return data.programs;
}

export async function launchCommand(command: string): Promise<void> {
  const r = await fetch(`/api/desktop/launch`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ command }),
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(text || `Failed to launch (${r.status})`);
  }
}

export function newProgramId(): string {
  return `prog_${Math.random().toString(36).slice(2, 10)}`;
}

void API_BASE;
