import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, Plug, Monitor, Bookmark, Zap, Settings2 } from "lucide-react";
import {
  type SavedConnection,
  loadSavedConnections,
  deleteConnection,
} from "@/lib/saved-connections";
import { DesktopProgramsDialog } from "@/components/DesktopProgramsDialog";

export type ConnectParams = {
  host: string;
  port: number;
  password: string;
  viewOnly: boolean;
  name: string;
  remember: boolean;
};

type Props = {
  onConnect: (params: ConnectParams) => void;
  initialError?: string | null;
};

export function ConnectionForm({ onConnect, initialError }: Props) {
  const [host, setHost] = useState("");
  const [port, setPort] = useState("5900");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [viewOnly, setViewOnly] = useState(false);
  const [remember, setRemember] = useState(false);
  const [saved, setSaved] = useState<SavedConnection[]>([]);
  const [selectedSavedId, setSelectedSavedId] = useState<string>("");
  const [programsOpen, setProgramsOpen] = useState(false);

  useEffect(() => {
    setSaved(loadSavedConnections());
  }, []);

  const refreshSaved = () => setSaved(loadSavedConnections());

  const applySaved = (id: string) => {
    setSelectedSavedId(id);
    const conn = saved.find((c) => c.id === id);
    if (!conn) return;
    setHost(conn.host);
    setPort(String(conn.port));
    setName(conn.name);
    setViewOnly(conn.viewOnly);
    setPassword("");
  };

  const handleDelete = (id: string) => {
    deleteConnection(id);
    refreshSaved();
    if (selectedSavedId === id) {
      setSelectedSavedId("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const portNum = Number(port);
    if (!host.trim() || !Number.isInteger(portNum) || portNum <= 0 || portNum > 65535) {
      return;
    }
    onConnect({
      host: host.trim(),
      port: portNum,
      password,
      viewOnly,
      name: name.trim() || `${host.trim()}:${portNum}`,
      remember,
    });
  };

  const handleQuickLocal = () => {
    onConnect({
      host: "localhost",
      port: 5901,
      password: "replit",
      viewOnly: false,
      name: "Replit desktop",
      remember: false,
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-accent/30">
      <DesktopProgramsDialog
        open={programsOpen}
        onOpenChange={setProgramsOpen}
      />
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2">
          <div className="size-10 rounded-md bg-primary text-primary-foreground flex items-center justify-center shadow-md">
            <Monitor className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">VNC Viewer</h1>
            <p className="text-xs text-muted-foreground">Browser-based remote desktop</p>
          </div>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Connect to a VNC server</CardTitle>
            <CardDescription>
              Enter the address and credentials of a reachable VNC server.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="secondary"
              className="mb-3 w-full justify-start gap-2 border border-primary/30 bg-accent/60 text-accent-foreground hover:bg-accent"
              onClick={handleQuickLocal}
            >
              <Zap className="size-4 text-primary" />
              <div className="flex flex-col items-start text-left">
                <span className="text-sm font-medium leading-tight">
                  Connect to the Replit desktop
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  localhost:5901 — built-in VNC server (password: replit)
                </span>
              </div>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mb-5 w-full justify-center gap-2 text-muted-foreground hover:text-foreground"
              onClick={() => setProgramsOpen(true)}
            >
              <Settings2 className="size-4" />
              Manage desktop programs &amp; autostart
            </Button>

            <div className="relative mb-5">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-card px-2 text-xs uppercase tracking-wider text-muted-foreground">
                  or connect to another server
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {saved.length > 0 && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Bookmark className="size-3.5" /> Saved connections
                  </Label>
                  <div className="flex gap-2">
                    <Select value={selectedSavedId} onValueChange={applySaved}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Pick a saved connection..." />
                      </SelectTrigger>
                      <SelectContent>
                        {saved.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name} ({c.host}:{c.port})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedSavedId && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => handleDelete(selectedSavedId)}
                        title="Delete saved connection"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="host">Host</Label>
                  <Input
                    id="host"
                    placeholder="192.168.1.10 or vnc.example.com"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="port">Port</Label>
                  <Input
                    id="port"
                    type="number"
                    min={1}
                    max={65535}
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="VNC server password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <p className="text-xs text-muted-foreground">
                  Leave blank if the server has no authentication.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Label (optional)</Label>
                <Input
                  id="name"
                  placeholder="Home server"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label htmlFor="viewonly" className="mb-1 block">View-only mode</Label>
                  <p className="text-xs text-muted-foreground">
                    Display the screen but don't send mouse or keyboard.
                  </p>
                </div>
                <Switch id="viewonly" checked={viewOnly} onCheckedChange={setViewOnly} />
              </div>

              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label htmlFor="remember" className="mb-1 block">Remember server</Label>
                  <p className="text-xs text-muted-foreground">
                    Save host, port, and label in this browser. Passwords are never stored.
                  </p>
                </div>
                <Switch id="remember" checked={remember} onCheckedChange={setRemember} />
              </div>

              {initialError && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  {initialError}
                </div>
              )}

              <Button type="submit" className="w-full gap-2">
                <Plug className="size-4" />
                Connect
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Your browser connects to a built-in WebSocket bridge that forwards traffic to the VNC
          server. The target must be reachable from this server.
        </p>
      </div>
    </div>
  );
}
