"use client";

import type { JsonDiffResult } from "@/lib/protocol/json-diff";
import { pathKey } from "@/lib/protocol/json-diff";

interface ContextDiffSummaryProps {
  readonly diff: JsonDiffResult;
}

export function ContextDiffSummary({ diff }: ContextDiffSummaryProps) {
  const added = diff.entries.filter((entry) => entry.kind === "added");
  const removed = diff.entries.filter((entry) => entry.kind === "removed");
  const changed = diff.entries.filter((entry) => entry.kind === "changed");

  return (
    <div className="grid grid-cols-3 gap-2 border-b border-zinc-200 p-3">
      <Metric label="Added" value={added.length} tone="text-emerald-700" />
      <Metric label="Changed" value={changed.length} tone="text-amber-700" />
      <Metric label="Removed" value={removed.length} tone="text-red-700" />
      <div className="col-span-3 max-h-20 overflow-auto rounded border border-zinc-200 bg-zinc-50 p-2">
        {diff.entries.length === 0 ? (
          <p className="text-xs text-zinc-500">No changes from previous snapshot.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {diff.entries.slice(0, 20).map((entry) => (
              <p key={`${entry.kind}:${pathKey(entry.path)}`} className="truncate text-xs text-zinc-600">
                <span className="font-medium">{entry.kind}</span> {pathKey(entry.path)}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value, tone }: { readonly label: string; readonly value: number; readonly tone: string }) {
  return (
    <div className="rounded border border-zinc-200 bg-white p-2">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={["text-lg font-semibold", tone].join(" ")}>{value}</p>
    </div>
  );
}
