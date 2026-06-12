"use client";

import type { TimelineEventType } from "@/lib/state/agent-state";

interface TimelineFilterProps {
  readonly selectedTypes: ReadonlySet<TimelineEventType>;
  readonly search: string;
  readonly onTypeToggle: (type: TimelineEventType) => void;
  readonly onSearchChange: (value: string) => void;
}

const types: readonly TimelineEventType[] = ["TOKEN", "TOOL_CALL", "TOOL_RESULT", "CONTEXT_SNAPSHOT", "PING", "PONG", "STREAM_END", "ERROR", "DUPLICATE", "PARSE_ERROR"];

export function TimelineFilter({ selectedTypes, search, onTypeToggle, onSearchChange }: TimelineFilterProps) {
  return (
    <div className="border-b border-zinc-200 p-3">
      <input
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search trace"
        className="h-9 w-full rounded-md border border-zinc-300 px-3 text-sm text-zinc-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
      <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
        {types.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onTypeToggle(type)}
            className={[
              "shrink-0 rounded border px-2 py-1 text-xs font-medium",
              selectedTypes.has(type) ? "border-zinc-950 bg-zinc-950 text-white" : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50",
            ].join(" ")}
          >
            {type}
          </button>
        ))}
      </div>
    </div>
  );
}
