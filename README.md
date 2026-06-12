# Agent Console

## Chaos Mode Demonstration

Below is the mandatory screen recording demonstrating the application successfully surviving a continuous stream of connection drops, out of order sequence injections, and oversized context payloads under active Chaos Mode conditions:

<video src="https://github.com/user-attachments/assets/4337cb24-8aa7-4585-973e-20e6122f76db" controls width="100%" muted></video>

*If the video component fails to load natively inside your markdown viewer interface, you can access the file directly via this path: [View Raw Chaos Mode Demonstration Video](./frontend/public/chaos-mode-demo.mp4).*

## Summary

This frontend is a reducer driven chat console for a mock agent backend. A session hook owns the WebSocket lifecycle, connection retries, `RESUME` replay, local state persistence array serialization, input locking, and the sequencing buffer. The reducer applies only ordered and non duplicate events to the transcript, stream blocks, tool cards, timeline, and context inspector.

The UI keeps transport concerns separate from rendering concerns: the WebSocket client handles reconnects, `RESUME`, `PONG`, and outbound protocol messages, while the reducer and React components render already ordered state. Tool calls are rendered as stable blocks in the stream and acknowledged after the card is surfaced.

## State Flow

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> connecting: connect
  connecting --> connected: socket open
  connected --> streaming: USER_MESSAGE
  streaming --> connected: STREAM_END
  streaming --> connected: ERROR
  connected --> reconnecting: socket close/error
  reconnecting --> resuming: socket open
  resuming --> connected: RESUME + replay
  connected --> disconnected: manual disconnect
  disconnected --> connecting: reconnect
  
```
## Running the Automated Protocol Tests

I have used Vitest to mathematically validate the sequence buffer matrix, gap reordering, and deduplication logic under extreme network stress.

```bash
cd frontend
npm run test
```

