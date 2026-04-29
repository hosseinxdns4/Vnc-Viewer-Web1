import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { z } from "zod";

const STORE_DIR = path.join(os.homedir(), ".vnc");
const STORE_FILE = path.join(STORE_DIR, "autostart.json");

export const ProgramSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  command: z.string().min(1).max(2000),
  enabled: z.boolean(),
});

export const ProgramsFileSchema = z.object({
  programs: z.array(ProgramSchema).max(50),
});

export type Program = z.infer<typeof ProgramSchema>;

const DEFAULT_PROGRAMS: Program[] = [
  {
    id: "chromium",
    name: "Chromium",
    command:
      'chromium --no-sandbox --no-first-run --no-default-browser-check --disable-dev-shm-usage --disable-blink-features=AutomationControlled --user-data-dir="$HOME/.config/chromium-vnc" --start-maximized',
    enabled: true,
  },
  {
    id: "firefox",
    name: "Firefox",
    command: "firefox",
    enabled: false,
  },
  {
    id: "brave",
    name: "Brave",
    command:
      'brave --no-sandbox --no-first-run --disable-dev-shm-usage --user-data-dir="$HOME/.config/brave-vnc" --start-maximized',
    enabled: false,
  },
];

async function ensureStoreFile(): Promise<void> {
  try {
    await fs.access(STORE_FILE);
  } catch {
    await fs.mkdir(STORE_DIR, { recursive: true });
    await fs.writeFile(
      STORE_FILE,
      JSON.stringify({ programs: DEFAULT_PROGRAMS }, null, 2),
      "utf8",
    );
  }
}

export async function readPrograms(): Promise<Program[]> {
  await ensureStoreFile();
  const raw = await fs.readFile(STORE_FILE, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_PROGRAMS;
  }
  const result = ProgramsFileSchema.safeParse(parsed);
  if (!result.success) return DEFAULT_PROGRAMS;
  return result.data.programs;
}

export async function writePrograms(programs: Program[]): Promise<Program[]> {
  await fs.mkdir(STORE_DIR, { recursive: true });
  await fs.writeFile(
    STORE_FILE,
    JSON.stringify({ programs }, null, 2),
    "utf8",
  );
  return programs;
}
