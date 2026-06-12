"use client";

import { useMemo, useState } from "react";
import { useAutoscroll } from "@/hooks/use-autoscroll";
import type { FocusTarget, TimelineEntry, TimelineEventType } from "@/lib/state/agent-state";
import { selectTimelineEntries, type TimelineFilter as TimelineFilterValue } from "@/lib/state/selectors";
import type { AgentState } from "@/lib/state/agent-state";
import { TimelineFilter } from "./timeline-filter";
import { TimelineRow } from "./timeline-row";

interface TimelinePanelProps {
  readonly state: AgentState;
  readonly focus: FocusTarget | null;
  readonly onFocus: (focus: FocusTarget) => void;
}

export function TimelinePanel({ state, focus, onFocus }: TimelinePanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<ReadonlySet<TimelineEventType>>(new Set());
  const [expandedRows, setExpandedRows] = useState<ReadonlySet<string>>(new Set());
  const filter = useMemo<TimelineFilterValue>(() => ({ types: selectedTypes, search }), [search, selectedTypes]);
  const entries = selectTimelineEntries(state, filter);
  const { ref: scrollRef, onScroll } = useAutoscroll(entries.length);

  function toggleType(type: TimelineEventType) {
    const next = new Set(selectedTypes);
    if (next.has(type)) next.delete(type);
    else next.add(type);
    setSelectedTypes(next);
  }

  function toggleRow(id: string) {
    const next = new Set(expandedRows);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedRows(next);
  }

  function focusEntry(entry: TimelineEntry) {
    if (entry.kind === "token_group") {
      onFocus({ kind: "stream", streamId: entry.streamId, blockId: `text:${entry.streamId}:${entry.startSeq}` });
      return;
    }

    if (entry.callId) {
      onFocus({ kind: "tool", callId: entry.callId });
      return;
    }

    if (entry.contextId) {
      const context = state.contexts.get(entry.contextId);
      const index = context?.snapshots.findIndex((snapshot) => snapshot.seq === entry.seq) ?? -1;
      onFocus({ kind: "context", contextId: entry.contextId, snapshotIndex: Math.max(0, index) });
      return;
    }

    onFocus({ kind: "timeline", entryId: entry.id });
  }

  return (
    <section className={["flex min-h-0 flex-col overflow-hidden border-b border-zinc-200", collapsed ? "h-12 flex-none" : "flex-1"].join(" ")}>
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-zinc-200 px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-zinc-950">Trace Timeline</h2>
          <p className="truncate text-xs text-zinc-500">{state.timeline.entries.length} events</p>
        </div>
        <button type="button" onClick={() => setCollapsed((value) => !value)} className="h-8 rounded border border-zinc-300 px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50">
          {collapsed ? "Open" : "Close"}
        </button>
      </div>
      {collapsed ? null : (
        <>
          <TimelineFilter selectedTypes={selectedTypes} search={search} onTypeToggle={toggleType} onSearchChange={setSearch} />
          <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto p-3">
            <div className="flex flex-col gap-2">
              {entries.map((entry) => (
                <TimelineRow key={entry.id} entry={entry} expanded={expandedRows.has(entry.id)} focused={isFocused(entry, focus)} focus={focus} onClick={focusEntry} onToggle={toggleRow} />
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function isFocused(entry: TimelineEntry, focus: FocusTarget | null): boolean {
  if (!focus) return false;
  if (focus.kind === "timeline") return focus.entryId === entry.id;
  if (focus.kind === "tool" && entry.kind === "event") return entry.callId === focus.callId;
  if (focus.kind === "stream" && entry.kind === "token_group") return entry.streamId === focus.streamId;
  if (focus.kind === "context" && entry.kind === "event") return entry.contextId === focus.contextId && entry.seq !== null;
  return false;
}
