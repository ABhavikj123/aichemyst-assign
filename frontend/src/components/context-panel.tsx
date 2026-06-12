"use client";

import { useMemo, useState } from "react";
import { useDeferredJson } from "@/hooks/use-deferred-json";
import type { FocusTarget } from "@/lib/state/agent-state";
import { selectContexts } from "@/lib/state/selectors";
import type { AgentState, ContextState } from "@/lib/state/agent-state";
import { ContextDiffSummary } from "./context-diff-summary";
import { JsonTree } from "./json-tree";

interface ContextPanelProps {
  readonly state: AgentState;
  readonly focus: FocusTarget | null;
  readonly onFocus: (focus: FocusTarget) => void;
}

export function ContextPanel({ state, focus, onFocus }: ContextPanelProps) {
  const contexts = selectContexts(state);
  const [collapsed, setCollapsed] = useState(false);
  const [manualSelection, setManualSelection] = useState<{ readonly contextId: string | null; readonly index: number }>({ contextId: null, index: 0 });
  const focusSelection = focus?.kind === "context" ? { contextId: focus.contextId, index: focus.snapshotIndex } : null;
  const requestedSelection = focusSelection ?? manualSelection;
  const selectedContext = useMemo(() => pickContext(contexts, requestedSelection.contextId), [contexts, requestedSelection.contextId]);
  const selectedIndex = selectedContext ? Math.max(0, Math.min(requestedSelection.index, selectedContext.snapshots.length - 1)) : 0;
  const snapshot = selectedContext?.snapshots[selectedIndex] ?? null;
  const deferredData = useDeferredJson(snapshot?.data ?? {});

  return (
    <section className={["flex min-h-0 flex-col overflow-hidden", collapsed ? "h-12 flex-none" : "flex-1"].join(" ")}>
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-zinc-200 px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-zinc-950">Context Inspector</h2>
          <p className="truncate text-xs text-zinc-500">{contexts.length} contexts</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {selectedContext ? <span className="rounded border border-zinc-200 px-2 py-1 text-xs text-zinc-500">seq {snapshot?.seq ?? 0}</span> : null}
          <button type="button" onClick={() => setCollapsed((value) => !value)} className="h-8 rounded border border-zinc-300 px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50">
            {collapsed ? "Open" : "Close"}
          </button>
        </div>
      </div>
      {collapsed ? null : selectedContext && snapshot ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="p-3">
            <select
              value={selectedContext.contextId}
              onChange={(event) => {
                setManualSelection({ contextId: event.target.value, index: 0 });
                onFocus({ kind: "context", contextId: event.target.value, snapshotIndex: 0 });
              }}
              className="h-9 w-full rounded-md border border-zinc-300 bg-white px-2 text-sm text-zinc-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {contexts.map((context) => (
                <option key={context.contextId} value={context.contextId}>
                  {context.contextId}
                </option>
              ))}
            </select>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0, selectedIndex - 1);
                  setManualSelection({ contextId: selectedContext.contextId, index: next });
                  onFocus({ kind: "context", contextId: selectedContext.contextId, snapshotIndex: next });
                }}
                className="h-8 rounded border border-zinc-300 px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Prev
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(0, selectedContext.snapshots.length - 1)}
                value={selectedIndex}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setManualSelection({ contextId: selectedContext.contextId, index: next });
                  onFocus({ kind: "context", contextId: selectedContext.contextId, snapshotIndex: next });
                }}
                className="min-w-0 flex-1"
              />
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(selectedContext.snapshots.length - 1, selectedIndex + 1);
                  setManualSelection({ contextId: selectedContext.contextId, index: next });
                  onFocus({ kind: "context", contextId: selectedContext.contextId, snapshotIndex: next });
                }}
                className="h-8 rounded border border-zinc-300 px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Next
              </button>
              <span className="w-12 text-right text-xs text-zinc-500">
                {selectedIndex + 1}/{selectedContext.snapshots.length}
              </span>
            </div>
          </div>
          <ContextDiffSummary diff={snapshot.diff} />
          <div className="p-3">
            <JsonTree value={deferredData} diffByPath={snapshot.diff.byPath} />
          </div>
        </div>
      ) : (
        <div className="p-4 text-sm text-zinc-500">No context snapshots yet.</div>
      )}
    </section>
  );
}

function pickContext(contexts: readonly ContextState[], selectedContextId: string | null): ContextState | null {
  if (selectedContextId) return contexts.find((context) => context.contextId === selectedContextId) ?? null;
  return contexts.at(-1) ?? null;
}
