# Scale Garage: Project Status and Release Readiness

Last reviewed: September 18, 2026

## Executive Summary

Scale Garage is no longer a scaffold or simple catalog app. The web product and the Expo mobile client now cover the first end-to-end collector experience: authentication, catalog browsing and contributions, collections, social profiles, Showroom posts, lightweight marketplace listings, realtime messaging, transaction status, reviews, and account settings.

The product is close to an internal iOS testing build, but it is not yet ready for external TestFlight or App Store review. Apple Developer Program enrollment is currently pending, so App Store Connect creation, production signing, the first `.ipa`, and TestFlight submission are intentionally paused.

While enrollment is pending, the best use of time is release-readiness work that does not require Apple access: close the safety/account-management gaps, prepare legal and support pages, finish production assets, add a small smoke-test suite, and run device QA against the production backend.

## Current Release Position

| Area | Status | Notes |
| --- | --- | --- |
| Product identity | Complete | `Scale Garage`, Expo slug `scale-garage`, bundle ID `com.laicai.scalegarage` |
| Expo/EAS configuration | Locally prepared | `eas.json` and a production profile exist; EAS project/Apple credential setup still needs the enrolled account |
| Apple Developer enrollment | Pending / external blocker | Do not proceed with App Store Connect or submission until membership is active |
| Core mobile feature migration | First pass complete | All five main tabs are backed by real product screens and APIs |
| Store assets and metadata | Not started / incomplete | Icon, screenshots, copy, URLs, age rating, and review notes remain |
| Release QA and automated coverage | Incomplete | Type checking and web compilation pass; a formal mobile/device regression pass is still needed |
| TestFlight distribution | Blocked by enrollment | Production build, upload, internal testing, and external group are pending |

## Completed Product Phases

### 1. Web Catalog and Account Foundation — Complete

- Cognito authentication: login, registration, confirmation, password recovery, logout, and protected routes.
- Car catalog, brands, car details, search/filtering, ownership information, likes, and collection management.
- Customer catalog contributions: missing-car suggestions, correction requests, uploaded evidence images, request editing, and request status.
- Admin catalog maintenance: direct create/edit/delete/duplicate, user roles, change-request review, and Hot Wheels crawler staging/review/import.
- User profiles, followers/following, follow/unfollow, block/unblock, settings, and error handling.

### 2. Realtime Messaging — Phases 1–4 Complete

- Direct-message inbox and conversation threads.
- Friend and non-friend request rules plus backend anti-spam limits.
- Unread counts, read markers, navigation badges, and mute preference.
- WebSocket ticket authentication, live delivery, reconnect handling, and return-to-tab refresh.
- Paginated history with older-message loading.
- Transaction-context messaging was subsequently implemented for selling posts even though the older messaging phase note still labels it as deferred.

### 3. Showroom and Lightweight Marketplace — Phases 1–8 First Pass Complete

- Display and selling posts on a shared post model.
- Multi-image posts, image ordering, linked cars, tags, details, editing, likes, comments, and deletion.
- Recent/popular and social discovery surfaces, tags/topics, related-car discovery, and trending topics.
- Marketplace view over selling posts with price and selling metadata.
- Product-tied buyer/seller chat, seller-managed `available` / `pending` / `sold` status, order history, sold-only mutual reviews, and reputation summaries.
- Backend-oriented baseline safety work: rate limiting, report endpoints, moderation state, and blocked-user feed filtering.

### 4. Mobile Foundation and Feature Migration — First Pass Complete

- Expo/TypeScript app, launch screen, restored session flow, and protected five-tab shell: Cars, Showroom, Add Post, Messages, and Me.
- Mobile auth flow for login, registration, confirmation, and password recovery.
- Cars/brands catalog, search and filters, car details, collection actions, liked cars, and customer catalog suggestions/corrections.
- Me hub, profile editing and photo upload, collections and collection-detail management, posts, connections, order history, reviews, settings, and logout.
- Showroom/Marketplace feed, discovery filters, post details, likes, comments, public profiles, and seller contact.
- Post composer for display/selling posts, linked cars, image upload/order, editing, and selling details.
- Direct and transaction conversations, realtime WebSocket updates, unread badge, transaction status, and review flow.
- Release identity and local EAS production configuration.

### 5. Mobile Enhancement Pass — Mostly Complete

