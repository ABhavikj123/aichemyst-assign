"use client";

import { useEffect, useRef } from "react";
import type { ToolBlock } from "@/lib/state/agent-state";

interface ToolCardProps {
  readonly block: ToolBlock;
  readonly focused: boolean;
  readonly onRendered: (callId: string) => void;
  readonly onFocus: (callId: string) => void;
}

export function ToolCard({ block, focused, onRendered, onFocus }: ToolCardProps) {
  const acknowledged = useRef(false);

  useEffect(() => {
    if (acknowledged.current) return;
    acknowledged.current = true;
    onRendered(block.callId);
  }, [block.callId, onRendered]);

  return (
    <button
      type="button"
      onClick={() => onFocus(block.callId)}
      className={["w-full rounded-md border bg-white p-3 text-left shadow-sm transition", focused ? "border-blue-500 ring-2 ring-blue-100" : "border-zinc-200 hover:border-zinc-300"].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-zinc-950">{block.toolName}</p>
          <p className="truncate text-xs text-zinc-500">{block.callId}</p>
        </div>
        <span className="shrink-0 rounded border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600">{block.status === "complete" ? "Complete" : "Waiting"}</span>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <JsonBox label="Args" value={block.args} />
        <JsonBox label="Result" value={block.result} />
      </div>
    </button>
  );
}

function JsonBox({ label, value }: { readonly label: string; readonly value: unknown }) {
  return (
    <div className="min-w-0 rounded border border-zinc-200 bg-zinc-50">
      <div className="border-b border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-500">{label}</div>
      <pre className="max-h-36 overflow-auto whitespace-pre-wrap break-words p-2 font-mono text-xs leading-5 text-zinc-800">{value === null ? "Pending" : JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}
