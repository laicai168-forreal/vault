# Garajoy iOS TestFlight checklist

Updated December 4, 2026. The first phone release focuses on creating and editing selling listings. Public App Store submission and full native checkout parity are separate milestones.

## App identity

- Display name: Garajoy; interface and permission descriptions: English.
- Existing bundle identifier: `com.laicai.scalegarage` (keep it).
- Existing Expo project: `@justindiaw/scale-garage`, project ID `838c4990-23cd-4281-ad3d-f5423d08262a`.
- API: `https://api.garajoy.com`; existing Cognito accounts and private OSS uploads.
- Apple Developer membership: user reports enrollment already completed; verify the chosen account in App Store Connect.
- User signed into the chosen Apple developer account in Chrome. Do not use the previous development email.
- Verified existing App Store Connect record: Apple ID `6820793377`, bundle ID `com.laicai.scalegarage`, primary language English (Canada). Renamed the unpublished record from Scale Garage to Garajoy; Apple confirmed saved.
- TestFlight currently has no builds. Apple displays an updated Developer Program agreement requiring the account holder’s review before submissions.
- First distribution: internal TestFlight for the owner, followed by invited testers. Uploading a build to TestFlight does not publish it in the App Store.

## Posting release scope

- [x] Independent selling and showroom composers; Sell tab, Marketplace and My Posts entry points.
- [x] CAD pricing, condition selection, province/postal validation and seller-location defaults.
- [x] Shipping and local meetup choices, with at least one required.
- [x] Camera/library photos, JPEG conversion, resizing, cover ordering and per-photo upload retry in selling.
- [x] Selling drafts scoped to the signed-in user on the device, restored for seven days.
- [x] Optional diecast catalog associations and editing of existing selling posts.
- [x] Seller availability controls using the existing API's reservation rules.
- [x] Logo palette, app icon and English camera/photo permission descriptions.
- [x] Store-distribution `testflight` build profile, API origin pinned and build-number auto-increment.
- [x] Local app entry point so npm workspace hoisting cannot break Expo's default relative App import.
- [ ] Physical iPhone check of camera, photo upload, draft recovery, edit and publish.

## Release gates

1. User signs into App Store Connect in Chrome with the enrolled developer account. Confirm the team and existing app record before creating anything.
2. Verify bundle ID ownership, signing credentials and current EAS build allowance. Do not buy an EAS plan or create paid services without approval.
3. Run the code checks below and confirm a clean dependency installation. The historical October iOS build failed in dependency installation; it is not a successful release.
4. Build the `testflight` store-distribution profile. Apple authentication, verification and agreement steps belong to the user; signing access must be approved when needed.
5. Upload the successful IPA to the matching App Store Connect record, wait for Apple processing and enable internal testing.
6. Owner installs using Apple's TestFlight app and follows the device checklist. Record the actual build ID and number here after upload; none is claimed uploaded yet.

## Commands

Use the repository's npm 10 package manager and workspace lockfile. Do not create a separate mobile package lock.

```sh
cd /Users/zhuodiao/workplace/malo
npm run typecheck --workspace malo-mobile
npm run test:posting --workspace malo-mobile
cd /Users/zhuodiao/workplace/malo/apps/mobile
npx expo install --check
npx expo export --platform ios --output-dir /private/tmp/garajoy-mobile-ios-export
npx eas-cli build --platform ios --profile testflight
npx eas-cli submit --platform ios --profile testflight
```

The submit command must target the verified build, not an arbitrary older build. The verified App Store Connect numeric app ID `6820793377` is pinned in both submit profiles.

## Device acceptance checklist

