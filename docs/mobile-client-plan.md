# Mobile Client Plan

This document keeps the current conclusions for the future React Native client so they do not get lost across feature work.

## Decision Summary

### Repo Strategy

Keep the mobile client in the same repo as the web client.

Recommended shape:

- `apps/web`
- `apps/mobile`
- optional future shared packages such as:
  - `packages/api`
  - `packages/shared`

Current repo is still web-first, but the intended direction is a small monorepo rather than splitting mobile into a separate repo.

### Why Same Repo

Reasons:

- web and mobile will use the same backend APIs
- product behavior should stay aligned across platforms
- auth, messaging, showroom, marketplace, profiles, and order history are shared product surfaces
- shared types, request helpers, constants, and validation can be reused later
- design direction can stay in one place

### Token / Context Cost Conclusion

Keeping mobile and web in the same repo is acceptable and preferred.

Important nuance:

- token cost is affected more by messy architecture and duplicated logic than by folder count alone
- a clean monorepo is usually cheaper and easier to work in than two repos that duplicate the same product logic

Conclusion:

- keep mobile in the same repo
- keep boundaries clear
- avoid duplicating business logic where practical

## Mobile Framework Recommendation

Use `Expo` for the first mobile app.

Recommended stack:

- `Expo`
- `TypeScript`
- `React Navigation`

Reasons:

- fastest path to iOS first
- easier local setup than bare React Native
- strong fit for API-driven product work
- clean path to Android later
- can still add native modules later if needed

## Product Direction For Mobile

The mobile app should aim to match the web app’s core capabilities over time, including:

- login and profile management
- browsing cars and brands
- collection management
- collector profiles and social graph
- messaging
- showroom
- marketplace
- order history
- transaction reviews

The mobile client should reuse the same backend APIs that already power the web app.

## Design Direction

Use the visual direction of `闲鱼` as a reference for the mobile marketplace and content feel.

This does not mean cloning it literally. It means:

- image-first marketplace cards
- strong price emphasis
- compact mobile-friendly information density
- practical buyer/seller flows
- fast browsing and quick entry to chat

## Messaging / Realtime Direction

For in-app live messaging:

- reuse the existing HTTP and WebSocket backend contracts

For mobile push notifications later:

- push should be a separate delivery layer from websocket
- websocket is for live in-app messaging while the app is open
- APNs / FCM style push belongs to later mobile notification work

## Recommended Future Repo Shape

When mobile work begins in earnest, move toward:

```text
malo/
  apps/
    web/
    mobile/
  packages/
    api/
    shared/
  docs/
```

Notes:

- `apps/web` should contain the current React web app
- `apps/mobile` should contain the Expo app
- `packages/api` can later hold shared API clients or request helpers
- `packages/shared` can later hold shared types, constants, and lightweight business helpers

## What To Share Later

Good shared candidates:

- API contract types
- request helpers
- auth-related constants
- message / showroom / marketplace enums
- lightweight validation helpers

Do not force UI sharing too early.

Keep platform-specific UI separate:

- web components stay web-specific
- React Native components stay mobile-specific

## Initial Mobile Scope

Suggested first mobile milestones:

1. authentication
2. home / navigation shell
3. cars and brands browse
4. profile and collections
5. messaging
6. showroom
7. marketplace
8. order history and reviews

## Pending / Optional Mobile Follow-Up

- push notifications
- image upload polish for mobile
- offline caching strategy
- mobile-specific analytics
- mobile admin surfaces only if truly needed
