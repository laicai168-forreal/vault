# Messaging Rollout Phases

This document tracks the staged rollout for collector-to-collector messaging.

## Current Phase

### Phase 4: Realtime Delivery And Notifications

Goal:
- Let users receive live message updates and control notification noise.

Scope:
- Add WebSocket-first live inbox and thread refresh.
- Track unread counts per conversation.
- Mark conversations as read when opened.
- Add a mute control in settings for message notifications.
- Surface unread badges in navigation and the floating launcher.

Done in this phase:
- Phases 1 through 3 remain active underneath this phase.
- Added unread counts to direct-message inbox items.
- Added a read marker endpoint for direct conversations.
- Added WebSocket ticketing and connection handling for realtime messaging.
- Removed timer-based polling in favor of WebSocket events plus return-to-tab refresh.
- Added unread badges in the nav and floating launcher.
- Added a real settings page for muting message notifications.
- Added inactivity-aware websocket reconnect behavior for long-lived tabs.
- Added paged thread history loading with upward scroll fetch for large conversations.
- Added backend anti-spam limits before production rollout.

Waiting phases:
1. Phase 5: Transaction-context messaging (TODO, intentionally deferred)

## Planned Phases

### Phase 5: Transaction-Context Messaging

Goal:
- Support listing-driven conversations that carry item context at the top of the thread.

Planned scope:
- Conversation launched from a selling post.
- Product context card pinned at the top.
- Media support for condition checks and trade discussion.

Status:
- TODO for a later trading-focused phase.
- Not part of the current collector messaging rollout.

## Backend Reference

### Messaging DynamoDB Design

The messaging feature uses a single DynamoDB table with multiple record types. The table is keyed by:

- `pk` as the partition key
- `sk` as the sort key

This allows conversation data, inbox summaries, websocket connections, and one-time socket tickets to live in one table.

### 1. Conversation Metadata

Key shape:

- `pk = CONV#<conversationId>`
- `sk = META`

Fields:

- `itemType = CONVERSATION`
- `conversationId`
- `participantIds`
- `initiatorUserId`
- `targetUserId`
- `pendingRequest`
- `requestLockedUserId`
- `lastMessageAt`
- `lastMessagePreview`
- `lastMessageSenderId`
- `updatedAt`

Purpose:

- Stores the state of a direct conversation.
- Tracks whether a non-friend intro request is still pending.
- Tracks which side is currently blocked by the one-message intro rule.

### 2. Message Records

Key shape:

- `pk = CONV#<conversationId>`
- `sk = MSG#<createdAt>#<messageId>`

Fields:

- `itemType = MESSAGE`
- `conversationId`
- `messageId`
- `senderId`
- `recipientId`
- `text`
- `createdAt`

Purpose:

- Stores the actual message stream for a conversation.
- Keeps messages ordered by time inside the conversation partition.

### 3. User Inbox Records

Key shape:

- `pk = USER#<userId>`
- `sk = CONV#<conversationId>`

Fields:

- `itemType = USER_CONVERSATION`
- `conversationId`
- `partnerUserId`
- `lastMessageAt`
- `lastMessagePreview`
- `lastMessageSenderId`
- `pendingRequest`
- `unreadCount`
- `mode`
- `updatedAt`

Purpose:

- Powers the inbox list for each user.
- Stores per-user unread state.
- Provides the partner user ID for the UI.
- Supports nav badge and floating launcher summaries.

Important note:

- Only `USER_CONVERSATION` items should be returned from the inbox list endpoint.
- The same `USER#<userId>` partition also contains websocket connection records, so future queries must filter by `itemType`.

### 4. WebSocket Connection Records

Key shape:

- `pk = USER#<userId>`
- `sk = WS#<connectionId>`

Fields:

- `itemType = WS_CONNECTION`
- `userId`
- `connectionId`
- `connectedAt`

Purpose:

- Tracks active websocket connections for a user.
- Lets the backend fan out realtime events to every open tab/session owned by that user.

### 5. WebSocket Reverse Lookup Records

Key shape:

- `pk = CONN#<connectionId>`
- `sk = META`

Fields:

- `itemType = WS_CONNECTION_LOOKUP`
- `userId`
- `connectionId`
- `connectedAt`

Purpose:

- Used during websocket disconnect cleanup.
- Lets the backend map a connection ID back to the owning user.

### 6. One-Time WebSocket Ticket Records

Key shape:

- `pk = TICKET#<ticket>`
- `sk = META`

Fields:

- `itemType = WS_TICKET`
- `userId`
- `expiresAt`
- `createdAt`

Purpose:

- Supports websocket connection authentication using a short-lived ticket.
- The frontend gets this ticket from the authenticated HTTP API.
- The websocket connect Lambda validates and consumes the ticket.

### Current Messaging Flow Summary

- Message thread data lives under `CONV#...`.
- Inbox summaries and unread counts live under `USER#...` with `USER_CONVERSATION`.
- Websocket sessions also live under `USER#...`, but use `WS#...` sort keys.
- Disconnect cleanup uses `CONN#...`.
- Websocket login handshake uses `TICKET#...`.

### WebSocket Lifecycle

The web client now treats realtime messaging as the primary live-update path.

Connect flow:

1. The authenticated frontend calls `POST /users/messages/socket-ticket`.
2. The backend creates a short-lived, one-time ticket in DynamoDB.
3. The frontend connects to the websocket URL with `?ticket=...`.
4. The websocket connect Lambda validates the ticket, stores the live connection records, and consumes the ticket.

Reconnect flow:

- If the socket closes unexpectedly, the client retries a small number of times with backoff.
- If retries are exhausted, the client pauses the socket instead of retrying forever.
- If the user has been inactive for one hour, the client closes the socket and marks that session as no longer live.
- When the user comes back to the tab, the frontend requests a brand-new ticket and opens a fresh websocket connection.

Delivery flow:

- Message persistence happens first.
- Websocket push is best-effort after persistence.
- Failed delivery should not fail the original send request.
- Stale websocket connection rows are cleaned up when API Gateway returns `GoneException`.

### Pagination And Thread Loading

Message history is no longer designed around fetching an entire conversation at once.

Current API shape:

- `GET /users/messages/direct/:userId?limit=30`
- optional `before=<message sort key>` for older history

Response fields:

- `messages`
- `nextCursor`
- `hasMore`

Frontend behavior:

- Initial thread load fetches the newest page only.
- Older messages are loaded when the user scrolls near the top of the thread panel.
- Older pages are prepended without moving the overall page scroll.
- New incoming messages continue to auto-scroll only inside the thread panel.

### Anti-Spam Safeguards

Phase 4 includes basic backend-only protections so the first production rollout is not fully open-ended.

Current limits:

- Max message length: `500`
- Max messages per user per minute: `20`
- Max messages per conversation per minute: `8`
- Max new non-friend intro requests per hour: `12`

Design notes:

- These checks are enforced in the backend message service, not just in the UI.
- The one-message request rule for non-friends still remains active underneath these broader rate limits.
- If abuse grows later, the next upgrade path is stronger moderation/reporting or queue-backed side-effect processing.

### Guidance For Future Work

- Keep `mode` as derived UI/state information unless there is a strong reason to make it authoritative.
- Treat websocket delivery as best-effort; message persistence should not fail because realtime delivery failed.
- If future work adds media, store media metadata in DynamoDB and actual files in S3.
- If Phase 5 adds transaction-context messaging, reuse the same conversation/message shape and add context fields rather than creating a second message system.