- Actionable profile stats and connections pages.
- Collection list/filter/manage flows and dedicated liked-cars page.
- Follow/unfollow on public profiles.
- Realtime unread behavior and improved message timestamps.
- Profile image/display-name editing and guided Canada/U.S. address entry.
- Catalog correction images and improved collection/release filters.

Open polish from this pass includes universal tab styling, stronger cross-surface search, and a richer address autocomplete experience.

## Review of Current Uncommitted Changes

### iOS release setup

The current changes correctly establish the release name, slug, bundle identifier, EAS production build profile, auto-incrementing build number, and an iOS submission profile. They also add a practical TestFlight checklist.

Still needed once enrollment is active:

- initialize/link the EAS project if EAS requests it and retain the generated project ID in Expo config;
- create the matching App Store Connect app record;
- configure Apple credentials and run the first production build;
- add the App Store Connect app ID to `eas.json` if deterministic submission becomes useful.

### Admin AI car cleanup

The new web admin page is wired into routing, navigation, the admin car page, and the typed API client. It provides brand/car targeting, confidence and batch controls, duplicate-make normalization, dry-run preview, processed-row override, and result summaries. The web production build compiles with this feature.

Before enabling real writes in production:

- add an explicit confirmation step when `Dry Run` is off, summarizing the exact scope and warning that catalog rows and make references may change;
- display the brand-loading error instead of silently showing an empty list;
- cap/validate batch limits in the UI while preserving authoritative backend limits;
- test the response/status presentation against real dry-run, applied, skipped, low-confidence, partial-failure, and duplicate-merge responses;
- add focused component/API tests for payload construction and the safe dry-run default;
- document rollback/audit behavior for applied cleanup runs.

### Repository hygiene

- `apps/web/src/layout/pages/Interview.jsx` is an empty untracked file and appears unrelated to the active work. Confirm whether it should be removed before the next commit.
- Keep the AI-cleanup work and iOS-release configuration logically separated in commits so each can be reviewed or reverted independently.
- The existing `docs/mobile-client-plan.md` contains stale language saying major screens are placeholders and repeats some completed work under “remaining.” Treat this status document as the current summary and clean up the older plan in a later documentation pass.
- The existing web Jest suite currently fails during setup because `TextEncoder` is not defined when React Router loads. Add the appropriate test-environment polyfill/setup before relying on the suite as a release gate.

## Must Complete Before External TestFlight

These are the recommended release gates, even if an internal development build is created earlier.

### P0 — Account, safety, privacy, and compliance

- Add an in-app account-deletion flow for users who can create accounts. It should clearly explain consequences, re-authenticate if required, delete/disable backend and Cognito identity data as designed, and handle retained transaction/moderation records in the privacy policy.
- Expose report-post/report-comment and block/unblock controls in the mobile UI. Backend/web support exists, but the mobile user-generated-content surfaces need equivalent accessible controls.
- Publish a privacy policy and support page, with working public HTTPS URLs.
- Create an accurate data inventory: account/profile data, user content, images, messages, social graph, transaction/review data, diagnostics, retention, deletion, and third-party processors.
- Complete App Store privacy disclosures and age-rating answers from that inventory.
- Add Terms of Use/community rules and make them reachable from registration/settings. Include marketplace behavior, prohibited content, reporting, moderation, and the fact that first-release transactions are arranged between users rather than processed by the app.
- Verify production API/WebSocket endpoints, TLS, authentication/authorization, upload restrictions, rate limits, and secrets/configuration. No development endpoint or privileged key should ship in the bundle.

### P0 — Mobile session-expiry recovery — Implemented, device QA pending

