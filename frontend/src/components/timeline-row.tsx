"use client";

import type { FocusTarget, TimelineEntry } from "@/lib/state/agent-state";

interface TimelineRowProps {
  readonly entry: TimelineEntry;
  readonly expanded: boolean;
  readonly focused: boolean;
  readonly focus: FocusTarget | null;
  readonly onClick: (entry: TimelineEntry) => void;
  readonly onToggle: (id: string) => void;
}

export function TimelineRow({ entry, expanded, focused, onClick, onToggle }: TimelineRowProps) {
  if (entry.kind === "token_group") {
    const duration = Math.max(0, entry.endedAt - entry.startedAt);
    return (
      <div className={rowClass(focused)}>
        <button type="button" onClick={() => onClick(entry)} className="block w-full text-left">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-medium text-zinc-950">Streamed {entry.tokenCount} tokens</p>
            <span className="shrink-0 text-xs text-zinc-500">{formatDuration(duration)}</span>
          </div>
          <p className="mt-1 truncate text-xs text-zinc-500">
            seq {entry.startSeq}-{entry.endSeq}
          </p>
        </button>
        <button type="button" onClick={() => onToggle(entry.id)} className="mt-2 text-xs font-medium text-blue-700 hover:text-blue-900">
          {expanded ? "Collapse" : "Expand"}
        </button>
        {expanded ? <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-zinc-50 p-2 font-mono text-xs leading-5 text-zinc-800">{entry.text}</pre> : null}
      </div>
    );
  }

  const linkedTool = entry.type === "TOOL_CALL" || entry.type === "TOOL_RESULT";

  return (
    <button type="button" onClick={() => onClick(entry)} className={[rowClass(focused), "block w-full text-left", linkedTool ? "border-l-4 border-l-blue-300" : ""].join(" ")}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-medium text-zinc-950">{entry.label}</p>
        <span className="shrink-0 text-xs text-zinc-500">{entry.seq ? `#${entry.seq}` : ""}</span>
      </div>
      <p className="mt-1 truncate text-xs text-zinc-500">{entry.type}</p>
      {entry.callId ? <p className="mt-1 truncate text-xs text-blue-700">{entry.callId}</p> : null}
    </button>
  );
}

function rowClass(focused: boolean): string {
  return ["rounded-md border p-3", focused ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-zinc-200 bg-white"].join(" ");
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}
