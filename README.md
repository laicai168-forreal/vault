# Garajoy

Garajoy is a marketplace for new and preowned finds, starting with diecast collectibles. Individual sellers build storefronts, buyers discuss items in chat, and purchases from the same seller can share one negotiated shipping quote.

**[Visit garajoy.com](https://garajoy.com)** · [Backend repository](https://github.com/laicai168-forreal/all_sho_api) · [Design workspace](https://www.figma.com/design/GFk609FDFeqHlQBvcZFq0t)

The public website is in beta. Garajoy currently charges **0% platform commission**; payment processing and delivery costs may apply. The React Native iOS app is distributed privately through Apple TestFlight, not the public App Store.

## Screenshots

Current public website, captured while signed out. These show the real web application; they are not native iOS screenshots.

### Marketplace

Browse available and pending listings, search items, save favorites and add items to a seller-grouped cart.

![Garajoy marketplace with shipping and availability filters and item cards](docs/screenshots/marketplace.jpg)

### Listing details

Inspect photos and condition, choose a quantity, chat with the seller, buy now or add to cart.

![Listing details with photo gallery, quantity controls and buying actions](docs/screenshots/listing-detail.jpg)

### Seller storefront

A seller's available items lead their public profile, with collection and showroom features kept separate.

![Seller storefront with a profile and items for sale](docs/screenshots/seller-storefront.jpg)

## Product capabilities

- Separate marketplace listings and showroom posts, private image uploads, item search, saved items and owner-only bulk post deletion.
- Inventory quantities, server-checked availability and quote-stage reservations to prevent overselling.
- Seller-grouped carts, combined shipping negotiations, quoted prices and Stripe Connect checkout.
- Order-linked conversations, chat photos, shipment tracking through 17TRACK and order/return workflows.
- Seller onboarding and operational/reporting pages, with platform totals and error monitoring restricted to administrators.
- React Native listing creation and editing, photo uploads, account/session handling and chat/quote push notifications through Expo/APNs.
- Public listing SEO: generated titles/descriptions, known brand aliases, product structured data and a sitemap.

## Stack and repositories

| Part | Technology |
| --- | --- |
| Web | React, TypeScript, Redux Toolkit, React Router, Sass, Material UI |
| iOS client | React Native, Expo SDK 54, EAS Build/Submit, App Store Connect, TestFlight |
| Backend | Python, FastAPI, PostgreSQL, REST APIs, WebSockets and background workers |
| Hosting/storage | Docker on Alibaba Cloud, private OSS media; AWS Cognito for authentication |
| Integrations | Stripe Connect, 17TRACK, Expo push service / Apple APNs |

This repository contains the web and mobile clients. [all_sho_api](https://github.com/laicai168-forreal/all_sho_api) contains the portable backend, database migrations, workers and deployment documentation. The directory name `malo` and Expo slug `scale-garage` are retained internal identifiers.

```text
apps/web/       React web application
apps/mobile/    Expo / React Native application
branding/       Garajoy brand assets
docs/           Product, mobile and release documentation
```

## Local development

Use Node.js 22.16+ and npm 10.9.3. Install from the repository root so the shared workspace lockfile is respected:

```bash
npm ci
npm run dev:web
# In another terminal, when needed:
npm run dev:mobile
```

Configure web variables in a private `apps/web/.env` file. The client needs its Cognito pool/client identifiers and the API origin; these are public client configuration, not server secret keys.

```env
REACT_APP_API_BASE_URL=https://api.garajoy.com
REACT_APP_COGNITO_USER_POOL_ID=your-pool-id
REACT_APP_COGNITO_CLIENT_ID=your-client-id
```

Mobile uses `EXPO_PUBLIC_API_BASE_URL` and currently defaults to the same API. Restart the development server after changing build-time variables. The API must allow your development origin. Per-service web API overrides remain supported in `apps/web/src/api/config.ts`.

Use test accounts when connecting a local client to a hosted API: the data and payment mode come from that API, not from the page being on localhost. Follow the backend's documented sandbox workflow for simulated payments.

## Validation

```bash
CI=true npm run test:web -- --watchAll=false --runInBand
npm run build:web
npm --prefix apps/mobile run typecheck
node --test apps/mobile/tests/*.test.cjs
```

Mobile's runtime-resolution checks protect the React version required by its native renderer. EAS runs them after dependency installation as well.

## iOS distribution and notifications

The app uses `com.laicai.scalegarage` and the existing Expo project. The `testflight` profile creates signed store-distribution builds. Apple signing credentials and upload keys are configured privately; they are not part of this repository.

Chat messages, quote requests and quote proposals enqueue notifications on the backend. Expo forwards them to Apple APNs. The app requests device permission, registers the signed-in installation, opens the matching conversation on a tap, and revokes its registration on logout. Lock-screen alerts omit message bodies. New native modules require a new signed build.

See [TestFlight checklist](docs/ios-testflight-checklist.md) and [mobile client plan](docs/mobile-client-plan.md).

## Product and design documentation

- [Marketplace shopping flow](docs/marketplace-shopping-flow.md)
- [Project status and release readiness](docs/project-status-and-release-readiness.md)
- [Portable server refactoring plan](docs/portable-server-refactoring-plan.md)
- [Garajoy brand assets](branding/garajoy/v1/README.md)
- [Figma Website Design Workshop](https://www.figma.com/design/GFk609FDFeqHlQBvcZFq0t)

Figma contains editable marketplace, showroom and listing-detail references. Design edits do not automatically change the deployed website.

## Private files

Keep API keys, signing keys, server environments, local deployment state, database backups, recordings/logs and build archives out of Git. Files under `.local/` and private environment/signing formats are ignored. Public API image URLs may expire; display the URLs returned by the API and refresh data instead of persisting signed URLs.
