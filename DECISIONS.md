# Decisions

## Ordering, Deduplication, and Replay

Incoming server events are not applied directly from the WebSocket callback. They pass through a session level order buffer keyed by `seq`. The buffer stores future messages in a `Map`, tracks processed sequence numbers in a `Set`, and only drains contiguous messages from the next expected sequence. Messages with a `seq` less than or equal to the last rendered sequence are treated as duplicates and are ignored, while out of order packets are held until the missing gap is filled. When a new user turn starts, the buffer is reset so the next stream begins from a clean sequence window.

## Stream Rendering and Tool Calls

The chat stream is rendered as blocks rather than as one mutable paragraph. Consecutive tokens merge into a text block until a `TOOL_CALL` arrives. The tool card is then inserted as its own block, and later tokens continue in a new or existing text block after the tool result arrives. This keeps tool call cards stable while the stream continues.

## Reconnection and Recovery

The WebSocket client owns connection lifecycle states and reconnect backoff. On reconnect it sends `RESUME` using the last rendered sequence so the backend can replay only the missing tail. 

To ensure complete resilience across browser refreshes, the frontend serializes the fully committed, validated application state tree into localStorage. This state includes deep transaction maps, conversation transcript blocks, timeline indices, and context snapshots. This layout decouples the client from the backend's turn by turn memory clearance. Upon page initialization, the custom session hook restores this state blueprint using a `state/restore` pattern, updates the internal sequence buffers to match the restored snapshot index, and safely re establishes socket synchronization.

The frontend does not use a separate interrupted state. If reconnects, duplicate packets, or out of order delivery happen, the UI keeps the stream in a recoverable streaming state, buffers missing packets, deduplicates already rendered events, and only transitions to `ended` or `error` once the backend actually finishes or fails the stream.

## Scaling To 50 Concurrent Streams

For a larger operations dashboard, state should be split by stream and components should subscribe to per stream slices rather than re rendering from one top level session state. The timeline would need list virtualization, per stream filters, and a retention policy for older protocol history. The current global `seq` model is sufficient for this assignment but can become a bottleneck when many streams are active.

## Responses 100x Longer

For very long generations, token text should not remain as a single mutable string forever. A more scalable design would store token chunks append only, render a virtualized document viewport, and compact older token groups into immutable segments as the stream grows.

The trace timeline would keep summaries by default and load full token text on demand. For context, large JSON should be indexed into paths once and rendered from a flattened tree model so expanding nodes do not repeatedly walk the original payload.

## Protocol Flaw: The TOOL_ACK Timeout Race Condition

A structural race condition exists in the protocol design regarding the 5 second `TOOL_ACK` enforcement window. If a network latency spike or connection drop occurs immediately after the server dispatches a `TOOL_CALL`, the client may receive the payload near or after the server's internal 5 second countdown has expired.

If the client attempts to send a `TOOL_ACK` upon late delivery, and the server simultaneously forces out a `TOOL_RESULT` due to the timeout, these packets cross paths in transit. The client will process a `TOOL_RESULT` for an execution that the server logged as unacknowledged. 

### Mitigation Strategy

To handle this protocol vulnerability without breaking the UI, the frontend state engine treats `TOOL_ACK` purely as an outbound write and forget signal. The rendering pipeline doesn't block its state transitions waiting for a server confirmation of the ACK; instead, it relies entirely on the arrival of the unique `call_id` inside the `TOOL_RESULT` payload to safely transition the UI tool block state from `waiting` to `complete`.