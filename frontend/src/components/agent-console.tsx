"use client";

import { useState } from "react";
import { useAgentSession } from "@/hooks/use-agent-session";
import type { FocusTarget } from "@/lib/state/agent-state";
import { selectTranscript } from "@/lib/state/selectors";
import { ChatPanel } from "./chat-panel";
import { ConnectionStatus } from "./connection-status";
import { ContextPanel } from "./context-panel";
import { TimelinePanel } from "./timeline-panel";

export function AgentConsole() {
  const session = useAgentSession();
  const transcript = selectTranscript(session.state);
  const [focus, setFocus] = useState<FocusTarget | null>(null);

  return (
    <main className="flex h-screen min-h-0 flex-col overflow-hidden bg-zinc-100 text-zinc-950 xl:flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <ConnectionStatus connection={session.state.connection} onConnect={session.connect} onDisconnect={session.disconnect} />
        <ChatPanel
          transcript={transcript}
          streams={session.state.streams}
          focus={focus}
          isInputLocked={session.isInputLocked}
          onSend={session.sendUserMessage}
          onToolRendered={session.ackToolCall}
          onToolFocus={(callId) => setFocus({ kind: "tool", callId })}
        />
      </div>
      <aside className="flex h-[48vh] min-h-0 shrink-0 flex-col overflow-hidden border-t border-zinc-200 bg-white xl:h-screen xl:w-[400px] xl:border-l xl:border-t-0">
        <TimelinePanel state={session.state} focus={focus} onFocus={setFocus} />
        <ContextPanel state={session.state} focus={focus} onFocus={setFocus} />
      </aside>
    </main>
  );
}
