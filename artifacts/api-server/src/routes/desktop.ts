import { Router, type IRouter } from "express";
import { spawn } from "node:child_process";
import { z } from "zod";
import {
  ProgramsFileSchema,
  readPrograms,
  writePrograms,
} from "../lib/desktop-programs";

const router: IRouter = Router();

const LaunchSchema = z.object({
  command: z.string().min(1).max(2000),
});

router.get("/desktop/programs", async (req, res) => {
  try {
    const programs = await readPrograms();
    res.json({ programs });
  } catch (err) {
    req.log.error({ err }, "Failed to read desktop programs");
    res.status(500).json({ error: "Failed to read programs" });
  }
});

router.put("/desktop/programs", async (req, res) => {
  const result = ProgramsFileSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Invalid payload", details: result.error.issues });
    return;
  }
  try {
    const programs = await writePrograms(result.data.programs);
    res.json({ programs });
  } catch (err) {
    req.log.error({ err }, "Failed to write desktop programs");
    res.status(500).json({ error: "Failed to save programs" });
  }
});

router.post("/desktop/launch", (req, res) => {
  const result = LaunchSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }
  const display = process.env["VNC_DISPLAY_NUM"]
    ? `:${process.env["VNC_DISPLAY_NUM"]}`
    : ":1";
  try {
    const child = spawn("bash", ["-lc", result.data.command], {
      detached: true,
      stdio: "ignore",
      env: { ...process.env, DISPLAY: display },
    });
    child.unref();
    req.log.info({ command: result.data.command, display }, "Launched program");
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to launch program");
    res.status(500).json({ error: "Failed to launch program" });
  }
});

export default router;
