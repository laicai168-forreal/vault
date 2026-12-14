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
     - websocket live updates
   - still pending:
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
     - image ordering
     - edit post
     - linked car search and selection
      - selling price / currency / condition / location / shipping toggle
      - real publish call to the showroom backend

### Shared Web + Mobile Tech Debt

- [x] Move collection / like mutations and collection reads onto the unified FastAPI backend surface
  - `POST/GET/DELETE /collections` and `POST/DELETE /likes` are now intended to live on the main backend lambda
  - web and mobile now share that same API surface instead of relying on a separate isolated collection lambda path
- [x] Add a dedicated liked-cars read endpoint
  - `GET /likes` now lives on the unified FastAPI backend surface
  - the mobile liked page now uses that direct likes-list read instead of an authenticated cars-catalog scan

- push notifications
- image upload polish for mobile
- offline caching strategy
- mobile-specific analytics
- mobile admin surfaces only if truly needed

## Enhancement Phase

This phase merges the next mobile product improvements that came up during hands-on review. These are not random polish items; they are the current enhancement backlog that should shape the next mobile iterations.

## Product Direction

### Release 1 Identity

- Working app name: `Scale Garage`
- Why this direction fits:
  - broad enough for licensed diecast, unofficial model makers, customs, and later car-related art
  - `garage` carries the right collector + marketplace feeling and also hints at the spirit of a garage sale
  - it avoids overly generic `Car...` naming while still feeling automotive and collectible

### Long-Term Marketplace Direction

- `Scale Garage` should act as a baby version of a broader future marketplace app
- the long-term product direction is:
  - stronger seller identity
  - direct buyer/seller communication
  - lower-fee trading than large resale platforms
  - support for store-like sellers and service reputation
  - multiple sellers competing on price, shipping, and ratings
- users from `Scale Garage` should be able to carry their profile and reputation into that larger marketplace later
- this broader marketplace direction is intentionally long-term and not expected in the near release window

### Me Enhancements

- [x] Make top hero stats actionable
  - [x] `Collections` destination page exists
  - [x] wire `Collections` stat tap to the full collections page
  - [x] add followers list page and wire `Followers`
  - [x] add following list page and wire `Following`
  - [x] `Reviews` destination page exists
  - [x] wire `Reviews` stat tap to the full reviews page
- [ ] Make `My Hub` feel more operational
  - [x] `Order History` already uses a horizontal row-list layout
  - [ ] align hub tab styling with the showroom tab treatment as a reusable universal tab style
- [ ] Expand `Collections`
  - [x] dedicated collections page exists
  - [x] add list mode using the same universal order-history row style
  - [x] let collection entries deep-link into collection management
  - [x] build the missing mobile collection-management screen
  - [x] add filtering to collections page
- [x] Add a mobile `Liked` list page
  - it now uses the dedicated `GET /likes` endpoint on the unified backend surface
  - this remains a broader cross-platform enhancement because web does not have a dedicated liked page yet
- [x] Remove `Soon` from the `Settings` hub tile and make the experience feel final
- [x] Add `Follow / Unfollow` to mobile public profiles
  - currently implemented as the first-pass social action on the public profile header

### Message Enhancements

- [x] Add unread / new-message red indicator on the bottom-bar `Messages` tab
- [x] Finish the larger realtime push
  - [x] websocket live updates
  - [x] unread count polish
- [x] Refine message timestamp presentation
  - [x] move time info onto its own row instead of trailing every bubble
  - [x] do not show time for every single message by default
  - [x] only show inline time separators when there has been a meaningful gap between messages
  - [x] allow tapping a message bubble to reveal the exact timestamp for that message

### Settings Enhancements

- [x] Allow profile image change on mobile
  - it now uses the same signed-upload + confirm flow as web
- [x] Allow user display name change
  - this is now wired through the shared backend update path for both mobile and web account editing
- [x] If email / phone are not editable, visually grey them out
- [x] Remove `age` from settings/profile editing
- [x] Rename notification setting to `Mute Notifications`
- [x] Improve address entry
  - mobile settings now includes a guided address-helper sheet for country, region, city, and postal/ZIP composition
  - region selection now uses a searchable picker with full Canada + U.S. coverage
  - Google Maps / place suggestions can still be layered on later if we want a richer search-backed flow
  - deferred note: we still want a real Google-style address autocomplete component in a later phase instead of stopping at the helper forever