1. Install and launch; sign in with an existing Garajoy account.
2. Open Sell. Confirm seller location prefills when saved, and a new user can enter it and opt to save the default.
3. Select one iPhone photo and one HEIC photo, take a camera photo, remove one and choose a cover. Cards remain small. Denied camera permission offers library selection instead.
4. Try missing title, no delivery option, negative price, `1.34343242`, and a postal/province mismatch. Publishing must explain the error.
5. Type a listing, leave Sell and return. Restore the draft with the same account; another account must not see it.
6. Interrupt a photo upload. Successful photos stay; retry or remove failed ones before publishing.
7. Publish a real item with CAD price and correct shipping/meetup choices. Confirm it appears in My Posts and on `https://garajoy.com/marketplace`.
8. Edit the same item; retained photos, origin and catalog links survive. Publish changes and confirm the website reflects them.
9. Set an unreserved item pending, available and unavailable. Confirm website visibility and purchase availability match. Existing order reservations must still be enforced by the API.
10. Open Showroom → Share a showroom post. It must not ask for selling details.

Full native cart, payment, shipment and return screens are outside this first posting release. Those remain on the existing website until the next mobile milestone.

## Current release attempt — December 4, 2026

- User accepted the updated Apple Developer agreement.
- Existing remote certificate and store provisioning profile are active through October 8, 2027, team `M22ZHRHT32`; reused, without another Apple password login.
- Expo account `justindiaw` is on Free; allowance verified before starting: 0 of 15 iOS builds used in the December cycle, estimated bill $0.
- Build `b31789d9-ac19-4c3c-8c98-bbd4d86cc7bf`, version `0.1.0`, build number `2`, profile `testflight`, finished successfully on EAS at 23:49 UTC. Apple upload and processing still need completion.
- User approved Apple API internal-use terms and a dedicated Developer-role upload key, `garajoy-eas-submit`. The key was created with Developer access only. User located its download on Desktop; an owner-only copy is now in the ignored `apps/mobile/.local/apple-upload/` folder. Never paste its contents in chat.
- EAS Submit used the private local key for submission `bfd8676c-5117-4e98-87b2-2965239fbf6f`, which finished successfully. It is configured as a local-key source, not an EAS credentials-service key. App Store Connect app ID remains `6820793377`.
- Created internal group `Garajoy Owner Testing` (`859823a9-2fe7-4c40-a074-ecfe02bd0c56`) with automatic distribution off. Added the existing account holder, `diaozhuo2013@gmail.com` (not the old 163 address), as its only tester.
- Apple processed build `0.1.0 (2)` successfully. Build ID in App Store Connect: `5bac5581-c5b2-45b1-bee2-c1471ccd8434`. Attached it to `Garajoy Owner Testing`. Verified the group shows 1 tester and 1 build, with the owner marked Invited on December 4, 2026.
- Distribution milestone completed: the owner can accept the TestFlight invitation sent to `diaozhuo2013@gmail.com` and install build 2. Physical iPhone acceptance tests remain for the owner to run.

## Build 2 startup crash — December 4, 2026

- Owner reported an immediate launch crash on iPhone 12 Pro Max; TestFlight has matching build-2 crash feedback.
- Found a deterministic runtime fault: the production iOS bundle contains both workspace React 19.2.0 and mobile React 19.1.0. React Native 0.81.5 embeds renderer 19.1.0 and throws on an exact-version mismatch. The earlier bundle/export checks did not execute that guard.
- Added mobile-only Metro resolution for React and its JSX entry points. Website dependencies are unaffected. A fresh production bundle/source map now contains only mobile React 19.1.0.
- Added runtime-resolution regression tests and an EAS post-install gate. Verified renderer compatibility, React resolution from hoisted Expo/RN/icon packages, normal non-React resolution, TypeScript and posting validation.
- Chrome organization policy blocked the detailed crash ZIP download; no policy bypass was attempted. Thus the exact device exception stack has not been read.
- Replacement build 3 (`f44456d2-20bd-4b22-8b63-0acccebf2e12`) finished successfully. EAS upload `02bb7f87-47cf-4a72-9092-31eff61e5006` also finished successfully. Apple processing completed and build 3 (`1f089f55-7cb5-455d-8c34-97582c320a1a`) was assigned to `Garajoy Owner Testing`. Owner should update to `0.1.0 (3)` in TestFlight; physical-device launch confirmation is still required.
