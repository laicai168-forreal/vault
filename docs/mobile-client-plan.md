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
- `Expo Router` or `React Navigation`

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

## Initial Scaffold

The repo now includes a minimal Expo app shell at:

- [/Users/zhuodiao/workplace/malo/apps/mobile](/Users/zhuodiao/workplace/malo/apps/mobile)

Current purpose:

- establish the app boundary
- define root mobile scripts
- keep the repo ready for the first real mobile feature work

Current root commands:

- `npm run dev:mobile`
- `npm run ios`
- `npm run android`

## Current Mobile Foundation

The first mobile foundation step is now implemented:

- branded launch screen using the Malo logo
- auth-first app gating
- simple auth stack shell:
  - login
  - register
  - confirm registration
  - forgot password
- protected main app shell with 5 bottom navigation items:
  - Cars
  - Showroom
  - Add Post
  - Messages
  - Me

Current navigation conclusion:

- Marketplace should not consume its own bottom tab
- Marketplace should live as a toggle inside the Showroom section
- the center bottom action should be a larger `Add Post` button inspired by the Xianyu-style mobile layout
- icon choices can be refined later, but the interaction pattern is now the direction

Important note:

- this step is still a navigation and app-structure foundation
- the launch flow now restores stored auth and attempts session refresh before choosing auth vs main app
- the section bodies are still placeholders and will be replaced by real product screens

## Pending / Optional Mobile Follow-Up

### Auth Gaps Still Open

- proper Cognito sign-out, not only local session clear
- add-email / add-phone later flow inside account settings
- phone verification path depends on finishing Cognito SMS setup in `LaicaiAuth`
- `AuthStack.tsx` should be split into smaller per-screen components for readability after the auth flow stabilizes

### Cars Migration Steps

- done:
  - real authenticated cars list
  - two-column mobile grid
  - search input
  - brand filtering
  - customer tools entry point
  - car detail screen
  - collection actions from the catalog and detail
  - brands page and brand-entry browse flow
  - customer correction tools screens
    - Add Missing Car
    - My Suggestions
    - Correct Info from car detail
    - Edit pending suggestions
  - owned-state card styling aligned more closely with the web catalog card treatment

### Remaining Major Mobile Sections

- Showroom
  - feed
  - marketplace toggle inside showroom
  - showroom detail
- Add Post
  - create showroom post
  - image upload
  - image ordering
  - edit showroom post
  - image ordering / upload flow
- Messages
  - inbox
  - direct conversations
  - showroom / transaction chat context
  - seller-side transaction status updates
- Me
  - user home
  - collections
  - showroom posts
  - reviews
  - order history
  - settings / account entry points

Recommended next migration order after Cars:

1. `Me`
   - current first pass now includes:
      - real personal overview screen
      - profile header and stats
      - quick-access hub tiles
      - collections / posts / orders / reviews previews
      - dedicated collections page
      - dedicated posts page
      - dedicated order history page
      - dedicated reviews page
      - dedicated settings / account page
      - logout entry point
2. `Messages`
   - current first pass now includes:
     - real inbox
     - real thread view
     - direct collector conversations
     - showroom transaction conversation context
     - seller-side transaction status updates from chat
     - sold transaction review flow inside mobile chat
   - still pending:
     - websocket live updates
     - launcher / unread badge polish
     - dedicated order-history-to-chat handoff polish
3. `Showroom`
   - current first pass now includes:
     - real showroom feed
     - real marketplace toggle inside showroom
     - marketplace built from selling posts
     - post detail
     - likes
     - comments
     - topic / tag / linked-car discovery filters
     - trending topics
     - public profile navigation from showroom authors
     - message-seller CTA from detail into transaction chat
   - still pending:
     - deeper showroom feed modes beyond the mobile recent/popular baseline
