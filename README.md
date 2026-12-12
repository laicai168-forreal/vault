# Malo Frontend Monorepo

This repo now uses a small app-based structure:

```text
malo/
  apps/
    web/
    mobile/
  docs/
```

## Current Apps

- `apps/web`
  - the existing Create React App frontend
- `apps/mobile`
  - placeholder folder for the future Expo client

## Web App Commands

From the repo root:

```bash
npm run dev:web
npm run build:web
npm run test:web
```

Or directly from the web app folder:

```bash
cd apps/web
npm start
npm run build
npm test
```

## Mobile App Commands

From the repo root:

```bash
npm run dev:mobile
npm run ios
npm run android
```

Or directly from the mobile app folder:

```bash
cd apps/mobile
npm start
npm run ios
npm run android
```

## Environment

The web app environment file now lives at:

```text
apps/web/.env
```

## Backend Integration

The web app currently talks to several backend surfaces:

- `GET /cars` for the car list and car detail
- `GET|POST|DELETE /collections` for the user collection
- `POST|DELETE /likes` for likes
- `POST /crawl_*` and `POST /add` for crawler/admin helpers
- `GET /poll-crawler-logs` for crawler logs
- `/users/*`, `/showroom/*`, and messaging/order history APIs from the user backend

The sibling backend repo is:

- [LaicaiApi](/Users/zhuodiao/workplace/LaicaiApi)

To point the web app at your own backend deployment, set these variables in `apps/web/.env`:

```env
REACT_APP_COLLECTION_API_BASE_URL=http://localhost:4001
REACT_APP_USER_API_BASE_URL=http://localhost:4001
REACT_APP_CRAWLER_API_BASE_URL=http://localhost:4002
REACT_APP_ADDITIONAL_DATA_API_BASE_URL=http://localhost:4003
REACT_APP_LOG_API_BASE_URL=http://localhost:4004
```

Notes:

- `REACT_APP_COLLECTION_API_BASE_URL` must point to an API that accepts `Authorization: Bearer <cognito-access-token>`.
- `REACT_APP_USER_API_BASE_URL` must point to a deployed backend that serves both `/users/*` and `/cars` and uses the same Cognito user pool and app client as the frontend.
- If you want a single local backend origin instead of multiple URLs, keep the same routes and set the relevant variables to the same base URL.

## Garajoy design workspace

[Open Garajoy — Website Design Workshop in Figma](https://www.figma.com/design/GFk609FDFeqHlQBvcZFq0t)

The editable workspace covers Marketplace, Showroom and the selling-item detail page.
Use **Current website** as the reference and **Your design changes** to explore layouts, spacing, colours and typography. Leave Figma comments or share a frame link when a change is ready to implement.

Figma edits are design proposals; they do not automatically change the live website.