- The mobile client now has one session manager and one API client instead of independent header/error handlers in each endpoint service.
- Missing credentials or an unrecoverable HTTP `401` now clear the local session once, notify the root app, reset protected navigation state, unmount the authenticated shell, and show login.
- The client proactively refreshes near-expiry sessions and retries a `401` once after a single-flight refresh. Concurrent failures reuse the refreshed token instead of starting duplicate refresh requests.
- A repeated endpoint `401` now probes the known authenticated `/users/me` endpoint before invalidating the whole session. If the probe succeeds, the endpoint error remains local and the user stays signed in.
- Ordinary `403`, backend, and offline/network failures remain feature errors and do not log the user out.
- Cognito refresh failures are classified: confirmed invalid/revoked credentials end the session, while transient network/service failures preserve it. Temporary bootstrap failures likewise keep the stored session.
- Realtime messaging stops reconnecting after a typed session-expired error.
- Explicit logout uses the same awaited invalidation path, and session revision protection prevents an older in-flight refresh from overwriting a logout or newer login.
- Direct bearer-header construction, stored-session reads, and response error parsing were removed from the catalog, collections, suggestions, profiles, Showroom, messaging, and bootstrap services. Remaining raw fetches are intentionally limited to Cognito, the central client, local asset reads, and presigned image uploads.
- Manual QA exposed a backend routing mismatch for authenticated Showroom viewer state. An exact JWT-authorized `GET /showroom/{post_id}/viewer` API Gateway route has been added in the sibling `LaicaiApi` project; it must be deployed before the endpoint itself works in production.
- TypeScript validation and an iOS Expo export pass. Device regression remains required for cleared storage, valid refresh, revoked refresh, backend `401`, backend `403`, offline failure, concurrent `401` responses, and logout followed by immediate login.

### P0 — Release configuration and assets

- Produce a final 1024×1024 app icon and configure it in Expo; review adaptive/icon needs before Android later.
- Configure and visually verify splash/launch assets on supported iPhone sizes.
- Decide supported devices. If the UI has not been tested on iPad, set `supportsTablet` to `false` for the first release; otherwise perform full iPad QA.
- Set and verify user-facing photo-library permission text.
- Prepare App Store name/subtitle, description, keywords, category, support contact, screenshots, and reviewer notes/demo credentials.
- Confirm versioning and production ownership: marketing version, build auto-increment, Expo owner/project, Apple account owner, and bundle identifier.

### P0 — QA and operability

- Run a real-device regression matrix covering fresh install, registration/confirmation, login/session refresh/logout, account deletion, catalog/collections, post create/edit/upload, likes/comments/reporting, direct and listing chat, unread/reconnect behavior, transaction status/reviews, profile/settings, slow/offline networks, expired sessions, and denied photo permission.
- Test with at least two user accounts and one admin account so social, messaging, blocking, reporting, and transaction flows are exercised end to end.
- Add a small automated smoke suite around auth/session restoration and the highest-risk mutations: collection changes, post publishing, messaging, and transaction status.
- Add production error monitoring/crash reporting and enough structured backend logging to diagnose a tester issue without exposing message or credential content.
- Define a support/triage path and a release rollback/disable plan for risky server-driven features.

## Can Wait Until After First External TestFlight

- Native push notifications (WebSockets currently cover live in-app updates only).
- Offline-first caching and advanced retry/queue behavior.
- Full analytics/product funnels beyond privacy-conscious operational telemetry.
- Universal mixed search across cars and Showroom.
- Google-style address autocomplete.
- Deeper recommendation/feed modes and additional Showroom post types.
- Cart, checkout, payments, shipping labels/tracking, refunds, and richer transaction states.
- Video/media expansion.
- Google Play release and Android store assets.
- Extracting shared API/types packages from the monorepo; useful, but not a release gate.

## Recommended Work Order While Enrollment Is Pending

1. Complete device regression for the new mobile session-expiry recovery.
2. Implement mobile account deletion and mobile report/block controls.
3. Write/publish privacy, support, Terms of Use, and community-guideline pages; complete the data inventory.
4. Finalize icon/splash assets and decide iPhone-only versus tested iPad support.
5. Add error monitoring plus a minimal smoke-test suite.
6. Run the real-device two-user/admin regression pass and fix release-blocking issues.
7. Prepare screenshots, listing copy, privacy answers, age rating, and TestFlight review notes.
8. Finish and safely validate the admin AI-cleanup feature independently of the mobile release.
9. When Apple membership activates, create the App Store Connect record, link credentials, build the production `.ipa`, and start with internal TestFlight testers.

## Verification Snapshot

At the time of this review:

- web production build: passes, with pre-existing ESLint/accessibility and hook-dependency warnings;
- mobile TypeScript check using the mobile workspace compiler: passes;
- `git diff --check`: passes;
- web Jest suite: blocked during setup by missing `TextEncoder`; no test cases currently run;
- dedicated automated mobile test script: not currently defined;
- end-to-end device/TestFlight regression: not yet completed.

The warning backlog does not currently block compilation, but accessibility warnings and hook dependency warnings should be triaged before a broad public launch because some may represent real interaction or stale-state bugs.
