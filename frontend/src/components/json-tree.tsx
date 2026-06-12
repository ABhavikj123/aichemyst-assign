"use client";

import { useMemo, useState } from "react";
import { pathKey, type DiffKind } from "@/lib/protocol/json-diff";
import type { JsonObject, JsonValue } from "@/lib/protocol/types";

interface JsonTreeProps {
  readonly value: JsonObject;
  readonly diffByPath: ReadonlyMap<string, DiffKind> | ReadonlyArray<readonly [string, DiffKind]> | Record<string, DiffKind> | undefined;
}

export function JsonTree({ value, diffByPath }: JsonTreeProps) {
  return (
    <div className="font-mono text-xs leading-5">
      <JsonNode name="$" value={value} path={[]} diffByPath={diffByPath} depth={0} initiallyOpen />
    </div>
  );
}

function JsonNode({
  name,
  value,
  path,
  diffByPath,
  depth,
  initiallyOpen = false,
}: {
  readonly name: string;
  readonly value: JsonValue;
  readonly path: readonly string[];
  readonly diffByPath: ReadonlyMap<string, DiffKind> | ReadonlyArray<readonly [string, DiffKind]> | Record<string, DiffKind> | undefined;
  readonly depth: number;
  readonly initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const entries = useMemo(() => childEntries(value), [value]);
  const expandable = entries.length > 0;
  const marker = diffMap(diffByPath).get(pathKey(path));

  return (
    <div>
      <div className={["flex min-w-0 items-start gap-1 rounded px-1 py-0.5", markerClass(marker)].join(" ")} style={{ paddingLeft: depth * 12 + 4 }}>
        {expandable ? (
          <button type="button" onClick={() => setOpen((current) => !current)} className="h-5 w-5 shrink-0 rounded text-zinc-500 hover:bg-zinc-200">
            {open ? "−" : "+"}
          </button>
        ) : (
          <span className="h-5 w-5 shrink-0" />
        )}
        <span className="shrink-0 text-zinc-700">{name}:</span>
        <span className="min-w-0 truncate text-zinc-500">{summary(value)}</span>
      </div>
      {open && expandable ? (
        <div>
          {entries.map(([key, child]) => (
            <JsonNode key={`${pathKey(path)}.${key}`} name={key} value={child} path={[...path, key]} diffByPath={diffByPath} depth={depth + 1} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function childEntries(value: JsonValue): readonly (readonly [string, JsonValue])[] {
  if (Array.isArray(value)) return value.map((item, index) => [String(index), item] as const);
  if (isJsonObject(value)) return Object.entries(value);
  return [];
}

function summary(value: JsonValue): string {
  if (Array.isArray(value)) return `Array(${value.length})`;
  if (isJsonObject(value)) return `Object(${Object.keys(value).length})`;
  if (typeof value === "string") return JSON.stringify(value.length > 120 ? `${value.slice(0, 117)}...` : value);
  return String(value);
}

function isJsonObject(value: JsonValue): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function markerClass(kind: DiffKind | undefined): string {
  if (kind === "added") return "bg-emerald-50 text-emerald-950";
  if (kind === "removed") return "bg-red-50 text-red-950";
  if (kind === "changed") return "bg-amber-50 text-amber-950";
  return "text-zinc-800";
}

function diffMap(value: ReadonlyMap<string, DiffKind> | ReadonlyArray<readonly [string, DiffKind]> | Record<string, DiffKind> | undefined): ReadonlyMap<string, DiffKind> {
  if (value instanceof Map) return value;
  if (Array.isArray(value)) return new Map(value);
  if (value && typeof value === "object") return new Map(Object.entries(value) as Array<[string, DiffKind]>);
  return new Map<string, DiffKind>();
}
