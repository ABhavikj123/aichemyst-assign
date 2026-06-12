"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { createOrderBuffer, pushOrderedMessage, resetOrderBuffer, type OrderBufferState } from "@/lib/protocol/order-buffer";
import { AgentWsClient } from "@/lib/protocol/ws-client";
import { agentReducer } from "@/lib/state/agent-reducer";
import { createInitialAgentState, type AgentState } from "@/lib/state/agent-state";

export interface UseAgentSessionOptions {
  readonly url?: string;
  readonly autoConnect?: boolean;
}

export interface AgentSession {
  readonly state: AgentState;
  readonly connect: () => void;
  readonly disconnect: () => void;
  readonly sendUserMessage: (content: string) => boolean;
  readonly ackToolCall: (callId: string) => boolean;
  readonly isInputLocked: boolean;
}

const DEFAULT_WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4747/ws";
const STATE_STORAGE_KEY = process.env.NEXT_PUBLIC_STATE_STORAGE_KEY || "agent-console:session-snapshot";

function saveSessionState(state: AgentState): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = {
      ...state,
      streams: Array.from(state.streams.entries()),
      contexts: Array.from(state.contexts.entries()),
    };
    window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(serialized));
  } catch {}
}

function loadSessionState(): AgentState | null {
  if (typeof window === "undefined") return null;
  try {
    const data = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!data) return null;
    const parsed = JSON.parse(data);
    return {
      ...parsed,
      streams: new Map(parsed.streams || []),
      contexts: new Map(parsed.contexts || []),
    };
  } catch {
    return null;
  }
}

export function useAgentSession(options: UseAgentSessionOptions = {}): AgentSession {
  const [state, dispatch] = useReducer(agentReducer, undefined, createInitialAgentState);
  const stateRef = useRef(state);

  const initialResumeSeqRef = useRef<number | null>(0);
  const bufferRef = useRef<OrderBufferState>(createOrderBuffer(0));
  const clientRef = useRef<AgentWsClient | null>(null);
  const gapReplayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const url = options.url ?? DEFAULT_WS_URL;
  const autoConnect = options.autoConnect ?? true;

  useEffect(() => {
    const savedSnapshot = loadSessionState();
    if (savedSnapshot) {
      const seq = savedSnapshot.connection.lastRenderedSeq;
      initialResumeSeqRef.current = seq;
      bufferRef.current = createOrderBuffer(seq);
      dispatch({ type: "state/restore", state: savedSnapshot });
    }
  }, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const client = new AgentWsClient({
      url,
      getInitialResumeSeq: () => initialResumeSeqRef.current,
      getLastRenderedSeq: () => stateRef.current.connection.lastRenderedSeq,
      onStatus: (status, attempt, error) => dispatch({ type: "connection/status", status, attempt, error }),
      onMessage: (message) => {
        if (stateRef.current.connection.lastRenderedSeq >= message.seq) {
          dispatch({ type: "protocol/duplicate", seq: message.seq });
          return;
        }

        const result = pushOrderedMessage(bufferRef.current, message);
        bufferRef.current = result.state;

        if (result.duplicate) {
          dispatch({ type: "protocol/duplicate", seq: message.seq });
          return;
        }

        if (result.ready.length > 0) {
          clearGapReplayTimer(gapReplayTimerRef);
        }

        let updatedState = stateRef.current;
        for (const ready of result.ready) {
          dispatch({ type: "server/event", message: ready });
          updatedState = agentReducer(updatedState, { type: "server/event", message: ready });
        }

        if (result.ready.length > 0) {
          saveSessionState(updatedState);
        }

        if (result.state.pending.size > 0) scheduleGapReplay(gapReplayTimerRef, clientRef);
      },
      onPong: (echo, seq) => dispatch({ type: "client/pong", echo, seq }),
      onParseError: (reason) => dispatch({ type: "protocol/parse_error", reason }),
    });

    clientRef.current = client;
    if (autoConnect) client.connect();

    return () => {
      clearGapReplayTimer(gapReplayTimerRef);
      client.disconnect();
      clientRef.current = null;
    };
  }, [autoConnect, url]);

  const connect = useCallback(() => {
    clientRef.current?.connect();
  }, []);

  const disconnect = useCallback(() => {
    clientRef.current?.disconnect();
  }, []);

  const sendUserMessage = useCallback((content: string) => {
    const trimmed = content.trim();
    if (!trimmed || hasActiveStream(stateRef.current)) return false;
    clearGapReplayTimer(gapReplayTimerRef);
    bufferRef.current = resetOrderBuffer(bufferRef.current, 0);
    initialResumeSeqRef.current = null;
    
    const freshState = agentReducer(stateRef.current, { type: "turn/start", content: trimmed });
    saveSessionState(freshState);
    
    dispatch({ type: "turn/start", content: trimmed });
    return clientRef.current?.sendUserMessage(trimmed) ?? false;
  }, []);

  const ackToolCall = useCallback((callId: string) => {
    return clientRef.current?.sendToolAck(callId) ?? false;
  }, []);

  const isInputLocked = useMemo(() => hasActiveStream(state), [state]);

  return useMemo(
    () => ({
      state,
      connect,
      disconnect,
      sendUserMessage,
      ackToolCall,
      isInputLocked,
    }),
    [ackToolCall, connect, disconnect, isInputLocked, sendUserMessage, state],
  );
}

function hasActiveStream(state: AgentState): boolean {
  if (state.connection.status === "disconnected") return false;
  return Array.from(state.streams.values()).some((stream) => stream.status === "streaming");
}

function scheduleGapReplay(timerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>, clientRef: React.MutableRefObject<AgentWsClient | null>): void {
  if (timerRef.current) return;
  timerRef.current = setTimeout(() => {
    timerRef.current = null;
    clientRef.current?.requestReplayFromLastRendered();
  }, 1500);
}

function clearGapReplayTimer(timerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>): void {
  if (!timerRef.current) return;
  clearTimeout(timerRef.current);
  timerRef.current = null;
}