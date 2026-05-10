# Showroom Rollout Phases

This document tracks the staged rollout for collector posts, selling posts, and future marketplace discovery.

## Product Direction

`Showroom` is the umbrella content feature for collector-created posts.

The system is designed around one shared post foundation with explicit `post_type`, instead of building a completely separate social-post system and selling-post system.

Current intended post types:

- `display_only`
- `selling`

Possible future post types:

- `review`
- `collection_update`
- `trade_story`

The key principle is:

- `Showroom` is the mixed collector content surface
- `Marketplace` is a filtered/searchable experience over `selling` posts

### Marketplace Chat Direction

For the current lightweight selling flow:

- marketplace conversations should be product-tied chats, not generic direct-message threads
- the same two users discussing different selling posts should land in different conversations
- seller-facing transaction status should be managed from that product-tied chat for now
- some sold listings may still exist without a tracked buyer until later checkout/cart flows are added

## Storage Recommendation

### Source Of Truth

Use `Postgres` as the source of truth for:

- showroom posts
- selling post details
- comments
- likes
- tags
- post-to-car relations

Use `S3` for:

- post images
- future video/media assets

Do not start this feature in DynamoDB.

Reason:

- posts are relational
- comments are relational
- tags are relational
- linked cars come from an existing relational dataset
- selling metadata will need clean filtering and later search

## Core Data Model

### Shared Post Foundation

Recommended base table:

- `showroom_posts`

Core fields:

- `id`
- `user_id`
- `post_type`
- `title`
- `description`
- `visibility`
- `status`
- `created_at`
- `updated_at`
- `published_at`
- `like_count`
- `comment_count`
- `image_count`

### Shared Supporting Tables

- `showroom_post_images`
- `showroom_post_comments`
- `showroom_post_likes`
- `showroom_tags`
- `showroom_post_tag_links`
- `showroom_post_car_links`

### Selling Extension

Recommended extension table:

- `showroom_selling_details`

Fields:

- `post_id`
- `price`
- `currency`
- `condition`
- `location`
- `shipping_supported`
- `selling_status`

Important note:

- `selling` posts must contain price information
- selling-only fields should stay isolated from normal display posts

## Retention Policy

### Keep Permanently

Retain indefinitely unless removed by user action or moderation:

- posts
- comments
- likes
- tags
- post-to-car relations

### Temporary Upload Retention

Use temporary upload prefixes for unconfirmed images.

Recommended cleanup:

- remove abandoned temporary post images after `24 hours`

### Delete Strategy

Recommended behavior:

- soft delete posts first
- soft delete comments first
- optional hard-delete cleanup job later

## Feed Strategy

Phase 1 recommendation is simple, deterministic feeds rather than heavy recommendation systems.

Initial feed tabs:

1. `Following`
2. `Friends`
3. `Hot Topics`
4. `Popular`

### Following Feed

- posts from followed users
- reverse chronological

### Friends Feed

- posts from mutual-follow friends
- reverse chronological

### Hot Topics Feed

- recent posts with trending tags
- weighted by freshness plus engagement

### Popular Feed

- broader discovery feed
- simple weighted score from likes, comments, and freshness

Recommended early popularity score:

- `likes * 3 + comments * 5 + freshness_decay`

## Current Phase

### Phase 8: Moderation And Safety

Goal:

- add the baseline protections needed before a broader public rollout

Current implementation focus:

- server-side rate limits for posts, comments, and reports
- post/comment reporting flow
- lightweight admin moderation endpoints
- blocked-user filtering in authenticated showroom and marketplace feeds
- keep public browsing simple while authenticated users get safer personalized visibility

## Completed Lightweight Marketplace Scope

The current lightweight marketplace layer is now in place on top of Showroom:

1. seller-controlled selling status
2. product-tied marketplace chat
3. sold-only mutual review
4. reputation summary on user home
5. order history
6. dedicated paginated reviews page

This means the current system is already usable for:

- listing items for sale
- contacting a seller from a selling post
- keeping a per-product buyer/seller conversation
- marking a transaction as `available`, `pending`, or `sold`
- leaving bilateral trust feedback after a sold chat
- showing trust history on user-facing profile surfaces

## Pending / Optional Next Steps

These are intentionally deferred and should be treated as future work rather than missing bugs in the current lightweight release:

### Commerce Foundations

- cart / checkout
- payment authorization and capture
- shipping address capture
- shipment creation
- tracking number support
- refund / cancellation handling

### Stronger Buyer Identity

- guaranteed buyer resolution through checkout or cart flow
- support for sold posts that were completed outside the chat flow
- stricter linking between a completed sale and the final buyer identity

### Marketplace Trust Expansion

- split review history into seller-facing and buyer-facing views
- sorting and filtering for reviews
- dedicated admin moderation flow for reviews
- report / hide controls for abusive review content

### Transaction Lifecycle Expansion

- richer transaction statuses beyond `available`, `pending`, and `sold`
- seller and buyer acknowledgements
- order-level notes or timeline
- future shipping / payment / delivery state shown inside the transaction chat

### Mobile Readiness Follow-Up

- reuse the same HTTP and websocket contracts in the mobile client
- keep product-tied transaction chat as the main marketplace interaction model
- add mobile push notifications later as a separate delivery layer from websocket

## Planned Phases

### Phase 1: Showroom Post Foundation

Goal:

- let users publish and view collector posts

Scope:

- create showroom post
- post title
- post description
- up to `10` images
- up to `10` linked cars
- tags
- post detail page
- basic user showroom/profile posts view

Rules:

- images max: `10`
- linked cars max: `10`

### Phase 2: Selling Post Type

Goal:

- support commerce-ready posts inside Showroom

Scope:

- add `selling` post type
- require price information for selling posts
- add selling metadata table
- show selling badge/state in Showroom
- keep shared post/comment/tag/image model

Rules:

- `selling` posts must include price
- selling-specific fields should not be required for `display_only`

### Phase 3: Comments And Reactions

Goal:

- make Showroom social

Scope:

- comments
- likes
- counts
- delete own comment
- delete own post

### Phase 4: Feed Tabs

Goal:

- make Showroom content discoverable

Scope:

- Following feed
- Friends feed
- Hot Topics feed
- Popular feed
- simple ranking and pagination

### Phase 5: Car-And-Tag Discovery

Goal:

- connect Showroom more tightly to the car database

Scope:

- browse posts by linked car
- browse posts by tag
- tag pages
- car model related post sections
- trending tags

### Phase 6: Marketplace View

Goal:

- expose `selling` posts as a dedicated searchable commerce surface

Scope:

- Marketplace page filtered from Showroom
- search selling posts only
- filter by price, tags, car links, seller
- separate marketplace browsing UX while preserving shared post foundation

Important note:

- Marketplace should be a filtered product surface over `selling` showroom posts
- it should not become a second independent post system

### Phase 7: Media Expansion

Goal:

- improve content richness

Scope:

- better image gallery experience
- image ordering
- future support for video
- upload draft lifecycle cleanup

### Phase 8: Moderation And Safety

Goal:

- protect the feature before broad rollout

Scope:

- rate limits
- report post
- report comment
- moderation states
- blocked-user visibility rules
- spam controls

## Guidance For Future Work

- Keep one shared Showroom post model as the base.
- Use `post_type` to distinguish display and selling behavior.
- Keep selling-specific fields in a separate extension table when possible.
- Do not overbuild recommendation early; start with deterministic feed logic.
- Keep media in S3 and metadata in Postgres.
- Let Marketplace evolve from Showroom instead of forking into a separate content system too early.
