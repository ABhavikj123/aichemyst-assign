"use client";

import type { ConnectionState } from "@/lib/state/agent-state";

interface ConnectionStatusProps {
  readonly connection: ConnectionState;
  readonly onConnect: () => void;
  readonly onDisconnect: () => void;
}

const labels: Record<ConnectionState["status"], string> = {
  idle: "Idle",
  connecting: "Connecting",
  connected: "Connected",
  reconnecting: "Reconnecting",
  resuming: "Resuming",
  disconnected: "Disconnected",
  failed: "Failed",
};

export function ConnectionStatus({ connection, onConnect, onDisconnect }: ConnectionStatusProps) {
  const active = connection.status === "connected" || connection.status === "resuming";
  const connecting = connection.status === "connecting" || connection.status === "reconnecting" || connection.status === "resuming";

  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className={["h-2.5 w-2.5 shrink-0 rounded-full", active ? "bg-emerald-500" : connection.status === "reconnecting" ? "bg-amber-500" : "bg-zinc-400"].join(" ")} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-zinc-950">{labels[connection.status]}</p>
          <p className="truncate text-xs text-zinc-500">
            processed seq {connection.lastRenderedSeq}
            {connection.attempt > 0 ? `, attempt ${connection.attempt}` : ""}
            {connection.lastError ? `, ${connection.lastError}` : ""}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {active || connecting ? (
          <button type="button" onClick={onDisconnect} className="h-8 rounded border border-zinc-300 px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-100">
            Disconnect
          </button>
        ) : (
          <button type="button" onClick={onConnect} className="h-8 rounded border border-zinc-300 px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-100">
            Connect
          </button>
        )}
      </div>
    </div>
  );
}