### Cars Enhancements

- [x] Let `Correct Info` support image suggestions on mobile too
  - mobile now uses the same signed-upload review-image flow as web suggestions
- [x] Improve filters
  - [x] fix order-by-release-time behavior
  - [x] add `show my collections only`
- [ ] Strengthen user-contributed catalog data before release
  - current suggest / correct-info flow exists but is still lightweight
  - allow richer user-added car-category / catalog data contributions
  - make the contribution flow feel more shareable and more useful to other collectors
  - this should be considered a pre-release improvement, not a Phase 2 showroom expansion
- [ ] Improve search
  - [x] search already exists in Cars
  - [ ] make Cars search stronger
  - [ ] keep search present in both Cars and Showroom
  - [ ] support mixed-result search direction where cars and showroom posts can both appear when appropriate

## Phase 2 / Post-Release Backlog

These are intentionally deferred items that can wait until after the initial release push. They are either broader product-scope expansions, require more infrastructure, or are not necessary to get the first public mobile release out well.

### Remaining Pre-Release Deferrals

- [ ] Make `My Hub` feel more operational
  - [x] `Order History` already uses a horizontal row-list layout
  - [ ] align hub tab styling with the showroom tab treatment as a reusable universal tab style
- [ ] Improve search
  - [x] search already exists in Cars
  - [ ] make Cars search stronger
  - [ ] keep search present in both Cars and Showroom
  - [ ] support mixed-result search direction where cars and showroom posts can both appear when appropriate
- [ ] Upgrade address entry from helper to a true Google-style autocomplete component
  - current helper is acceptable for release
  - richer place-search can wait for the next phase and API-key setup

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

## Release Preparation

These are the immediate steps to move `Scale Garage` toward a real iOS release without forcing a public launch too early.

### Phase 1: App Identity

- [x] choose a working app name
  - current working name: `Scale Garage`
- [x] update Expo app display name / slug
- [x] choose the final iOS bundle identifier
  - current iOS bundle identifier: `com.laicai.scalegarage`
- [x] decide whether the first distribution target is:
  - chosen target: `small invited external TestFlight`
  - internal testing can still happen first before expanding the invite list
  - eventual public App Store listing comes later, after TestFlight polish

### Phase 2: Store + Build Setup

- [x] create `eas.json`
- [x] configure iOS production build profile
- [x] add iOS bundle identifier to Expo config
- [ ] create Apple Developer account / confirm membership
- [ ] create App Store Connect app record
- [ ] decide seller identity:
  - personal name
  - organization name

### Phase 3: Submission Assets

- [ ] app icon
- [ ] launch / splash polish review
- [ ] App Store screenshots
- [ ] app description
- [ ] keywords
- [ ] privacy policy URL
- [ ] support URL
- [ ] age rating / content answers

### Phase 4: First Distribution

- [ ] build first iOS production `.ipa`
- [ ] upload to TestFlight
- [ ] invite internal testers first
- [ ] then invite a small external tester group if needed
- [ ] collect bugs and polish before App Review

### Enhancement Summary

The clearest enhancement themes now are:

- turn `Me` into a more navigable operations hub
- finish unread/realtime polish in `Messages`
- deepen mobile collection-management and liked-list flows
- improve settings/profile editing quality
- broaden showroom content types beyond the initial commerce/display split

## December 4, 2026 — Garajoy posting release

The next mobile milestone is an internal iOS TestFlight build for the owner to photograph and list items from an iPhone. Selling now has its own CAD composer with condition choices, seller origin defaults, shipping/meetup choices, compact photo cards, JPEG conversion, upload retry, device drafts and optional diecast catalog links. Showroom creation stays independent. Existing posts can be edited and owners can manage availability through the live API.

Keep the existing Expo project and iOS bundle identifier. Use the enrolled Apple account selected by the user, not the old development email. Current signing, build and device acceptance status is recorded in `docs/ios-testflight-checklist.md`; implementation does not mean a TestFlight build has already been uploaded. Full native commerce parity and public App Store release follow after this posting milestone.
