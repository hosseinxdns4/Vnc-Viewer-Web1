import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Plus,
  Trash2,
  Play,
  Save,
  Loader2,
  Settings2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  type Program,
  fetchPrograms,
  savePrograms,
  launchCommand,
  newProgramId,
} from "@/lib/desktop-api";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "saving" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export function DesktopProgramsDialog({ open, onOpenChange }: Props) {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    if (!open) return;
    setStatus({ kind: "loading" });
    fetchPrograms()
      .then((list) => {
        setPrograms(list);
        setStatus({ kind: "idle" });
      })
      .catch((err: Error) =>
        setStatus({ kind: "error", message: err.message }),
      );
  }, [open]);

  const updateProgram = (id: string, patch: Partial<Program>) => {
    setPrograms((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
  };

  const removeProgram = (id: string) => {
    setPrograms((prev) => prev.filter((p) => p.id !== id));
  };

  const addProgram = () => {
    setPrograms((prev) => [
      ...prev,
      {
        id: newProgramId(),
        name: "New program",
        command: "",
        enabled: false,
      },
    ]);
  };

  const handleSave = async () => {
    setStatus({ kind: "saving" });
    try {
      const cleaned = programs
        .map((p) => ({
          ...p,
          name: p.name.trim() || "Untitled",
          command: p.command.trim(),
        }))
        .filter((p) => p.command.length > 0);
      const saved = await savePrograms(cleaned);
      setPrograms(saved);
      setStatus({
        kind: "success",
        message:
          "Saved. Restart the VNC server workflow to apply autostart changes.",
      });
    } catch (err) {
      setStatus({ kind: "error", message: (err as Error).message });
    }
  };

  const handleLaunch = async (program: Program) => {
    if (!program.command.trim()) return;
    setStatus({ kind: "loading" });
    try {
      await launchCommand(program.command);
      setStatus({
        kind: "success",
        message: `Launched “${program.name}” on the desktop.`,
      });
    } catch (err) {
      setStatus({ kind: "error", message: (err as Error).message });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="size-5 text-primary" />
            Desktop programs
          </DialogTitle>
          <DialogDescription>
            Manage the commands that run when the Replit desktop boots. You can
            also launch any of them right now without restarting.
          </DialogDescription>
        </DialogHeader>

        {status.kind === "loading" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
            <Loader2 className="size-4 animate-spin" /> Loading…
          </div>
        )}

        {status.kind === "error" && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="size-4 mt-0.5 shrink-0" />
            <span>{status.message}</span>
          </div>
        )}

        {status.kind === "success" && (
          <div className="flex items-start gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-4 mt-0.5 shrink-0" />
            <span>{status.message}</span>
          </div>
        )}

        <div className="space-y-4">
          {programs.length === 0 && status.kind !== "loading" && (
            <p className="text-sm text-muted-foreground italic">
              No programs configured yet. Add one below.
            </p>
          )}

          {programs.map((program, idx) => (
            <div key={program.id}>
              {idx > 0 && <Separator className="mb-4" />}
              <div className="space-y-3 rounded-lg border bg-card/40 p-3">
                <div className="flex items-start gap-3">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor={`name-${program.id}`}>Name</Label>
                    <Input
                      id={`name-${program.id}`}
                      value={program.name}
                      placeholder="e.g. Chromium"
                      onChange={(e) =>
                        updateProgram(program.id, { name: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex flex-col items-end gap-2 pt-6">
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor={`enabled-${program.id}`}
                        className="text-xs"
                      >
                        Autostart
                      </Label>
                      <Switch
                        id={`enabled-${program.id}`}
                        checked={program.enabled}
                        onCheckedChange={(v) =>
                          updateProgram(program.id, { enabled: v })
                        }
                      />
                    </div>
                    {program.enabled && (
                      <Badge variant="secondary" className="text-[10px]">
                        on boot
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor={`cmd-${program.id}`}>Shell command</Label>
                  <Textarea
                    id={`cmd-${program.id}`}
                    value={program.command}
                    placeholder='e.g. firefox "https://example.com"'
                    rows={2}
                    className="font-mono text-xs"
                    onChange={(e) =>
                      updateProgram(program.id, { command: e.target.value })
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => handleLaunch(program)}
                    disabled={!program.command.trim()}
                  >
                    <Play className="size-3.5" /> Launch now
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeProgram(program.id)}
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                </div>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={addProgram}
          >
            <Plus className="size-4" /> Add program
          </Button>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={status.kind === "saving"}
          >
            {status.kind === "saving" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
