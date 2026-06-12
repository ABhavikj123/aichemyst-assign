"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { FocusTarget, StreamBlock, StreamState, TranscriptEntry } from "@/lib/state/agent-state";
import { ToolCard } from "./tool-card";

interface ChatPanelProps {
  readonly transcript: readonly TranscriptEntry[];
  readonly streams: ReadonlyMap<string, StreamState>;
  readonly focus: FocusTarget | null;
  readonly isInputLocked: boolean;
  readonly onSend: (content: string) => boolean;
  readonly onToolRendered: (callId: string) => void;
  readonly onToolFocus: (callId: string) => void;
}

export function ChatPanel({ transcript, streams, focus, isInputLocked, onSend, onToolRendered, onToolFocus }: ChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [transcript, streams]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isInputLocked || !onSend(input)) return;
    setInput("");
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-zinc-50">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          {transcript.length === 0 ? (
            <EmptyState />
          ) : (
            transcript.map((entry) => {
              if (entry.kind === "user") {
                return (
                  <div key={entry.id} className="ml-auto max-w-[80%] rounded-md bg-zinc-950 px-4 py-3 text-sm leading-6 text-white">
                    {entry.content}
                  </div>
                );
              }

              const stream = streams.get(entry.streamId);
              return stream ? <StreamView key={entry.id} stream={stream} focus={focus} onToolRendered={onToolRendered} onToolFocus={onToolFocus} /> : null;
            })
          )}
        </div>
      </div>
      <form onSubmit={submit} className="shrink-0 border-t border-zinc-200 bg-white p-4">
        <div className="mx-auto flex w-full max-w-3xl gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask for a summary, analysis, lookup, schema, or long document"
            readOnly={isInputLocked}
            disabled={isInputLocked}
            className="h-11 min-w-0 flex-1 rounded-md border border-zinc-300 px-3 text-sm text-zinc-950 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500"
          />
          <button type="submit" disabled={isInputLocked} className="h-11 rounded-md bg-zinc-950 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400">
            Send
          </button>
        </div>
      </form>
    </section>
  );
}

function StreamView({
  stream,
  focus,
  onToolRendered,
  onToolFocus,
}: {
  readonly stream: StreamState;
  readonly focus: FocusTarget | null;
  readonly onToolRendered: (callId: string) => void;
  readonly onToolFocus: (callId: string) => void;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-medium uppercase text-zinc-500">{stream.streamId}</p>
        <span className="rounded border border-zinc-200 px-2 py-1 text-xs text-zinc-500">{stream.status}</span>
      </div>
      <div className="flex flex-col gap-3">
        {stream.blocks.map((block) => (
          <BlockView key={block.id} block={block} focused={isBlockFocused(block, focus)} onToolRendered={onToolRendered} onToolFocus={onToolFocus} />
        ))}
      </div>
    </article>
  );
}

function BlockView({
  block,
  focused,
  onToolRendered,
  onToolFocus,
}: {
  readonly block: StreamBlock;
  readonly focused: boolean;
  readonly onToolRendered: (callId: string) => void;
  readonly onToolFocus: (callId: string) => void;
}) {
  if (block.kind === "text") {
    return <p className={["whitespace-pre-wrap break-words rounded-md text-sm leading-7 text-zinc-900", focused ? "bg-blue-50 ring-2 ring-blue-100" : ""].join(" ")}>{block.text}</p>;
  }
  if (block.kind === "tool") return <ToolCard block={block} focused={focused} onRendered={onToolRendered} onFocus={onToolFocus} />;

  return (
    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      {block.code}: {block.message}
    </div>
  );
}

function isBlockFocused(block: StreamBlock, focus: FocusTarget | null): boolean {
  if (!focus) return false;
  if (block.kind === "tool" && focus.kind === "tool") return block.callId === focus.callId;
  if (block.kind === "text" && focus.kind === "stream") return block.streamId === focus.streamId && (!focus.blockId || focus.blockId === block.id);
  return false;
}

function EmptyState() {
  return (
    <div className="rounded-md border border-dashed border-zinc-300 bg-white p-8 text-center">
      <p className="text-sm font-medium text-zinc-950">Agent console ready</p>
      <p className="mt-1 text-sm text-zinc-500">Try: summarize the report, analyze the correlation, find the SLA docs, or show database schema.</p>
    </div>
  );
}