4. `Add Post`
   - current first pass now includes:
     - real mobile composer
     - display vs selling post type
     - title / description / tags
     - image upload
     - linked car search and selection
      - selling price / currency / condition / location / shipping toggle
      - real publish call to the showroom backend
   - still pending:
     - image ordering
     - edit post

### Shared Web + Mobile Tech Debt

- `Own` / `Like` still use the older collection and likes lambda surface (`/collections`, `/likes`) instead of the newer unified FastAPI backend style used by other product areas
- mobile now works against that same legacy surface so behavior stays aligned with web
- the proper cleanup should be done once for both platforms together:
  - migrate collection and like actions to the unified backend API
  - update web client calls
  - update mobile client calls
  - retire the old separate lambda dependency after parity is confirmed

- push notifications
- image upload polish for mobile
- offline caching strategy
- mobile-specific analytics
- mobile admin surfaces only if truly needed

## Enhancement Phase

This phase merges the next mobile product improvements that came up during hands-on review. These are not random polish items; they are the current enhancement backlog that should shape the next mobile iterations.

### Me Enhancements

- [ ] Make top hero stats actionable
  - [x] `Collections` destination page exists
  - [ ] wire `Collections` stat tap to the full collections page
  - [ ] add followers list page and wire `Followers`
  - [ ] add following list page and wire `Following`
  - [x] `Reviews` destination page exists
  - [ ] wire `Reviews` stat tap to the full reviews page
- [ ] Make `My Hub` feel more operational
  - [x] `Order History` already uses a horizontal row-list layout
  - [ ] align hub tab styling with the showroom tab treatment as a reusable universal tab style
- [ ] Expand `Collections`
  - [x] dedicated collections page exists
  - [ ] add list mode using the same universal order-history row style
  - [ ] let collection entries deep-link into collection management
  - [ ] build the missing mobile collection-management screen
  - [ ] add filtering to collections page
- [ ] Add a mobile `Liked` list page
  - this is also a broader cross-platform product enhancement because web does not have it yet
- [ ] Remove `Soon` from the `Settings` hub tile and make the experience feel final

### Message Enhancements

- [ ] Add unread / new-message red indicator on the bottom-bar `Messages` tab
- [ ] Finish the larger realtime push
  - [ ] websocket live updates
  - [ ] unread count polish

### Settings Enhancements

- [ ] Allow profile image change on mobile
  - API already exists
- [ ] Allow user display name change
  - this is also missing in web and should be treated as a broader product improvement
- [ ] If email / phone are not editable, visually grey them out
- [ ] Remove `age` from settings/profile editing
- [ ] Rename notification setting to `Mute Notifications`
- [ ] Improve address entry
  - preferred direction is a Google Maps / place-helper flow
  - API key can be supplied later when implementation starts

### Cars Enhancements

- [ ] Let `Correct Info` support image suggestions on mobile too
  - web already supports a richer suggestion flow, so mobile should catch up
- [ ] Improve filters
  - [ ] fix order-by-release-time behavior
  - [ ] add `show my collections only`
- [ ] Improve search
  - [x] search already exists in Cars
  - [ ] make Cars search stronger
  - [ ] keep search present in both Cars and Showroom
  - [ ] support mixed-result search direction where cars and showroom posts can both appear when appropriate

### Showroom Enhancements

- [ ] Expand post types beyond the first-pass `display_only` / `selling` structure
- [ ] Add next showroom post-type directions
  - [ ] `new`
  - [ ] `customize`
  - [ ] allow selling of customization work
  - [ ] attach customization posts back to an original model
- [ ] Later, support pure car-related art selling
  - [ ] drawings
  - [ ] physical art items
  - [ ] digital items

### Release Direction

- [ ] Release to App Store first
- [ ] Release to Google Play after App Store

### Enhancement Summary

The clearest enhancement themes now are:

- turn `Me` into a more navigable operations hub
- finish unread/realtime polish in `Messages`
- deepen mobile collection-management and liked-list flows
- improve settings/profile editing quality
- broaden showroom content types beyond the initial commerce/display split
