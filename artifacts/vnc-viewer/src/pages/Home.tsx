import { useState } from "react";
import { ConnectionForm, type ConnectParams } from "@/components/ConnectionForm";
import { VncScreen } from "@/components/VncScreen";
import { saveConnection } from "@/lib/saved-connections";

type Session = {
  host: string;
  port: number;
  password: string;
  viewOnly: boolean;
  label: string;
};

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = (params: ConnectParams) => {
    if (params.remember) {
      saveConnection({
        name: params.name,
        host: params.host,
        port: params.port,
        viewOnly: params.viewOnly,
      });
    }
    setError(null);
    setSession({
      host: params.host,
      port: params.port,
      password: params.password,
      viewOnly: params.viewOnly,
      label: params.name,
    });
  };

  const handleDisconnect = (reason?: string) => {
    if (reason) setError(reason);
    setSession(null);
  };

  if (session) {
    return (
      <VncScreen
        host={session.host}
        port={session.port}
        password={session.password}
        viewOnly={session.viewOnly}
        label={session.label}
        onDisconnect={handleDisconnect}
      />
    );
  }

  return <ConnectionForm onConnect={handleConnect} initialError={error} />;
}
