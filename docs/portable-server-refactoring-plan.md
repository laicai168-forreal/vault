# Portable Server Refactoring and Migration Plan

## Checkpoint41 — actual Connect sandbox creation and seller eligibility (November26,2026)

Created/bound one synthetic seller account through the app’s durable intent using actual Stripe test APIs, verified a private single-use link without persisting it, and confirmed restricted/unready status. Local retained runtime upgraded with migrations002/003 only after an authenticated encrypted backup; all63prior tables matched exactly. Added separate sandbox pilot seller eligibility so the signed-in customer can manage their own storefront without admin/moderation privileges or changing the old checkout owner. API-only local override is active; base/cloud collection stays off. 369backend,100focused frontend tests and build pass. The user’s shipping-origin form is open and awaiting private input; full hosted verification/English UI and seller-scoped checkout lifecycle wiring remain. See `/Users/zhuodiao/workplace/LaicaiApi/deploy/CONNECT-SANDBOX-REHEARSAL.md`.


## Checkpoint40 — authenticated sandbox seller onboarding (November26,2026)

Added default-off first-seller Accounts v2 creation/recovery, immutable durable intents, private signed-JWT onboarding/status/refresh routes, platform/seller/mode/responsibility validation, verified capability readiness, stale-response fencing and single-use link throttling. The English seller panel distinguishes pending/ready/review, handles returns and expired links, rejects external destinations and never claims live collection. 368backend and99focused frontend tests plus build pass; the official SDK request shapes were exercised through a fake HTTP transport. Migration202611260003 applied only to the disposable regression DB. No real account/link/API request, Connect permission, credential, retained-runtime upgrade or deployment from this implementation. Actual Connect sandbox setup/rehearsal and seller-scoped checkout lifecycle wiring remain. See `/Users/zhuodiao/workplace/LaicaiApi/deploy/SELLER-ONBOARDING.md`. Public release32/real payments remain unchanged/off.


## Checkpoint39 — seller-connected marketplace routing (November26,2026)

Garajoy is the marketplace; its operator is the first seller with a separate storefront/payment role. Prepared immutable seller/platform/connected-account/mode bindings and durable per-checkout routing, explicit account-scoped request options, zero commission, English Checkout and cross-account payment/event rejection. Seller setup now describes the first-seller pilot; permissions remain restricted. The superseded single-merchant live collection flag cannot be enabled. 346backend and92focused frontend tests pass. Migration202611260002 was applied only to the disposable regression DB; no Connect account, key, permission, external payment, retained-runtime schema upgrade or deployment. Actual Connect onboarding and seller-scoped lifecycle wiring remain. See `/Users/zhuodiao/workplace/LaicaiApi/deploy/MARKETPLACE-PAYMENTS.md`. Public release32 and real collection remain unchanged/off.


## Checkpoint 38 — live provider preparation (November 26, 2026)

Prepared a separate, default-off owner live Stripe provider boundary with account/seller/origin/tax pins, activation checks, stable checkout/refund identities, aged-unknown retry limits and signed notification validation. 327 backend tests pass (26 new mocked provider cases); no live credentials, real charges, schema migration or deployment. The owner is completing Stripe activation privately; completion is not yet verified. The coordinator, funded receipts, recovery/financial services and UI still require mode-aware live integration. Public release32 and real collection remain unchanged/off. See `/Users/zhuodiao/workplace/LaicaiApi/deploy/LIVE-PAYMENT-READINESS.md` for the remaining first-sale gates.


## Checkpoint 37 — confirmed return and restocking (November 26, 2026)

Added an explicit complete-bundle custody/listing inspection step after approved full-refund closure. Separate never-dispatched and returned paths recheck Stripe, financial/delivery revisions, current listing/image hashes, full item IDs and original inventory ownership. One audited release per payment; replay cannot change a later buyer's purchase. No refund, shipping purchase or automatic custody decision is added.

301 backend tests,92 focused frontend tests and build pass. Physical release scenarios use mock provider fixtures; actual Stripe read verification/customer-denial checks left retained money and stock untouched. Encrypted local backup authenticated; migration202611260001 preserved all62prior table fingerprints and added an empty audit table. Only local test/connected runtimes were upgraded. Production remains release32 with collection disabled. See `LaicaiApi/deploy/CONFIRMED-RESTOCK.md` and private checkpoint37 evidence. Live adapter/account/tax readiness and the earlier operations/partial-refund work remain.

## Checkpoint 36 — audited owner resolution (completed November 26, 2026)

Added explicit keep-paused, verified resume-order-actions and verified full-refund closure decisions. The configured admin seller must confirm the reviewed revisions; fresh provider facts, pending events, order/delivery state and stock assignment are checked again. Decisions have stable retry identities and an audit of actor/context/provider basis. New financial events or changed facts revoke approval. Partial refunds and unresolved/lost disputes stay paused. No decision issues a payment/refund or releases stock.

285 backend tests,87 focused frontend tests and build passed. Final local runtime/Stripe-read verification passed after resuming the usage-limited check, and the customer's owner-decision attempt was denied without a decision or role change. Migration011 was applied only to local tests/connected sandbox after an authenticated encrypted backup;61prior tables preserved their existing values, excluding the additive approval column. Public release32 and live collection remain unchanged/off. See `LaicaiApi/deploy/FINANCIAL-RESOLUTION.md` and private checkpoint36 evidence. Explicit outside-refund return/restocking, partial allocation and the earlier live-readiness work remain.

## Checkpoint 35 — local disputes and outside refunds (November 24, 2026)

Added verified charge/refund/dispute observations, atomic webhook delivery holds, paid-charge polling, and restricted owner refresh. External partial/full refunds and disputes preserve the original receipt and stock history. Closed/won disputes do not automatically clear review; returns and refund races cannot release held stock. No money-operation or force-resolution endpoint was added.

265 backend and 83 focused frontend tests plus build pass. Real read-only Stripe verification matched the retained CAD60 capture/full Garajoy refund; disputes and partial refunds use mocked provider tests. Migration010 was applied only to disposable tests and the encrypted/backed-up local connected runtime, with all60prior table fingerprints unchanged. Public release32 remains untouched and live collection disabled. See `LaicaiApi/deploy/FINANCIAL-REVIEW.md` and private checkpoint35 evidence. Explicit operator resolution, dispute evidence operations, external alerts, retention and live/tax setup remain.

## Checkpoint 34 — local durable payment recovery (November 24, 2026)

Added a strictly sandbox-gated leased recovery worker, bounded backoff/eight-failure review queue, revision-checked/audited owner retries and a restricted English operator page. Unknown creation beyond23hours stops rather than replaying a potentially pruned idempotency key. Unmatched/dashboard refund events remain visible and block dispatch; paid-item retries recheck actual charge capture. Provider payloads and error messages are not stored in the queue. No new refund is authorized by recovery.

249backend tests,77focused frontend tests and build pass. Actual unpaid Stripe sandbox checkout→saved cancellation intent→automatic worker expiration/released holds passed, with no real money. Connected local runtime was encrypted/backed up before migration009; only that runtime and disposable tests were migrated. Production remains release32 with collection disabled. External dispute ingestion/alerts, partial refunds, retention and live adapter/tax/Stripe setup remain. See `LaicaiApi/deploy/PAYMENT-RECOVERY.md` and private deploy/.local/checkpoint34/.

## Checkpoint 33 — production release activated (November 24, 2026)

The owner-approved payment-disabled release is live at https://garajoy.com: website `checkpoint32-6540f267`, API/worker/scheduler `scale-garage-api:checkpoint32`, migration image `scale-garage-migrations:checkpoint32`. All 11 pending migrations completed (16 total). Exact before/after fingerprints confirm all 43 prior application tables were unchanged; the 15 new tables were empty at activation. App/backup grants and a complete production backup-role dump passed.

All 26 public static files match the staged hashes. Trusted HTTPS, deep links, HTTP/www redirects, accepted/rejected CORS, authenticated Chrome buyer/seller order views, seller/currency-grouped cart and catalog loading passed; all 42 catalog image elements loaded. Both payment webhooks correctly return 503, and all three running app services explicitly keep Stripe tests, funded rehearsal and owner checkout disabled with tax policy unconfigured. No real payment/order or upload-write fixture was created during cutover.

Verified encrypted backups immediately before and after the upgrade are retained on this Mac under `deploy/.local/checkpoint33/`; the recovery identity stayed Mac-only. Original images, website and private configuration/source rollback copies remain on the server. No new paid service, provider credential or carrier label was introduced. See `LaicaiApi/deploy/RELEASE-32.md` for the current state, rollback and remaining live-payment work. This entry supersedes checkpoint32's staged-only status below.

## Checkpoint31 — connected sandbox checkout complete (November24,2026)

Connected the adapter, durable session/stock coordinator, funded receipts, delivery, tax-inclusive refunds/accounting, cancellation/recovery and signed-webhook journal. Actual English Stripe CAD60 test payment→sold inventory→shipment→buyer receipt→full refund→return passed; receipt retained,2items available again. A second unpaid session closed at Stripe before holds released. Four signed events returned200/processed.235backend/73frontend tests and build pass. Localhost3001 now targets fresh connected API18081; old sandbox18080/public site/data unchanged. No real money, live tax decision, label purchase or deployment. Full resume details and remaining launch requirements: backend deploy/CONNECTED-CHECKOUT.md; evidence deploy/.local/checkpoint31/.

## Checkpoint30 — gated Stripe adapter and tax contract (November24,2026)

Added immutable server checkout/tax contracts, durable saved SDK parameters/session identity, stable retry keys and provider-verified tax-inclusive capture normalization into the funded-order core. English/CAD/one shipping charge/zero commission. Unknown tax policy is rejected; no13% assumption, production tax classification or registration was selected. The new adapter is off, test-only, has no public charging route and rejects live network calls.224backend tests pass; provider responses mocked. No frontend/public/sandbox runtime activation. Migrations applied only to the disposable lifecycle database. See backend deploy/OWNER-STRIPE-ADAPTER.md and deploy/.local/checkpoint30/ for evidence and the remaining three launch milestones: durable coordinator; tax-inclusive refund/operations integration; owner merchant/tax setup plus concrete cutover approval.

## Checkpoint29 — funded-order core and isolated sold-stock lifecycle (November24,2026)

Implemented the next production-checkout foundation: durable provider-neutral payment receipts and whole-bundle purchased inventory. This is not live payment activation. The only current adapter is the existing server-verified Stripe test settlement, and its new funded lifecycle is disabled by default. FUNDED_ORDER_REHEARSAL_ENABLED additionally requires the Stripe sandbox configuration and a separate database whose name starts garajoy_stripe_test_lifecycle. Settings reject production, carsdb and the retained garajoy_stripe_test sandbox. No live-success endpoint or live-key adapter exists. The mode column reserves a live value for future implementation; that is not an enabled live pathway.

Additive migration202611240004_funded_order_core adds immutable payment amount components (CAD item subtotal, one shipping amount, test tax0, total and zero commission), provider payment-reference uniqueness, one receipt per order and purchased-item history with a unique active purchase per listing. It extends order states to paid/shipped/completed/refund_pending/refunded/return_pending/returned. Generic stock guards block legacy edits/relisting while purchased and prevent hard deletion of listings with purchase history. Paid order receipts are participant-private and preserve their original gross capture after refunds; their IDs contain no card/customer/bank data.

In the explicitly isolated rehearsal only, valid paid settlement validates every hold, releases only its own reservations, creates the receipt, marks all bundle selling_details sold, inserts purchase entries and changes the order to paid in one transaction under stable listing/order locks. Duplicate notifications cannot create a second receipt or sell again. A mid-write failure rolls all state back for retry. Missing holds or inconsistent payment/delivery data remain payment-review cases rather than partial sales; the captured review remains in the test attempt, not a falsely paid generic receipt. The existing retained sandbox still uses its shadow inventory ledger and does not change real selling_status.

Shipment and buyer receipt/pickup advance the core to shipped/completed. A refund request preserves the stock while processing. A full succeeded refund before dispatch releases the whole bundle and leaves a refunded order/receipt. After shipment/receipt, refunded items stay sold until the complete return is recorded; then the order is returned and items become available. Purchase history is retained. A new purchase creates a new quote/order/receipt; funded orders cannot be cancelled/requoted/reused, even after refund or return. The English order UI displays the rehearsal lifecycle and retained gross receipt, with no claim of real money or bank payout. Failed/uncertain refund states retain protection and still require future operator remediation.

Validation:206backend tests,64frontend tests and production build pass with existing warnings. A separate disposable lifecycle database exercised paid→shipped→completed→return_pending→returned, pre-dispatch refunds, pickup, legacy-write/history guards, atomic rollback/retry, missing reservations, duplicate notifications and resale of returned items with both original/new receipts intact. Existing payment/auth/abuse/accounting tests also pass. Frontend checks retain the receipt and hide cancel/requote after refund. Provider responses in this new lifecycle rehearsal were mocked; no additional Stripe payment was made and no browser seller sign-in bypass was used. Existing signed-token route tests and earlier actual Stripe test sessions remain intact.

No foundation migration or enablement was applied to the retained local sandbox or cloud database; only disposable regression/lifecycle databases changed. Public webcheckpoint21/backendcheckpoint19 and live payments are unchanged. The existing local sandbox app/API/database remain for review and the new flag remains false there. No staging/commits. Evidence: backend deploy/.local/checkpoint29/. Temporary regression database stopped after checks.

Remaining production integration: add an explicitly gated live provider adapter and mode-bound webhook/idempotency handling; resolve live tax policy and snapshots (no hardcoded13%); complete owner merchant activation/live credentials with owner action; durable exception/dispute/failed-refund operations and reconciliation; privacy/address-retention and receipt/support policies; encrypted backup/migration/rollback and deployment verification. Current core is a foundation, not a ready-to-activate live checkout. Cheaper manual carrier booking and the fixed same-seller shipping quote remain independent of payment processing; no carrier account/label was purchased.

## Checkpoint28 — seller payment fee reconciliation (November24,2026)

Added a seller-only Stripe sandbox payment summary to the order detail view. It reports captured gross including shipping, provider-reported transaction fees, original payment balance impact, refunded amount, refund fees/credits, refund balance impact and combined balance change. Garajoy commission stays zero. Pending fee data is unknown, never guessed as zero or calculated using a fixed percentage. Original Stripe funds status and checked timestamp are displayed; no bank payout, profit or delivery-cost deduction is claimed. Postage/packaging remain external costs. English UI and existing English Checkout creation settings are retained.

POST /commerce/orders/{id}/stripe-test/accounting accepts only attemptId. It requires verified authentication, order ownership by the caller as seller and the configured sandbox store. The attempt must be a recorded paid/review test payment. It retrieves the bound Checkout Session, expands latest_charge.balance_transaction and, for the known succeeded full Garajoy refund, retrieves its expanded balance transaction. It verifies test mode, order/session/payment/charge binding, CAD amounts, source identities, exact integer arithmetic and refund metadata. No caller-supplied fee, amount, payment reference or status is accepted. Buyers receive no accounting snapshot in order responses and cannot invoke refresh; unrelated orders return404. Only sanitized amounts/status/timestamp persist, with no raw card, address, customer, bank or client-secret data.

The provider's balance amount minus fee must equal net. A missing asynchronous balance transaction yields pending. A known refund pending/failed state or unknown external refund/dispute does not produce a final combined amount. A full refund may leave an original fee cost or a provider-returned fee credit; actual balance data decides. Provider calls hold no DB locks. Refund creation/state changes invalidate cached accounting, and a concurrent refund change rejects an in-flight stale check. Compare-and-swap revision prevents competing fee refreshes overwriting each other. Checks inside15seconds reuse the saved result; errors preserve the earlier timestamped snapshot and UI labels it as older. This is manual on-demand order reconciliation, not automated bank payout/account-wide bookkeeping.

Actual provider read-only rehearsal used the retained checkpoint27 CAD60 paid test and checkpoint25 CAD60 refunded test. Stripe reported204cents fees,5796cents original balance impact; the refunded test had6000cents refund debit and combined-204cents. Both original payment balances were still pending. Buyer-facing order reads concealed the seller fee details, and payment/fulfillment states stayed unchanged. These are simulated funds and account-specific test data, not guaranteed live pricing. The configured synthetic seller called the normal service; signed-JWT HTTP tests independently verify seller-only access. Seller interface is covered by component tests; no buyer role was expanded and no browser-owner sign-in bypass was used. Evidence: backend deploy/.local/checkpoint28/provider-receipt.json.

Validation:198backend tests,63frontend tests and production build pass with existing warnings. Coverage includes missing fees/refund balances, wrong/live/cross-currency/provider data, source/net/boolean tampering, buyer/outsider access, client amount rejection, fee credits, refund invalidation/races, concurrent refresh ordering and stale network errors. Additive migration202611240003_stripe_test_accounting applied only to local sandbox and disposable regression databases. Public webcheckpoint21/backendcheckpoint19 and cloud configuration/schema remain unchanged. No live keys, bank transfers, new charges/refunds or label purchases occurred in this checkpoint. No commits/staging. Local sandbox app/API/database remain for review; temporary regression database stopped after checks. No webhook listener was needed for these read-only provider queries.

Next: production-capable owner checkout/order-state implementation behind an off-by-default gate, rather than exposing sandbox states as live orders. Before real collection: resolve tax behavior, owner Stripe activation/live credential setup, production webhooks and refund/dispute reconciliation with operational alerts, real inventory/order transitions, receipt/support policies, address retention and safe deployment/rollback verification. Cheaper shipping stays a manual provider workflow until accounts/API access are chosen; it does not block completing the payment core. Multi-seller Connect payouts remain deferred.

## Checkpoint27 — paid address and combined-parcel packing (November24,2026)

Continued the payment completion work alongside the abuse protections. After a verified paid Stripe test session, fulfillment saves only recipient name, delivery street lines, city, province, postal code and country. Completeness/length/control characters and consistency with the quote province/postal code are checked before whole-bundle allocation; missing/invalid addresses go to payment review. This does not verify postal deliverability. Address is private to authenticated order participants, with private/no-store responses; unrelated users receive404. No card, email, phone or raw provider payload is added to the delivery snapshot. Address retention/erasure operations remain live-launch work.

The snapshot is not editable through client delivery requests or chat. Dispatch re-fetches the authoritative test payment and compares its current shipping address against the saved snapshot. Changed or missing addresses block dispatch. Historical test fulfillment rows are not backfilled and cannot dispatch without a complete snapshot; use a refund/new checkout after resolving an address. Pickup does not require a shipping address.

Seller packing now lists all bundle items, shows the paid delivery address and requires one outer parcel's whole grams/centimetres, booking provider, delivering carrier and tracking reference before confirming shipment. Booking provider is separate from carrier: a label may be booked through Stallion but delivered by UniUni or another carrier. UniUni and Dragonfly/Intelcom are added to the carrier choices. Service name is optional bounded plain text. Measurements are a local draft until shipment confirmation; saved parcel/service/booking data share existing revision/audit/idempotency checks. App measurement bounds are validation limits, not claims about carrier acceptance. No label purchase, rate API, carrier notification or tracking webhook is integrated. Paid shipping amount is immutable through this form; a later label adjustment cannot silently charge the buyer.

Actual approved sandbox rehearsal: normal signed-in Chrome buyer paid CAD60 for the two synthetic items (45items +15one shipping charge), using a synthetic Toronto address matching the quote. Signed checkout.session.completed reached the local webhook with200. The synthetic seller used the normal service to record one500g25x20x10cm test parcel, bookingProvider=stallion, carrier=uniuni and TEST-PACKING-0027. Chrome displayed the saved address, UniUni carrier and Stallion booking reference; the total remained60. No buyer permissions were expanded and no label/carrier shipment or real payment was created. Seller packing UI is covered by frontend tests; actual seller mutation used the fixture service, not a buyer auth bypass. Evidence: backend deploy/.local/checkpoint27/.

User requested English throughout. New sessions explicitly use locale=en and English Garajoy (Sandbox) branding; checkout disclosures and app copy are English. The actual paid session above predated that setting, so its hosted form used the prior auto locale. Existing immutable session parameters are not rewritten; English creation parameters are regression-checked for future sessions. Dashboard language/preferences are unchanged.

Validation:179backend tests,57frontend tests and production build pass with existing warnings. Includes incomplete/malformed/changed-address handling, private HTTP reads with real signed tokens, missing historical addresses, bounded parcel inputs, client-address rejection and preserving the paid amount when using different booking/carrier identities. Migration202611240002_stripe_test_packing applied only to local sandbox/regression databases. Public webcheckpoint21/backendcheckpoint19, cloud schema, Cognito and live payment settings unchanged. No staging/commits. Temporary listener/regression database stop after verification; sandbox3001/API18080/database remain for review.

Resume order: a565abf8-d0b2-4833-af1a-acd3af957e84, paid/shipped TEST only, two inventory entries retained and buyer receipt still available. Earlier checkpoint25 returned test order was cancelled without deleting its checkpoint26 report; other synthetic histories remain. Next: seller payment reconciliation/launch readiness and promoting test-only funded inventory/order behavior into a carefully gated live implementation; tax treatment, owner Stripe live activation, fees/payout visibility, operational alerts/support and deployment verification are still required before collecting real funds. Manual economical shipping can be used first; provider APIs do not block completing checkout.

## Checkpoint26 — shopping abuse protections (November24,2026)

Local-only implementation adds duplicate-open-bundle protection across new request keys, five new quote requests per ten minutes (existing twenty/day retained), maximum two simultaneous reserved checkout bundles per buyer and ten new Stripe test attempts/day. Buyer advisory locks serialize quota decisions across concurrent orders. Same-key order retries and resuming an existing checkout remain possible; rejected requests do not create provider sessions. Cancellation does not reset request history. These are account-level business limits, not IP/edge request throttling or a complete fraud system.

Authenticated order participants can submit one immutable report/order/person, with five new reports/day. Server derives the other participant; clients cannot nominate targets, sanctions, refunds or roles. Exact retries return the same report. Reports survive blocking and do not alter payment, stock, delivery or order status. Reporter-only order-report reads conceal the other participant's submission. The existing admin role can read a private paginated queue in Seller setup; an independent admin can record reviewed/dismissed with revision checks. An admin involved in the report cannot resolve/dismiss it. The owner can read complaints about themselves; that limitation is disclosed to the reporter, and independent review is not yet staffed. No public allegations, auto-bans, notifications or automatic refunds.

Existing chat blocking, intro/message rate limits and participant authorization remain in place. The new order panel explains reporting/blocking and discourages sharing credentials or payment details. Submitted details are bounded to1000 characters, rendered as text and retained rather than silently replaced. Referential restrictions preserve reported orders/users for review; a future account-erasure/retention process must explicitly account for this evidence.

Validation:170backend tests,55frontend tests and production build pass (existing warnings). Tests cover concurrent duplicate creation, quotas, retry safety, two-session reservation cap, provider not called on quota refusal, report privacy/immutability/concurrency, blocked-user reporting, real signed-JWT HTTP authorization, independent review and safe text rendering. Chrome's normally signed-in sandbox buyer submitted a clearly labeled synthetic report on the checkpoint25 order. Runtime checks confirm it is hidden from the seller's participant report view, appears in the owner queue, cannot be self-dismissed and leaves the payment/return unchanged. No buyer permissions were expanded. Evidence: backend deploy/.local/checkpoint26/.

Migration202611240001_marketplace_reports applied only to the dedicated local sandbox and disposable regression database. Source is mounted in sandbox API18080; frontend3001 was restarted after being stopped overnight. Public webcheckpoint21/backendcheckpoint19, cloud database, Cognito and live payments stay unchanged. No commits/staging. Regression database stopped after verification; local app/API/database remain for review.

Next work: full shipping-address/packing workflow; then operational moderation (independent reviews, reversible account restrictions with appeal, dispute evidence, repeat-offender handling), edge/API throttling, cross-account abuse and live tax/payment readiness. Report content is untrusted allegation; no account should be sanctioned merely because reports were filed. No new billing service is introduced.

## Checkpoint25 sandbox inventory and fulfillment

Paid test bundles now enter an isolated inventory ledger, preventing another sandbox order or legacy listing edits from consuming those items. A seller records one carrier/tracking reference for the whole bundle. Only its buyer can confirm receipt or pickup. Roles, revisions, exact retries and audit events are enforced server-side. Delivery actions re-fetch Stripe's paid Checkout Session and captured PaymentIntent/charge, rejecting live, refunded, disputed or mismatched responses. Provider network calls happen outside database locks.

Full refunds before dispatch release the complete bundle. After dispatch/receipt/pickup, a refund keeps the items unavailable until the seller explicitly records the whole bundle returned. A refund request blocks further delivery actions. Test fulfillment remains private to order participants. Migration202611230004_stripe_test_fulfillment was applied only to the dedicated local sandbox and regression database.

Actual approved Stripe sandbox rehearsal: a normally authenticated Chrome buyer paid CAD60 (45items +15one shipping charge), signed checkout.session.completed returned200, the synthetic seller recorded one shipment, and the buyer confirmed receipt through the authenticated UI. A succeeded full test refund retained both inventory entries; recording return released both together. Signed refund.created/refund.updated returned200. The buyer page displayed Test refund confirmed and Test return recorded. Seller actions used the fixture's normal service without granting buyer seller/admin access; signed-JWT HTTP tests independently enforce route roles. Receipt and screenshots: backend deploy/.local/checkpoint25/.

Validation:159backend tests,50frontend tests and the production build pass with existing warnings. Coverage includes bundle allocation, missing holds, concurrency, role/revision checks, idempotency, pickup, provider verification, legacy listing guards and refund/return release.

Boundaries: no real funds, shipment, shipping label or public deployment. The ledger protects sandbox purchases; real showroom selling_status and listing-card sold badges are unchanged. Historical paid attempts are not backfilled. Tracking and receipt are manual test records, not carrier proof. Full merchant shipping-address snapshots, live stock transitions, tax treatment, external-dashboard refund/dispute reconciliation, failed-refund remediation, support policies and operational alerts remain launch work. Tax is omitted only in test mode; commission stays zero. Public webcheckpoint21-a8a2d46d/backendcheckpoint19 remain unchanged. Temporary listener and regression database stop after verification; localhost3001/API18080/database remain available.

Next milestone: prepare the complete delivery-address and seller packing workflow in the sandbox, then resolve live tax and operational readiness before any real payment activation.

## Checkpoint 24 — Stripe test cancellation and full refunds (November23,2026)

Implemented local-only participant cancellation of unpaid sessions and seller-only full refunds of paid test attempts. New additive migration stores cancellation intent and one durable full-refund request/payment reference per attempt. Amount, currency and PaymentIntent come from verified server/provider data; callers submit only an attempt UUID. Network calls occur outside database locks, retries reuse saved provider identities and terminal refund state cannot regress. Paid/review orders cannot be cancelled or requoted until their full refund succeeds. Unpaid cancellation expires the provider session before release; payment winning the race is preserved as paid/review. UI confirms actions, limits refund buttons to sellers, displays processing/confirmed/failed states and immediately refreshes a newly opened session's cancellation identity.

Actual approved sandbox tests: prior CAD60 test payment received a succeeded full refund including shipping; retry reused the same refund ID. Signed refund.created/refund.updated returned200. A second UI-created synthetic order/session was explicitly cancelled through Chrome; Stripe verifies expired/unpaid,0remaining holds,2fixture listings still available, expiry webhook200. Seller fixture initiated the provider refund through the normal service; signed-JWT HTTP tests enforce seller-only route access without granting the buyer admin privileges. No real funds, mark-sold or shipment. Full143backend tests,45frontend tests and production build pass with existing warnings.

Migration applied only to local sandbox and isolated regression database. Public webcheckpoint21/backendcheckpoint19 and cloud schema/config untouched. Receipts, screenshots and logs are in backend deploy/.local/checkpoint24/. Resume via backend deploy/STRIPE.md. Listener and regression database stopped; separate local sandbox app/API/database remain for review. Live order/inventory/fulfillment, tax setup, partial/external-dashboard refunds and failed-refund remediation remain future work. No commits/staging.

## Checkpoint 23 — Stripe sandbox purchase completed (November23,2026)

Owner created/signed into Garajoy's Stripe sandbox and approved saving its existing test key and local listener signing secret in private files on this Mac. Browser clipboard export returned empty; native Terminal automation was denied, so the owner saved the test key through a hidden local prompt. No key entered chat. Official CLI1.55.14 macOSarm64 was downloaded to project-local tools with its published archive checksum verified; no global install or public tunnel.

Standalone compose.stripe-sandbox.yaml initializes a fresh schema-only PostgreSQL volume, minimally privileged app role and synthetic owner/listings; API binds only127.0.0.1:18080 and separate frontend useslocalhost:3001. Existinglocalhost:3000, TestDog and cloud services are untouched. Fresh init exposed/corrected newline trimming for generated DB passwords. Readiness and unsigned401 checks pass. User signed into Chrome sandbox normally through existing Cognito; no JWT extraction or auth bypass.

Real buyer UI requested a two-item CAD45 bundle; operator fixture seller quoted one CAD15 shipment. Hosted Stripe test checkout completed using documented test card/synthetic contact/address data. Signed checkout.session.completed webhook returned200; browser showed test payment confirmed. Independent Stripe/database receipt confirms test-only paid state, CAD6000cents total,1500shipping,0sandbox tax,0commission,0holds and both listings still available. No real charge/shipment/mark-sold. An obsolete payment_method_types parameter was replaced by current allowed_payment_method_types. Its known rejected synthetic attempt was preserved rather than rewriting stored parameters; renewal uses a new idempotency key. Also fixed summary display for new quote revisions; full128backend tests pass. Earlier39frontend tests/build remain applicable to unchanged frontend code.

Production remains webcheckpoint21-a8a2d46d and backendcheckpoint19; no cloud schema/config changes. Receipts/logs/screenshots in backend deploy/.local/checkpoint23/. Private credentials stay under deploy/.local/stripe-sandbox, never tracked. Listener stopped after verification; local app/API/database remain for review. Resume from backend deploy/STRIPE.md; live tax, funded order/inventory transitions, refunds, support and fulfillment remain before live activation. Commission stays zero.

## Checkpoint 22 — Stripe sandbox implementation (November 23, 2026)

Source-only integration: hosted Stripe test Checkout, one session per seller bundle, one shipping quote, no commission. Server validates saved prices/revision and owns amounts; authenticated buyer can open checkout, verified raw-body webhook and participant reconciliation establish test payment state. Durable provider idempotency prevents duplicate sessions after timeouts. Duplicate/out-of-order events, wrong totals/currency, changed shipping destinations and late payment are handled without authorizing fulfillment. Stripe requires a minimum30-minute session; this isolated path uses45-minute sessions/50-minute holds rather than the older internal15-minute primitive. Test success releases its hold but never marks a listing sold. Live payment support remains absent.

Startup opt-in requires environment stripe_sandbox, a dedicated garajoy_stripe_test-prefixed database, an sk_test_ key, signing secret and configured owner UUID. Production API/site remain checkpoint19/checkpoint21 unchanged; no cloud migration, account, webhook, credential or charge was created. The new sandbox-attempt migration was applied only to a disposable synthetic database. Account connection and a real provider-hosted test payment are pending. Tax disabled in sandbox is not a live tax decision. Resume from backend deploy/STRIPE.md.

Validation:127 backend tests (full suite),39 focused frontend tests, production build with existing warnings, Chrome interface check with synthetic order data and deliberately unconnected fixture API. Real Stripe API calls were mocked; real SDK signature verification and client construction were tested. Logs, source hashes and interface screenshot: backend deploy/.local/checkpoint22/. No commits/staging.

## Checkpoint 21 — No commission for the owner-only launch (November 23, 2026)

Owner deferred commission while they are the only seller. Removed the seller 1% commission preview, its unused calculation helper and CSS; updated the existing order test to check no commission deduction is shown. No actual commission had been enabled. The earlier 1% proposal is historical, not an active launch policy. Payment provider costs and tax remain separate and undecided; online payments remain disabled. Owner described a personal collection clear-out and no GST/HST registration; do not turn the prior illustrative 13% into an automatic checkout tax rule.

Published web `checkpoint21-a8a2d46d`, 26 files, archive SHA256 `a8a2d46d15b0b83292437ec41d0b4b91355c55778e90be15677cb25a30794389`. Previous `checkpoint20-949f8dca` retained. All 34 focused frontend tests and production build pass (existing warnings). Backend remains checkpoint19 with no production code/schema/config changes. Evidence in backend `deploy/.local/checkpoint21/`.

## Checkpoint 20 — Selected seller bundles and fee policy (November 23, 2026)

Published `checkpoint20-949f8dca`: cart item/seller selection and a single checkout review containing separate seller/currency blocks. All selected items from one seller/currency share one quote request, one order and one shipping amount. A collapsed address form keeps each bundle readable. Different sellers/currencies stay separate. Seller order views show a presentation-only 1% commission estimate on item subtotal, excluding shipping/tax, and state that processing fees are deducted from seller payout. No processor has been chosen; payments and final payout/tax calculations remain disabled. Backend runtime remains checkpoint19; no migration or backend production-code deployment was needed.

Validation: 35 focused frontend tests, production build with existing warnings, and one new PostgreSQL bundle integration test passed. Real components were rehearsed with two same-seller items and another seller at desktop/mobile sizes in an isolated local fixture. Public Chrome verified the user's three existing cart items render as three seller/currency review blocks; cart contents were preserved and no quote/order/message/payment was submitted. Public main JS/CSS and cart/checkout HTML match local build hashes; API readiness passes. Release archive SHA256 `949f8dca72de460d170812e2bdb67652d7675c4b2347e31b446603e59e6a9ac9`, 26 files; previous `releases/checkpoint19-94270811` retained. Receipts/logs/screenshots are in backend `deploy/.local/checkpoint20/`.

Payment research and confirmed fee policy are recorded in [marketplace-shopping-flow.md](marketplace-shopping-flow.md). Building a custom card UI does not remove bank/network fees; manual Interac for the initial owner store remains an unselected option. No new paid service or money movement.

## Checkpoint 19 — Durable quote orders and seller setup (November 23, 2026)

Published `/purchases`, `/purchases/:orderId`, `/seller-setup`, and Canada/CAD delivery-quote requests from checkout. Existing owner/admin can explicitly enable their own store with an origin province/postal code; it remains disabled and blank pending owner entry. Historical USD listings are unchanged. Four new PostgreSQL tables store seller profiles, immutable order/item snapshots, quotes and internal reservations. Quotes do not hold stock or charge money. The reservation engine is transaction/concurrency-tested but has no public route until a real payment integration exists. See [marketplace-shopping-flow.md](marketplace-shopping-flow.md) for boundaries and remaining payment/tax/fulfillment work.

Validation:55 backend tests on a disposable migrated PostgreSQL database;29 frontend tests; Prisma validation, TypeScript and production build pass. All39 existing application tables have unchanged before/after migration fingerprints. Existing app/backup grants cover all four new tables. A fresh age-encrypted pre-migration backup is copied to this Mac, checksum/authentication/archive-catalog verified; recovery identity stayed local. Public API readiness and protected401 checks pass; live Chrome authenticated owner order list/setup render successfully without saving a seller profile or creating a test order.

Backend images: `scale-garage-api:checkpoint19`, `scale-garage-migrations:checkpoint19`; previous API image `scale-garage-api:checkpoint10` retained. Web `checkpoint19-94270811` has26 verified files, archive SHA256 `942708110be6106eaaf83ec391244ebb8037ba2105c698b8b17d9e87dfc748a8`; previous `releases/checkpoint18-b5551baf` retained. Backend deployment receipts, source backups, data fingerprints, encrypted backup and screenshots are in backend `deploy/.local/checkpoint19/`. Additive tables are retained during image rollback; never restore/drop a populated database just to roll back this code. No new paid service, IAM identity, bucket, credential, domain or port was introduced. US region switching/cross-border shipping remain deferred.


## Checkpoint 18 — Shopping cart and checkout review (November 23, 2026)

Published the first marketplace shopping pass: seller/currency-grouped browser cart, Buy now, Add to cart, seller chat, exact seller filtering, current API pricing/availability, and a signed-in checkout review. Sold/missing/own listings and failed reads cannot proceed. Bundle shipping requests prepare message drafts without sending them. Focused shopping/auth suites: 15 tests pass. Production build passes with existing warnings; Chrome checks cover listing/cart/reload/review/chat context and mobile layout without horizontal overflow. No backend changes or database migrations.

Owner confirmed Canada/CAD launch and no payment provider account yet. New web listings default to CAD; existing USD amounts/currencies are preserved. Review identifies non-CAD listings explicitly. Payment stays disabled: no orders, charges, reservations, shipping rates or tax calculation exist yet. Cart IDs are saved only in this browser, not synchronized to the account. Future US domestic/USD market may use IP as a suggestion with a manual region switch; no geolocation or cross-border shipping is enabled now. Full implementation requirements and transaction invariants: [marketplace-shopping-flow.md](marketplace-shopping-flow.md).

Static release `checkpoint18-b5551baf` contains 26 hash-verified files; archive SHA256 `b5551baf5ee8609b4a9b943f2ebeeb2b5d8310dc8d5f8059bf0a77ca3a143f31`. Previous `releases/checkpoint17-8a841bcc` is retained. Public main JS/CSS hashes, cart/checkout SPA deep links and API readiness verified. Public Chrome confirmed Add to cart, seller checkout, Canada delivery label, explicit legacy USD warning and disabled payment. Test cart entries were removed from both localhost and the public site; no messages or orders were sent. Screenshots `listing-live.jpg` and `checkout-live.jpg` plus receipts are in backend `deploy/.local/checkpoint18/`. Only the website symlink changed; existing cloud services, permissions, buckets, Cognito, databases and originals remain as before.


Last reviewed: November 22, 2026

## Restoration checkpoint 17 — original color logo adapted for the dark navbar

Owner rejected the full-white line-art explorations and clarified: only the wordmark and outer silhouette border should be white; retain the original colored raccoon and inner outlines. The generated white/alpha explorations were not deployed. Final implementation uses an SVG wrapper embedding the untouched original color PNG: mascot clip with white morphological outer border and wordmark clip recolored white. Source/master/download file is malo/branding/garajoy/v1/garajoy-dark.svg; this wraps raster artwork rather than claiming fully traced vector artwork. Header cream badge is removed; transparent background sits directly on existing charcoal. Original color, monochrome, face and mobile assets are preserved.

Production build succeeds with existing lint warnings, and local Chrome confirms the desired appearance. Updated ZIP includes the additional dark SVG alongside the three original PNGs. Download https://garajoy.com/brand/garajoy-dark.svg. New static release checkpoint17-8a841bcc has26 hash-verified files, archive SHA2568a841bcc9d69e93e9c28a66b9dfafff1b64b2cd0d280f6f925939e0e81bc3a90; atomic switch retains releases/checkpoint16-8ff81cf6. No backend/container/config/auth/database or storage changes.

## Restoration checkpoint 16 — selected raccoon branding applied and downloads published

November23,2026 Vancouver. Owner selected raccoon concept01 (sitting raccoon hugging a golden parcel with curled striped tail), explicitly requested app use, separate top-color/bottom-monochrome downloads, and a face-only LinkedIn logo. Three standalone master PNGs were created with the built-in image generation tool and preserved in malo/branding/garajoy/v1; README.md there records the complete prompts and asset dimensions. Color/monochrome have alpha transparency; face is an opaque cream square with circular-crop margin. No LinkedIn posting/account change occurred.

Website header now uses the selected color mascot/wordmark on a cream badge with accessible Garajoy-home labeling. Browser favicon, Apple-touch and manifest icons use the face. Separate public downloads are https://garajoy.com/brand/garajoy-color.png, garajoy-monochrome.png, garajoy-linkedin-face.png, and combined garajoy-logo-kit.zip. All downloads and index/favicon passed exact SHA256 comparison against the saved build. Chrome confirms the live logo loads correctly at68x68 and showroom content remains present. Proof LaicaiApi/deploy/.local/checkpoint16/garajoy-branded-website.jpg and download-verification.json.

Mobile source now uses the monochrome raccoon for the existing tinted launch/login animation, Garajoy display name and launch/auth labels, and a1024px opaque face app icon. Existing Expo slug, EAS project and native bundle ID are unchanged. Mobile changes are source-only, require a future native build, and were not submitted to stores. Web/mobile application type checks pass (web uses checkpoint10's existing scratch/test exclusions); production build succeeds with existing lint warnings. No new tests were needed for raster/CSS branding.

Active website static release checkpoint16-8ff81cf6 has25 hash-verified files, archive SHA2568ff81cf6432753d9716d438c14a2441c531beb069d4591a6d5330138bf039bf1. Atomic current symlink switch retains prior releases/checkpoint15-555ebd3d; server deploy/.local/checkpoint16/previous-release.txt records rollback. No API/container restart, auth/config/database/storage-permission change or extra paid resource occurred. All prior task recovery assets remain. Next pending product work remains owner-only seller rollout/payment/shipping, two-party messaging verification and automatic off-server backups.

## Restoration checkpoint 15 — catalog/upload unauthorized report resolved

Owner reported unauthorized responses on /cars and Create Post image uploads. Browser inspection of the failing public garajoy.com tab showed the signed-out Profile menu (Log in/Create an account); this was separate from the previously signed-in localhost origin. Owner signed in on the exact public tab and confirmed cars load. Agent verified the existing account, real car data, saved likes, and successful signed OSS upload/preview. No server auth bypass or permission expansion was needed.

Deployed frontend improvements: RequireAuth guards /cars, /cars/edit, /showroom/create and /showroom/:postId/edit before mounting screens that call protected APIs. Signed-out visitors go to login and return to the requested local path/query afterward. Login return paths reject external protocol-relative URLs. Showroom upload now checks the PUT response before adding an image, so rejected uploads cannot look successful. No backend/API credential or CORS/ACL change occurred.

Three routing regression tests pass (signed-out cars/query, signed-out create-post, signed-in access), production build passes with existing lint warnings, and app type check passes with checkpoint10's pre-existing exclusions. The test runner uses a portable workspace React Router mapping and TextEncoder/TextDecoder jsdom setup. Public index/main JavaScript hashes match the built release; unsigned /cars remains401. A full public /cars page reload restores the signed-in session and loads car data. A synthetic 1px draft image uploaded and displayed successfully before and after the frontend update. No post was published, and both synthetic objects were removed after testing (including server-side404 absence checks).

Active static release /home/admin/scale-garage/deploy/.local/web/releases/checkpoint15-555ebd3d,17 verified files, archive SHA256555ebd3d5d41cb243abf0237869ef9d806281e9c8c556bf9c133ca39ecfe3660. Atomic current symlink switch preserved previous releases/checkpoint14-a6c942e0; rollback pointer is deploy/.local/checkpoint15/previous-release.txt on the server. No container restart was needed. Proof local LaicaiApi/deploy/.local/checkpoint15/: public-release-verification.json, cars-after-fix.jpg, upload-after-fix.jpg and release.json. Fixture selection used the native picker after extension upload automation lacked file access; no extension permissions were changed and passwords/tokens were not extracted.

Public-origin account sign-in, session restoration, catalog reads and actual image upload/preview now pass. Two-party messaging, seller restrictions, checkout/payment/shipping, visual rebranding and automatic off-server backups remain pending. Chrome remains signed in on the empty Create Post form; continue there without publishing a test post.

## Restoration checkpoint 14 — Garajoy website published with trusted HTTPS

**Publication completed after explicit owner approval.** garajoy.com and www.garajoy.com A records point to8.217.76.97 with TTL600. Existing Caddy now serves the17-file verified production release at https://garajoy.com; www redirects to root. Trusted public HTTPS, HTTP redirect, SPA deep links, missing-static404 and exact website API CORS all passed. Chrome title is Garajoy;8 real showroom posts and14 signed API image elements load (zero failed API images). The public website is a preview of existing functionality, with payment/shipping and owner-only seller rollout still pending.

Active config now has STACK_WEB_ENABLED=true, WEB_DOMAIN=garajoy.com, WEB_WWW_DOMAIN=www.garajoy.com. API CORS adds only https://garajoy.com to the existing localhost/API origins. The catalog, profiles and showroom OSS rules add only that root website origin, retaining localhost3000/9443, GET/PUT/HEAD, content-type, ETag, cache600 and Vary:Origin. No ACL, bucket policy, credential scope or public access-block setting changed. Before/after screenshots are under LaicaiApi/deploy/.local/checkpoint14/. No extra paid service was ordered. All three OSS preflight checks confirmed the exact website origin is allowed and an unrelated origin is denied; proof oss-origin-verification.json. All six runtime services remain healthy/running.

Rollback config: /home/admin/scale-garage/deploy/.local/checkpoint14/compose.api-only.env. Static release: deploy/.local/web/releases/checkpoint14-a6c942e0; current is a relative symlink to it. Caddyfile.web/compose.web.yaml and the updated stack.py are installed remotely. Database/backup volumes and source assets remain intact. See LaicaiApi/deploy/WEB.md for deployment/rollback. Active stack still uses the same API images and six runtime services.

Next verify owner sign-in at the public website (the localhost session does not transfer between browser origins), then authenticated uploads and messaging. Full visual rebrand and marketplace seller/payment/shipping rollout remain separate; automatic encrypted off-server backup delivery is still pending. The preparation notes below are historical, superseded by this completion receipt.


The Garajoy production web build succeeds (existing ESLint/dependency-age warnings remain). Page title/manifest use Garajoy. Root and /home now redirect to the real showroom rather than the old mock listings. Unrelated unimported interview scratch files are preserved and excluded from the app tsconfig. No password/session secret is in the release; source maps are disabled. All existing uncommitted work remains preserved.

Static archive LaicaiApi/deploy/.local/checkpoint14/garajoy-web.tar.gz: 17 files, 792928bytes, SHA256 a6c942e07670b34f171f5f763df781e9a13b66918efeb7f1a4307d4bfc5b7b84. API base https://api.garajoy.com and retained Cognito client identifiers are compiled in. Uploaded and every file SHA matched at /home/admin/scale-garage/deploy/.local/web/releases/checkpoint14-a6c942e0. No public website is activated yet.

Prepared backend source: deploy/Caddyfile.web imports the existing API config, serves the website with SPA fallback and immutable hashed assets, and redirects www to root. deploy/compose.web.yaml mounts only static build content read-only. deploy/stack.py optionally includes that override only with STACK_WEB_ENABLED=true in production; package-release.py includes the new configs. Staged copies only are remote under deploy/.local/checkpoint14; the active wrapper and API-only config remain unchanged. Inactive candidate compose.web.env adds WEB_DOMAIN=garajoy.com, WEB_WWW_DOMAIN=www.garajoy.com, and API CORS https://garajoy.com alongside existing localhost3000/API origins. API-only rollback config and source copies are preserved under checkpoint14.

Validation: merged Compose config and combined production Caddyfile pass. A disposable Caddy container served the uploaded release on VM loopback127.0.0.1:18080 only, then was removed. All checks passed: Garajoy title, HTML revalidation, SPA deep links, missing-static404, hashed-JS immutable caching, no source maps, www301 redirect preserving path. Proof static-verification.json is both local and remote. No database/credential/bucket/firewall change occurred.

Pending owner action-time approval: save A records @ and www to8.217.76.97 (TTL600); publish existing website with free HTTPS using current Caddy/server; add https://garajoy.com to API CORS and the three writable OSS buckets' existing GET/PUT/HEAD browser CORS rules, retaining existing origins/private ACLs. No extra paid service, bucket permission or runtime identity access is requested. Root A record form is prepared but unsaved in Chrome; screenshot root-dns-prepared.jpg. Website publication is a preview of existing functionality; payments/shipping, owner-only seller rollout and full Garajoy visual rebrand remain future work. Automatic off-server backups remain pending.

After approval: save root+www DNS records; preserve original three OSS CORS rules then append the exact root origin through console; install the prepared wrapper/override/Caddyfile.web; set deploy/.local/web/current -> releases/checkpoint14-a6c942e0; activate compose.web.env as cloud/compose.env; recreate only api/worker/scheduler/proxy with --no-deps, keeping all data/keys. Verify trusted apex/www HTTPS, deep links, signed images, positive/negative CORS, API health and public Chrome website. New origin needs its own owner sign-in; localhost Cognito browser session does not automatically transfer. Rollback restores checkpoint14 API-only config (STACK_WEB_ENABLED absent) and recreates the same services without deleting volumes.

## Restoration checkpoint 13 — existing account sign-in and reads verified in Chrome

Owner completed sign-in manually and reported the app looks fine. Owner chose to keep Cognito. The web client still authenticates against the retained Cognito pool; the Alibaba API verifies its tokens and links them through users.cognito_sub to PostgreSQL profiles/roles. No auth-provider migration is underway.

Agent verified the signed-in Chrome app at http://localhost:3000: Joel profile menu appears; My Profile loads the existing account, profile image and editing form; real car catalog displays existing liked state; My Collections finishes loading **31 entries** with existing car records. No profile update, collection change, message, upload, role change or credential operation was performed by the agent. Passwords/tokens were not extracted. Proof: LaicaiApi/deploy/.local/checkpoint13/chrome-collections.jpg. Chrome tab is left on My Collections.

This verifies existing-account authentication and profile/collection reads through the public Alibaba API. Authenticated writes, browser uploads and actual two-party messaging remain unverified. The root garajoy.com website is not hosted yet. Next prepare the web build and hosting on garajoy.com/www, with exact CORS/OSS origins and public website publication reviewed concretely; preserve owner-only seller/product rollout as separate work. Automatic encrypted off-server backup delivery is also pending. Keep Cognito and all recovery assets intact.

## Restoration checkpoint 12 — Garajoy public HTTPS verified

Activated with explicit owner approval. DNS console confirms enabled `api.garajoy.com` A record to `8.217.76.97`, TTL600; public DNS resolves correctly. Caddy serves publicly trusted Let's Encrypt HTTPS and redirects HTTP. No paid service was ordered. Existing firewall80/443 rules were already enabled and were not changed. Only Caddy publishes80/443; API/PostgreSQL remain internal. The six services are healthy, using the existing images and persistent volumes. Source database imports, credentials, assets, Test Dog and AWS originals were untouched.

Active server configuration `/home/admin/scale-garage/deploy/.local/cloud/compose.env` now uses production mode, API/image base `https://api.garajoy.com`, WSS `wss://api.garajoy.com/users/messages/ws`, and explicit CORS origins `http://localhost:3000`, `https://api.garajoy.com`. Web/mobile default API origins are updated; environment overrides remain supported. The prior private config is preserved0600 at `deploy/.local/checkpoint12/compose.private.env`. The old VM8443 listener is no longer published; a still-running Mac9443 tunnel is unnecessary and does not reach the public-mode proxy. Rollback instructions are in LaicaiApi/deploy/CLOUD.md.

Validation: Compose and actual public Caddyfile passed validation. Normal public TLS checks passed readiness200, HTTP redirect, protected401, allowed/disallowed CORS, real showroom, a signed image download, tampered capability rejection and an unauthenticated WSS upgrade403. Certificate issuer Let's Encrypt YE2, SANapi.garajoy.com, current expiry February21,2027 UTC (Caddy manages renewal). Chrome shows readiness with no certificate warning; real showroom data and all14 displayed API image elements loaded successfully. The initial home screen uses existing placeholder listings; it is not evidence of backend catalog data. Web application type check passed using checkpoint10's exclusions for unrelated scratch/test setup; mobile type check passed.

Proof: LaicaiApi/deploy/.local/checkpoint12/public-verification.json, wss-verification.json, garajoy-dns-active.jpg, garajoy-chrome-ready.jpg, garajoy-chrome-showroom.jpg. CORS verification corrected a case-sensitive header comparison in the test script; actual allow/deny behavior passes. WSS was checked with a direct TLS Upgrade request; authenticated messaging is still pending.

**Next:** real Cognito sign-in in Chrome's localhost app, then authenticated profile/collection/messaging/upload checks. The app is open on its working showroom. Root garajoy.com/www website hosting, product-facing Garajoy rebranding, owner-only seller rollout, payment/shipping and automatic off-server backups remain pending. Public API availability is not a completed marketplace launch. Preserve all recovery assets and save the next checkpoint before any cutover beyond this scope.

## Restoration checkpoint 11 — Garajoy domain registered; fresh off-server backup verified

November22,2026 (Vancouver). The owner selected **Chrome** for real app testing. The ready page inside Codex's in-app browser did not establish Chrome trust. The agent expanded Advanced; the owner reported manually clicking Proceed, but both the existing and a fresh Chrome tab continued to reject `https://localhost:9443/readyz` with `ERR_CERT_AUTHORITY_INVALID`. Certificate-verified CLI requests through the Mac tunnel return ready. Do not repeat the warning-click loop, bypass the warning automatically, disable TLS verification or change OS/browser certificate trust. The app's real sign-in has not been verified.

The owner now wants to register **a dedicated domain for this marketplace**. **Garajoy is the owner-selected marketplace brand**, chosen for its resemblance to “garage” and its cheerful, easy-to-remember sound. Use Garajoy for new product-facing branding and launch planning. `garajoy.com` is the preferred domain candidate; registrar availability and exact purchase/renewal prices remain to be checked. Existing technical resource identifiers remain as deployed until a deliberate migration is needed. Use the main domain for the website and api.<domain> for the API; do not repurpose Test Dog's domain. Alibaba's November1,2026 standard .com notice lists USD12.69 registration and USD13.29 renewal, before candidate-specific premium prices/taxes; verify actual availability and checkout. Reference: https://www.alibabacloud.com/notice/detail?_p_lc=1&id=2231 . No exact domain or purchase is approved yet; the earlier USD2 migration budget is not authorization for a domain purchase. Prepare a concrete domain/price/registrant/terms review before the owner approves purchase. DNS/public API ports80/443 and new browser/CORS origins must also be concretely reviewed before publishing. The private API remains on VM loopback8443, reached through the existing Mac9443 SSH tunnel. Chrome app tab727903685 is http://localhost:3000/login; tabIDs/handles may reset. The running web server is confirmed to be malo/apps/web with correct compiled Alibaba API and retained Cognito identifiers. No credentials were entered, no public launch is claimed.

Owner's clarified product direction: a garage-sale-style marketplace for new and preowned goods, initially with the owner as the only authorized seller selling diecast to establish reputation, later opening seller posting to more users. A future separate diecast fan/catalog app should link its stable car records to matching marketplace listings; additional catalog categories can follow. Cart purchases should support combined shipping. Garajoy supersedes Scale Garage and Pocket Garage as the selected brand; domain purchase approval is still pending. A similarly named RC-accessory business, Scale Garage System (https://scale-garage.com/about-us/), was observed; exact scalegarage.com availability remains unverified. These are recorded product requirements and naming research, not implemented payments/shipping or an approved schema change.

Naming follow-up: owner likes Pocket Garage and the pocket-sized garage-sale concept. Live checks found an existing car-parts Shopping app named Pocket Garage on Apple's App Store (https://apps.apple.com/us/app/pocket-garage/id6502589723), and authoritative Verisign RDAP confirms pocketgarage.com is already registered (https://rdap.verisign.com/com/v1/domain/pocketgarage.com). No current resale price was verified. garageful.com is also registered. Two broader naming directions, pocketyardmarket.com and pocketstallmarket.com, returned RDAP404/no registry record; these are not yet registrar-confirmed availability or price, and the owner has not selected either. Do not treat tentative naming discussion as domain purchase approval.

Independent recovery work completed: a new cloud encrypted backup was generated, copied off-server onto the Mac, matched by size/SHA256, fully authenticated with the existing age recovery identity, and successfully parsed with PostgreSQL's archive-list tool. Plaintext existed only in disposable local container tmpfs, with networking disabled; the recovery identity never left the Mac. Archive: `LaicaiApi/deploy/.local/checkpoint11/carsdb-20261123T005017Z-839756ca.dump.age`,3897892bytes, SHA256 `d2c05180119cd772bd4e3831b8eaff9292064207a57e2327310a76e387018b85`. Metadata/authentication proof and current pending work are in `checkpoint11-progress.json`. This is a verified manual off-server copy; **automatic delivery remains unconfigured** and the server receipt still has `offsite_at:null`. Original backups and database volumes are preserved. Public domain/TLS and physical device access remain pending under the owner's localhost preference.

Domain quote follow-up (November 22, 2026 local): garajoy.com is registrar-confirmed available at Namecheap. Alibaba international domain registration renders only navigation/footer; Chrome reports a JavaScript SyntaxError, so no Alibaba order could be prepared. A reversible Namecheap cart now contains garajoy.com for one year, USD12.08 plus USD0.20 ICANN fee = USD12.28 subtotal before any applicable tax. Auto-renew is off, free domain privacy is on, and paid DNS/hosting add-ons are off. Advertised NEWCOM648 new-customer pricing requires login and remains unverified for this owner. Published .com renewal is USD19.98 plus USD0.20 ICANN fee at current rates. Owner sign-in/registrar preference is pending before the final purchase review; no purchase, account creation, registrant submission, or terms acceptance occurred. Quote screenshot: LaicaiApi/deploy/.local/checkpoint11/garajoy-domain-quote.jpg. Hosting stays on Alibaba regardless of registrar.

Alibaba retry succeeded (November 22, 2026 local): registration search confirms garajoy.com available at USD12.69 for one year, listed renewal USD13.29/year. The signed-in Alibaba order confirmation shows only garajoy.com, one year, total/payable USD12.69, and the existing verified registrant profile zhuodiao selected. No auto-renew control is shown on this page; do not claim it is disabled. Pay accepts the displayed Alibaba Cloud International Website Product Terms of Service and applicable SLA/additional agreements. The order awaits owner approval for payment, terms acceptance and use of the selected profile for registration. No payment or registration submitted. Namecheap is only an unused fallback cart; do not buy there as well. Screenshot: LaicaiApi/deploy/.local/checkpoint11/garajoy-alibaba-order.jpg. Resume from the Alibaba order tab, recheck total/profile, obtain action-time approval and verify registration result before DNS/public TLS work.

Garajoy registration completed with explicit owner approval: Alibaba order `519354670740869` is **Paid**, USD12.69 total including USD0.00 tax, resource `ST49XN4Q6G25QTD`. Domain console confirms **garajoy.com / Normal**, registered 2026-11-23 05:13:54 UTC, expires 2027-11-23 05:13:54 UTC (November 22, 2027 at 21:13:54 Vancouver time). Auto-renew switch verified `aria-checked=false`; no renewal setting changed. The existing verified registrant profile was used as approved. Proof: `LaicaiApi/deploy/.local/checkpoint11/garajoy-alibaba-paid.jpg` and `garajoy-alibaba-registered.jpg`. Earlier pending-order notes above are historical; do not purchase again. Namecheap fallback was not purchased.

Resume with the registered Garajoy domain: prepare DNS and trusted HTTPS for api.garajoy.com on the existing Alibaba server, with exact public ports/origins reviewed before expanding access. Website hostname can use garajoy.com/www.garajoy.com when ready. After trusted HTTPS is configured, return to Chrome, verify showroom/images, and have the owner sign in directly in the app. Public DNS/API exposure and automatic off-server backup delivery remain pending; preserve AWS originals, recovery assets and Test Dog.

## Restoration checkpoint 10 — private OSS delivery and runtime access verified

Completed November 22, 2026 (Vancouver). The API returns HMAC image capabilities for owned image URLs, and resolves them to five-minute OSS GET links after validation. Buckets remain private; crawler HTML/external hosts are excluded. Capabilities expire after about one day, are redacted from logs, and normalize back to the exact canonical URL on JSON edits. **No database URL rewrite was required.** Web/mobile image helpers preserve returned signatures instead of routing everything to the deleted CloudFront distribution. Web API defaults and mobile's configurable `EXPO_PUBLIC_API_BASE_URL` fallback now use private `https://localhost:9443`. Images use original size; resizing/CDN is future work.

The owner explicitly approved a separate `scale-garage-runtime` RAM identity, console login disabled, with custom `ScaleGarageRuntime-cf50f8e7` v1. It lists/reads the four app buckets; upload/delete is restricted to the reviewed catalog, profile/review and showroom image prefixes. Legacy catalog stays read-only. No bucket administration or Test Dog access. Runtime credentials were exported privately, verified and installed as app secrets through pinned SSH. Migration credentials remain separate. Three writable buckets now have localhost-only CORS: `http://localhost:3000`, `https://localhost:9443`; GET/PUT/HEAD; Content-Type; exposed ETag; max-age600 and Vary:Origin. Block Public Access/ACL/encryption are unchanged.

Verification: **60 backend tests passed, 29 database-dependent tests skipped**; mobile type checking passed; web application type checking passed with the pre-existing interview scratch files/test setup excluded. Both image helpers passed exact signed-URL preservation/invalid-scheme checks. Live checks passed four source-checksum-matched SDK reads, five signed uploads/readbacks, showroom copy, cleanup of six unique disposable objects, and legacy deletion denial403. Trusted HTTPS checked readiness, protected401, public showroom response with32 signed links and a real returned-image download, checksum-matched delivery from each bucket, unsigned-read403 and tampered-capability403. API/OSS CORS allow/deny checks and capability/redirect log redaction passed. All37 non-job table fingerprints matched checkpoint8 (8,649cars,5brands,8posts,3users); housekeeping jobs advance normally.

Cloud image is `scale-garage-api:checkpoint10`, built natively on x86. Private source release v4 SHA256: `6811c586a2dea9c5ea380d93f0b92816ad621a9497db2bd066ec76834e277ed0` (81 allowlisted files; no credentials/recovery keys). Remote `/home/admin/scale-garage` retains its database and other named volumes. Prior checkpoint7 image/config/proxy copies are retained for rollback. Detailed operations and limitations: `LaicaiApi/deploy/ASSET-DELIVERY.md`; private receipts, screenshots and scripts: `LaicaiApi/deploy/.local/checkpoint10/`. Do not recreate IAM identities, repeat the4.33GB transfer, rewrite database URLs or regenerate secrets on resume. A localhost-only Mac SSH tunnel on9443 was opened for verification; check for an existing listener before opening another. The web/Expo development servers were not restarted by this step.

Next: real Cognito sign-in and authenticated web/mobile flows; a real trusted API hostname/public TLS when the owner chooses a domain; automatic encrypted off-server backups. Physical devices cannot use the Mac's localhost; no browser/OS CA trust was changed and no public launch is claimed. Preserve all AWS originals, backups, keys, source database volumes and Test Dog.

## AWS cost and shutdown check — November 22, 2026

Account128695244815: live read-only audit of all17 enabled regions found zero EC2 instances, NAT gateways, allocated publicIPv4s, EBS volumes, RDS databases, Lambda functions, REST/HTTP/WebSocket API Gateway APIs. Global CloudFront distributions:0. Main `LaicaiApiStack`: `DELETE_COMPLETE`. The expensive running infrastructure is gone. Cognito identity is deliberately retained; S3 originals, nine RDS snapshots, one EBS snapshot, DynamoDB recovery backups and one Secrets Manager secret (`malo/openai/car-cleanup`) remain protected. No AWS resource was deleted in this check.

Billing console showed **USD43.85 November-to-date including USD4.70 tax** (USD39.15 services); this includes the old NAT/compute charges before shutdown. It is not the ongoing monthly cost. Cost Explorer's stable November20 and21 daily estimated unblended cost was **USD0.079727373/day**, approximately **USD2.39 per30days before tax** at retained usage. Breakdown per30days: RDS snapshots~USD1.72, Secrets Manager~USD0.40, EBS snapshot~USD0.14, S3~USD0.14. November19 was still a shutdown-transition day (~USD1.50); November22 data was partial/lagging and includes migration requests. Billing can lag; migration, future requests/egress and taxes are excluded from the steady-state estimate. Evidence: `LaicaiApi/deploy/.local/checkpoint10/aws-cost-audit.json`. Alibaba's separate pilot server remains the approved USD8 one-month purchase, auto-renewal off; OSS is metered separately.

## Restoration checkpoint 9 — all assets copied to private OSS and fully verified

The owner approved four private Hong Kong Standard/LRS buckets, a destination-only migration identity and up to USD 2 additional first-month migration/storage charges across Alibaba/AWS (not a provider-enforced cap). The owner completed the bundled USD 0 OSS activation after automatic review rejected agent submission; do not submit another order. All four actual buckets ending `hk-cf50f8e7` are created and visibly verified: catalog, legacy-catalog, profiles, showroom; **Standard, LRS, private, Block Public Access, SSE-OSS AES256**, optional extra services off. Alibaba account `5509094011988372`. Dedicated RAM user `scale-garage-migration` has console login disabled and only custom policy `ScaleGarageAssetMigration-cf50f8e7` (list/get/put in those four buckets; no delete/admin). Its key was securely imported from the owner-exported CSV (private 0600 JSON/CSVs under `LaicaiApi/deploy/.local/checkpoint9/`). Public Mac and internal HTTPS VM bucket listing passed; no key values or AWS credentials were exported into logs/images.

AWS CloudShell (renewed login, account 128695244815) audited and staged **13,782 objects / 4,329,293,990 bytes**, all source/read-back SHA-256 checks passed. The full inventory is local at `deploy/.local/checkpoint9/source-inventory.jsonl`. No nonempty delivery metadata beyond Content-Type needs preserving. Read-only DB coverage found 169 already-missing temporary image-review URLs in `hot_wheels_fandom_staging.raw_row`; record them separately and leave them unchanged. All 6,572 crawler HTML keys exist. Sources and databases are unchanged.

Five verified tar parts total 4,362,557,440 bytes; receipts are in `deploy/.local/checkpoint9/staged-downloads/parts.json`. CloudShell persistent SQLite is `/home/cloudshell-user/scale-garage-migration-checkpoint9/stage.sqlite`; staged files/parts are in ephemeral `/tmp/scale-garage-checkpoint9/`. Tools are in the home folder's `tools/`; final bundle v3 SHA `880bc79597e9c1da65764d8a5482ca17fafbec09c5667b92e1ad27ee016048a0`. The staging/transfer guards passed 13 tests. Native uploads worked without widening browser-extension permissions.

**Completed November 22:** all five archives are SHA-256 verified locally, fully uploaded and safely extracted in `/home/admin/scale-garage-migration-checkpoint9`, separate from the app. Batches 01–04 exited 0. The separate `scale-garage-assets-final-verify` job also exited 0 with `OSS_COPY_AND_COVERAGE_COMPLETE {"copied": 0, "verified": 13782}`. **Every original object SHA-256, byte length and Content-Type matches OSS; exact key coverage passed for all four buckets.** Certificate-verified HTTPS readiness returned `ready` after completion. The bounded verifier used about 106 MiB; the server retained 24 GiB free during verification. No source object, database URL, frontend route or public-access setting was changed.

Destination totals: catalog 13,374 objects / 4,196,826,379 bytes; legacy catalog 387 / 119,888,498; profiles 8 / 2,452,138; showroom 13 / 10,126,975. Combined **13,782 / 4,329,293,990 bytes**. Private proof files under `LaicaiApi/deploy/.local/checkpoint9/`: `oss-final-verification.json`, `final-server-verification.log`, and `oss-verified.sqlite`. The local SQLite integrity check and server/local SHA-256 match passed: `8ee00ec7e9cb0d46a58746ceeff77414cbc03a39652619b3e4329563a286a7a4`. Original hashes and per-object destination verification timestamps are retained. Server proof is `oss.sqlite`; detached `finish-oss-copy.sh` / `finish-oss-copy.log` completed successfully. Do not rerun copy jobs or create duplicate buckets.

CloudShell discarded its temporary files on restart; final 4,990 objects were regenerated and checked against persistent original hashes. The revised tar receipts are saved in local `staged-downloads/parts.json`. All five archives are now retained on Mac and VM, so no more CloudShell staging is needed. Preserve these until integration is complete; source AWS S3 and all recovery assets remain retained.

**Next step:** integrate private OSS image delivery and runtime storage, then rehearse a controlled, reversible database URL and frontend/mobile API cutover. The current adapter presigns PUT but returns unsigned canonical read URLs; those will not render directly from private buckets. Implement signed reads or a bounded API delivery route before changing URLs. The migration identity intentionally lacks deletion permission, so it is not a complete runtime cleanup identity. Check `LaicaiApi/deploy/ASSET-MIGRATION.md`. Real sign-in, public domain/TLS and automated off-server backup delivery also remain pending; continue using localhost/private deployment until configured. The 169 already-missing staging review-image URLs are pre-existing and remain recorded separately.

## Restoration checkpoint 8 — private Alibaba deployment verified

The approved **USD 8 total / one-month** Hong Kong Ubuntu 24.04 server is paid and running. Order `519333882620869`; instance `cf50f8e7924a4d29ad37f26e66696530` (`Ubuntu-egdz`), 2 vCPU / 2 GiB RAM / 40 GiB ESSD; auto-renewal was unchecked. Public IP `8.217.76.97`, private IP `172.19.1.157`. Console expiration reads `2026-12-22 08:59:59` (console timezone not confirmed). Do not create a duplicate order. The separate Test Dog server, retained AWS assets/backups, original PostgreSQL restore volume and existing localhost stack are unchanged.

- Workbench and Mac-key SSH administrator access are verified. The owner explicitly approved installing the existing Mac public key for `admin`; its private key stays on the Mac. Host Ed25519 fingerprint was verified through authenticated Workbench before SSH: `SHA256:y/ubKxjA6RKg6yvjVm6H9iwe8hMfWYy9KLAdbByO1g0`. Pinned host file: `LaicaiApi/deploy/.local/cloud/known_hosts`.
- Docker 29.10.0 / Compose 5.8.0 were installed from Docker's official Ubuntu repository. All three images were built natively on x86-64. Remote root is `/home/admin/scale-garage`. The 80-file v2 source archive SHA-256 is `c2e9f315f7c4ea6203693dca5570435e9ad3779a11b3824565742f2e54da036f`; every uploaded source hash matched. The release excludes credentials and recovery identities.
- Fresh server-role credentials were transferred separately over verified SSH. Cloud configuration is `deploy/.local/cloud/compose.env`, project `scale-garage-aliyun`. No age identity was uploaded. Retained Cognito pool/client are `us-east-1_ZZtovbzxr` / `1rfcnq8a774inv07a9rlmp3vnd`; public JWKS worked, but real login remains pending.
- A read-only `pg_dump` snapshot streamed over SSH into an empty, separate cloud PostgreSQL volume, transactionally. **All 39 application-table fingerprints matched the source before jobs started:** 8,649 cars, 5 brands, 8 showroom posts and 3 users. Original source fingerprints remain unchanged. The import helper refused a repeated import into the populated destination. All four Prisma migrations are current.
- API, worker, scheduler, PostgreSQL, Caddy and encrypted backup are running. Proxy publishes **only VM loopback `127.0.0.1:8443`**; database/API ports are internal. Mac SSH tunnel uses `localhost:9443`, preserving the local rehearsal on 8443. Certificate-verified HTTPS readiness/catalog, protected-request 401 and real WSS message delivery passed. Test users were cleaned up. No authentication bypass was added to the API.
- The first cloud backup was downloaded to the Mac with matching SHA-256. Full age authentication and independent restoration into a disposable network-isolated PostgreSQL container passed. All **37 non-job application tables** matched the source; the two job tables contain expected housekeeping work. The disposable recovery container was removed. The decryption identity stays in `deploy/.local/recovery/checkpoint7-age.key`. Automatic off-server delivery and an owner-controlled independent key copy remain pending.
- A full cloud Compose teardown/recreation retained named database, certificate and backup volumes. Post-restart trusted HTTPS/catalog, 401, allowed/disallowed CORS, WSS, log redaction, non-job table fingerprints and backup health passed. The temporary verification tunnel was closed; reopen it using the runbook. Final operational evidence is recorded under `LaicaiApi/deploy/.local/checkpoint8-*`. The proxy's development CA was exported, without changing system/browser trust.

The owner chose the smaller pilot for low initial traffic. The observed idle application containers use approximately 234 MiB combined; this is not a load/build/crawler capacity guarantee. The previously quoted same-family 4-GiB plan was USD 16/month. [Alibaba's upgrade rules](https://www.alibabacloud.com/help/en/simple-application-server/user-guide/upgrade-a-simple-application-server) allow upgrades within the same family/disk type with a restart and quoted price difference, retaining IPs; downgrades are unsupported. Take a completed backup/snapshot before any future upgrade. No further purchase is authorized.

Operations and tunnel instructions: `/Users/zhuodiao/workplace/LaicaiApi/deploy/CLOUD.md`. **The app is still a private cloud rehearsal.** Real Cognito sign-in, OSS buckets and verified S3 copies, frontend/mobile cutover, public domain/TLS, automatic off-server backups and final end-to-end checks are pending. Do not delete retained AWS source assets/backups before verified migration.

### Current resume prompt

> Read checkpoint 8 and `LaicaiApi/deploy/CLOUD.md`. The USD 8 one-month Alibaba server at 8.217.76.97 is paid, running and privately deployed under /home/admin/scale-garage, Compose project scale-garage-aliyun, config deploy/.local/cloud/compose.env. Existing Mac-key admin SSH access was explicitly approved and verified with pinned host fingerprint SHA256:y/ubKxjA6RKg6yvjVm6H9iwe8hMfWYy9KLAdbByO1g0. Do not buy another VM, regenerate credentials, or reimport the populated cloud database. Preserve Test Dog, AWS assets/backups, original/local PostgreSQL volumes, archives and recovery identity. Database clone, trusted HTTPS/WSS, encrypted cloud-backup download and independent restore have passed. Keep cloud API private over SSH until real hostname/public TLS is configured. Next prepare dedicated Hong Kong OSS buckets/limited credentials and AWS read access, then verified object copying/reference coverage; keep source objects until verified. Also finish real sign-in, automatic off-server backups, owner-controlled key copy, frontend/mobile configuration and end-to-end launch checks. Save every subsequent checkpoint with exact actions and remaining work.

## Restoration checkpoint 7 — full local stack and encrypted recovery verified

The owner chose **localhost preparation** because no API domain or separate backup destination is available yet. The complete stack is running at `https://localhost:8443` with a local CA. The system trust store was not modified. Real Cognito identifiers, OSS, public TLS, and off-server backup delivery remain pending; this is a deployment rehearsal, not a cloud cutover.

- `LaicaiApi/deploy/compose.yaml` defines PostgreSQL, isolated secret initialization, one-shot locked Prisma migrations, API, worker, scheduler, non-root Caddy, encrypted backup, and one-shot recovery. `compose.local.yaml` publishes only `127.0.0.1:8443`; database/API/worker ports remain private. `deploy/stack.py` applies explicit local configuration and protects persistent-volume removal and the preserved original restore project.
- Runtime app credentials are mounted with Linux UID/mode ownership. App and backup roles are non-superusers; backup is read-only. Administrator credentials are isolated to migrations/recovery. The running backup service has a public age recipient and no decryption identity. Application temporary storage is writable while application filesystems are read-only. Logs rotate.
- Fresh-server startup applied all four active migrations on a new empty volume. The main rehearsal database was then independently cloned read-only from the preserved source, with identical application-table fingerprints before workers started. Source `scale-garage-restore_postgres_data` was never attached as the new stack's data volume; the clone uses `scale-garage-local_postgres_data`.
- Certificate-verified HTTPS health/readiness/catalog, protected-route 401, allowed/disallowed CORS, and real WSS notifications passed through Caddy. Ticket/bearer values were redacted/absent in logs. API liveness stayed healthy during an isolated database outage; readiness returned 503 and recovered when PostgreSQL restarted.
- Backups stream PostgreSQL custom archives into authenticated age encryption without a plaintext dump file. They are daily, serialized, atomically published, and checksummed. A local encrypted backup restored into a new database and a separate fresh PostgreSQL volume with matching application-table fingerprints. Wrong identity and tampered ciphertext were rejected before creating recovery databases. Populated destinations were refused, and backup-role writes were denied.
- Full container/network restart preserved the database, local certificate trust root, and backup files. Five new backup tests passed, including real encryption corruption detection and simulated offsite retry/conflict/receipt handling. No actual remote transfer occurred. The unchanged backend's prior 82-test result remains applicable; no API source changed in this checkpoint.
- The optional SFTP delivery path requires pinned host keys and a full encrypted-file round-trip checksum before recording success; configuration is disabled until a destination is provided. No backup pruning occurs yet. Database backups do not include S3/OSS assets; original object buckets remain preserved.
- The main localhost stack remains running, with only the proxy port published. Disposable empty/fresh-recovery projects and intentionally corrupted test artifacts were removed. The original source restore's final fingerprints still match checkpoint 6 exactly. No AWS asset, recovery backup, real crawler, or paid AI provider was touched.

The operational runbook is `/Users/zhuodiao/workplace/LaicaiApi/deploy/DEPLOYMENT.md`. Images are `scale-garage-api:checkpoint7`, `scale-garage-migrations:checkpoint7`, and `scale-garage-backup:checkpoint7`; Caddy/PostgreSQL bases are pinned by digest and Prisma dependencies are locked. Private state is under `deploy/.local/stack`, the separate recovery identity under `deploy/.local/recovery`, and verification logs under `deploy/.local/checkpoint7-*`. Keep the identity separate from server seeds/archives and arrange off-machine custody before real deployment. The public local CA certificate is `deploy/.local/checkpoint7-local-ca.crt`.

### Current resume prompt

> Read checkpoint 7 and `LaicaiApi/deploy/DEPLOYMENT.md`. Preserve both repositories' uncommitted changes, all original AWS recovery assets, the original PostgreSQL restore, the new local stack volumes, encrypted archives, and the separately stored recovery identity. The full localhost stack is running and HTTPS/WSS, migrations, restart recovery, and fresh-server encrypted restore were verified. It uses test Cognito IDs and has no configured image storage. Next prepare actual Alibaba Hong Kong provisioning and production configuration, including real retained Cognito identifiers, dedicated OSS buckets, separate backup destination/key custody, public domain/TLS, and frontend endpoint settings. Source delivery metadata, AWS read access, verified S3-to-OSS transfer, object/reference coverage, and controlled URL cutover are still pending. Do not copy the private age identity into server seeds or claim off-server delivery is configured. Save the next checkpoint with exact commands, verification, and remaining work.

## Restoration checkpoint 6 — portable jobs and scheduling complete locally

The previous messaging checkpoint is saved below. Background work now has a PostgreSQL queue, container worker, and scheduler. No crawler/paid AI work ran against real providers, no cloud resources changed, and the retained AWS recovery assets remain intact.

- `backend/app/jobs/` implements durable idempotent submission, exclusive `SKIP LOCKED` claims, status/results, monotonic paginated logs, subprocess deadlines, lease-protected completion, and stale-job failure. There is no automatic retry after failure/interruption because helpers can have partial database effects or paid provider calls.
- All six legacy crawler/AI parser modules were ported into `backend/app/crawlers/`, retaining their parsing/upsert behavior while replacing Secrets Manager/DynamoDB/bootstrap with PostgreSQL, typed configuration, and the S3/OSS storage interface. Original Lambda sources and unrelated uncommitted changes remain preserved. Images get provider URLs, stream reads are bounded, and the additional-data AI request has a timeout.
- Only housekeeping is automatic: messaging expiry/event cleanup and 30-day completed-job/log retention. Five-minute scheduling is durable and deduplicated across restarts/processes, with at most one maintenance job pending. Crawlers and paid AI require explicit administrator submission. The worker rechecks administrator status before execution.
- Existing crawler/additional-data submission paths enqueue and return 202; polling log fields are preserved. New admin status/result and asynchronous AI-cleanup routes are available. Existing synchronous admin AI-cleanup API/UI remain compatible; switching that UI to its new queued variant is separate work. Web crawler/log helpers now use bearer auth, await submission, and retrieve asynchronous discovery results correctly. All relevant frontend base URLs still need cloud cutover configuration.
- `deploy/compose.jobs.yaml` reuses the non-root application image for separate worker/scheduler commands. The worker alone has an extra outbound network. No host ports are published. These were exercised together using only the disposable database, then removed; no scheduler is left running against source `carsdb`.
- **82 tests passed**, including queue concurrency/idempotency, stale/timeout handling, log pagination, real housekeeping subprocess execution, scheduler deduplication, imports of all six helpers without AWS client access, recorded HTML/image-provider parsing, handler/database upserts, AI dispatch/role checks, and authenticated admin APIs. No live crawl, OSS operation, DeepSeek request, or OpenAI request was made. Existing two upstream test warnings remain. Web application type-checking passed with checkpoint 5's same unrelated pre-existing exclusions.
- `202611210001_portable_jobs` deployed through Prisma to fresh and populated disposable databases with exactly matching native schemas, then to local `carsdb`. All prior full-table fingerprints remain unchanged, and the two new tables are empty. Prisma validation, schema diff, and migration status passed. Disposable databases/containers and temporary tooling/configuration were removed after verification.

Exact commands, failure semantics, configuration, and limitations are in `/Users/zhuodiao/workplace/LaicaiApi/deploy/JOBS.md`. Images are `scale-garage-api:checkpoint6` and `scale-garage-api:checkpoint6-test`. Private logs/fingerprints are under `deploy/.local/checkpoint6-*`.

### Current resume prompt

> Read checkpoint 6 and `LaicaiApi/deploy/JOBS.md`. Preserve both repositories' uncommitted work, the PostgreSQL restore volume, all AWS backups, and retained source assets. Messaging and job scheduling are portable and locally tested. Source has four successful active Prisma migrations; all messaging/job tables are empty. Next assemble a complete portable Compose stack with API/worker/scheduler, secrets, reverse proxy, health/readiness, and encrypted backup/restore procedures, then rehearse it locally. No OSS bucket exists yet: real Alibaba Hong Kong setup, AWS read access, source delivery-metadata inspection, verified S3-to-OSS transfer, reference coverage, and controlled URL cutover remain pending. Keep the tested Cognito identity contract. Do not assume live websites/providers were tested. Save the next checkpoint with exact commands, verification, and pending work.

## Restoration checkpoint 5 — portable messaging complete locally

Messaging persistence and realtime delivery now run through PostgreSQL and FastAPI/Uvicorn. The runtime message service no longer calls DynamoDB or API Gateway. Cognito remains the tested identity provider for the authenticated REST ticket request. No deployed infrastructure or AWS recovery assets changed.

- `backend/app/repositories/message_repository.py` owns conversation/message/inbox persistence, bounded rate counters, hashed one-use socket tickets, and committed notification events. `202611200002_portable_messaging` adds six tables; JSON metadata preserves existing client contracts. History/unread state lives durably in PostgreSQL.
- Existing direct-message intro/reply rules, friendship/block checks, rate limits, seller/buyer chats, seller status changes, history, and reviews are retained. Ordered participant locks and one transaction prevent partial sends and lost unread increments. Listing-status and review repository writes can participate in the same outer transaction. Empty direct threads now report their correct identity with `hasConversation=false`; repeated reads do not emit redundant notifications.
- `/users/messages/ws` consumes 60-second, single-use tickets from the authenticated REST endpoint. Connections expire at JWT expiry or one hour, enforce browser Origin, cap connections, bound payloads/sends, and expose only the authenticated user's notifications. Uvicorn ticket logs are redacted. PostgreSQL notifications are polled at one second by default; insertion locks preserve commit order for polling cursors. No socket holds a pool connection while idle. Start deployment with one Uvicorn worker; connection caps are per process.
- A `message.sync` event tells mobile inbox/thread and the web thread to refresh REST state after every reconnect. Existing event names and REST response fields stay intact. No old DynamoDB history was imported; retained backups remain untouched.
- A bounded cleanup command removes expired tickets/counters and events older than one day while retaining message history. Scheduling it every five minutes is part of the next worker/scheduler checkpoint.
- **66 tests passed** in a disposable database, including concurrency, intro locking, rollback, pagination, blocking/rate limits, ticket expiry/replay/hashing, WebSocket isolation/Origin/caps/session expiry, seller status/reviews, idempotent reads, cleanup, and log redaction. The two known upstream deprecation warnings remain. Real Uvicorn HTTP/WebSocket transport also passed readiness/catalog, sync, committed delivery, ping/pong, disconnect, and actual log-redaction checks.
- Prisma deployed the migration to both empty and populated disposable databases; their full native schemas matched. It was then applied to local `carsdb`. All previous table fingerprints are unchanged; six new messaging tables are empty. Prisma reports no schema difference and migration history is current. Test databases/containers and the tooling port/network were removed after verification.
- Mobile type-checking passed with its local compiler. The full web check remains blocked by an existing typed `.js` interview file and missing Jest globals. A temporary config excluding those unrelated paths passed the application check. These pre-existing files/dependencies were preserved. No real Cognito login or browser/device end-to-end UI test was performed.

The runbook and exact repeat commands are in `/Users/zhuodiao/workplace/LaicaiApi/deploy/MESSAGING.md`. Runtime/test images are `scale-garage-api:checkpoint5` and `scale-garage-api:checkpoint5-test`; private logs are under `deploy/.local/checkpoint5-*`. Configure deployed `MESSAGING_WS_URL=wss://API_HOST/users/messages/ws` and explicit `CORS_ORIGINS`. TLS, reverse-proxy query redaction, real cloud storage, and deployment remain pending.

### Current resume prompt

> Read checkpoint 5 and `LaicaiApi/deploy/MESSAGING.md`. Preserve both repositories' uncommitted changes, the restored PostgreSQL volume, and all AWS recovery assets. Messaging is portable and tested locally; the six new source tables are empty. Next port background jobs and scheduling, including messaging cleanup, then assemble the full portable Compose stack. Actual OSS bucket creation, S3 inventory/verified transfer, reference coverage, and controlled database URL cutover remain pending from checkpoint 4. Keep Cognito's current tested contract. Save the next checkpoint with exact commands, verified results, and limitations.

## Restoration checkpoint 4 — storage implementation and local rehearsal complete

The owner chose local preparation/testing first because no Alibaba OSS bucket exists yet. The API now has interchangeable S3 and OSS storage implementations. **No actual S3 assets were copied, no OSS bucket was created, and source database URLs remain unchanged.** Actual transfer and deployment are pending.

### Implemented and verified

- `LaicaiApi/backend/app/storage/` defines a storage interface and S3/OSS implementations for signed PUT uploads, public URLs, head/read/write/copy/delete, and paginated listings. The OSS adapter uses the official V2 SDK with V4 signing. Its SDK and transitive dependencies are pinned. Typed settings support OSS region/endpoint and secret credentials. Image operations remain lazy so an unconfigured storage provider does not prevent API startup.
- `profile_image_service.py` uses that interface while preserving the existing request/response contracts and keys. The legacy JSON field name `s3_url` is retained even when its value becomes an OSS URL. Promotion/deletion now accepts only the configured bucket's HTTPS URLs; a URL on an arbitrary host cannot select an object for deletion. Profile cleanup stays within the authenticated user's prefix.
- `deploy/tools/asset_migration.py` provides a read-only S3 inventory plus resumable copying to OSS or a local directory. A private SQLite manifest records source identity and per-object checksums. Each copy reads back destination bytes for SHA-256 verification. Resumes recheck bytes; existing conflicting objects are never overwritten; source objects are never deleted. Source drift, missing inventory, permission errors, and checksum conflicts stop the run.
- `deploy/tools/asset_references.py` audits every public text, JSON/JSONB, and text-array column and rehearses recursive URL rewriting. Apply mode is restricted to the disposable `scale_garage_storage_test` database. The future real cutover requires verified destination objects and reference coverage before adding a controlled production apply path.
- The restored database contains **13,525 owned S3 URL occurrences**: active catalog 12,661, legacy catalog 674, profile 177, showroom 13. There are also 6,572 populated crawler HTML keys and 13 showroom object keys. Preserve all four nonempty source buckets separately, including the legacy catalog; copy all objects rather than only currently referenced images. Keys stay unchanged. No owned CloudFront references were found in the restored data.
- The clone rewrite changed **3,296 cells across eight table/column pairs**, including nested JSON and arrays. Repeating it found zero changes. Reversing it restored every table's original full-row fingerprint. The source database still exactly matches checkpoint 2's fingerprints.
- Both disposable databases were removed after verification. The restored `carsdb` remains healthy on its internal Docker network with no published host port.
- **53 tests passed**, covering the existing API/database tests plus storage selection, upload confirmation/promotion/cleanup, URL ownership, provider pagination, OSS request construction and real offline V4 signing, source drift, interrupted local copying/resume, checksum conflicts, missing-vs-forbidden errors, and overwrite/path guards. The two previously recorded upstream deprecation warnings remain. Runtime and test images are `scale-garage-api:checkpoint4` and `scale-garage-api:checkpoint4-test`.

### Files and operational limits

The operational runbook is `/Users/zhuodiao/workplace/LaicaiApi/deploy/ASSET-MIGRATION.md`; bucket mapping examples are in `deploy/asset-buckets.example.json`. Test/audit/fingerprint logs and the placeholder URL mappings are private under `deploy/.local/checkpoint4-*`. Placeholder destination URLs were used only in the disposable clone and do not resolve to deployed storage.

The directory target is a transfer rehearsal, not a local object server. Live OSS CORS, anonymous image-prefix reads, fresh uploads, account credentials, and actual source-to-destination coverage have not been tested. A working AWS SDK credential chain is also needed for real inventory/copy; the old local `amplify-dev` profile was unavailable during this checkpoint. The copy tool currently bounds in-memory objects at 64 MiB and preserves bytes/Content-Type; inspect other delivery metadata before real transfer and extend preservation if required. No AWS source deletion is authorized by a successful local rehearsal.

### Current resume prompt

> Read checkpoint 4 and `LaicaiApi/deploy/ASSET-MIGRATION.md`. Preserve both repositories' uncommitted work and the restored PostgreSQL volume. Storage has S3/OSS adapters and locally tested resumable copy tooling; actual cloud inventory/transfer is pending because there is no OSS bucket yet. Next either port messaging/background jobs locally or establish dedicated Alibaba Hong Kong storage and read-only AWS SDK access for a real inventory and verified transfer. Preserve four source buckets separately and keep all backups. Before real database URL cutover, check every referenced object against the verified manifest, inspect delivery metadata, test browser CORS/PUT and public image reads, then prepare a controlled transactional apply procedure. Keep Cognito as the current tested identity contract. Save the next checkpoint with exact commands, verified results, and remaining work.

## Restoration checkpoint 3 — portable API core complete

The FastAPI core now runs directly as a long-lived ASGI application using environment configuration and PostgreSQL pooling. The existing clients authenticate directly with Cognito and send ID tokens. This checkpoint retains that sign-in contract and verifies the JWT in the API. Cognito remains the identity provider for this stage. A full replacement of signup, email verification, password reset, and refresh sessions is a separate decision from moving API hosting.

### Implemented behavior

- `backend/app/common/settings.py` supplies typed configuration from environment variables or lowercase files in `APP_SECRETS_DIR` (default `/run/secrets`). Database and provider keys are secret fields. Configuration rejects invalid pool limits, non-PostgreSQL database URLs, and production wildcard CORS. `backend/env.example` lists safe configuration examples.
- `backend/app/common/auth.py` requires bearer tokens and verifies RS256 signatures against cached Cognito JWKS, issuer, audience, expiry, issue time, subject, and `token_use=id`. A key-refresh cooldown bounds unknown-key refresh requests. A JWKS outage fails closed. Gateway event claims alone cannot authenticate a request, and the fake local-user fallback is removed. Validated claims are reused within a request.
- `backend/app/common/db.py` owns a bounded thread-safe Psycopg pool with timed acquisition. Every repository acquisition now uses an explicit connection context. Nested synchronous repository calls on the same thread reuse their outer lease, including nested car/owner queries when the pool size is one. Connections are rolled back/reset and returned on exit or discarded if broken. Existing autocommit and explicit multi-statement transactions are preserved. Database configuration uses `DATABASE_URL` and requires no Secrets Manager access.
- FastAPI lifespan starts and closes the pool. `/healthz` checks process health without dependency access, and `/readyz` verifies PostgreSQL. CORS comes from configured origins. The Mangum adapter is retained and also requires verified bearer tokens.
- Legacy image, messaging, and AI SDK clients are created when used rather than during import. Optional storage/messaging configuration can be absent while the portable API starts. AI credentials can come from `OPENAI_API_KEY` and `OPENAI_MODEL`; its old Secrets Manager path remains an optional compatibility source.
- `backend/Dockerfile` provides a non-root Uvicorn runtime and a separate test target. The Python base image is pinned by digest. Runtime and test dependencies, including their resolved transitive versions, are pinned in `requirements.txt` and `requirements-dev.txt`.

### Verification

- **34 tests passed** in a disposable PostgreSQL database copied from `carsdb`. Cases cover malformed/missing tokens, forged gateway claims, invalid signatures and claims, unsupported algorithms, valid ID tokens, JWKS caching/expiry/rotation/cooldown/outages, mounted secrets, invalid startup configuration, concurrent leases, pool exhaustion, rollback, closed-connection disposal, nested repository calls, the comment transaction, API smoke flows, and the retained Lambda adapter.
- The test suite has two upstream deprecation warnings for Starlette's HTTPX TestClient integration and Mangum's event-loop lookup. Both runtime and compatibility tests pass.
- The runtime image was exercised through its normal Uvicorn entry point inside the private Docker network. `/healthz`, `/readyz`, and `/brands` returned 200, `/users/me` without a token returned 401, and shutdown completed cleanly.
- The disposable test database and smoke API container were removed after verification. All rows in the restored source database still match checkpoint 2's full-table fingerprints. PostgreSQL remains running on its internal network without a published port. No live Cognito sign-in, storage upload, payment, shipping, or production deployment was performed by these tests.
- Logs and dependency captures are saved under `LaicaiApi/deploy/.local/checkpoint3-*`. The generated private test environment file is excluded from Git.

### Repeat the local test checkpoint

From `/Users/zhuodiao/workplace/LaicaiApi`, create a fresh disposable test database. If that exact test database already exists, inspect it before reusing or deleting it.

```sh
docker compose -f deploy/compose.restore.yaml up -d --wait postgres
docker compose -f deploy/compose.restore.yaml exec -T postgres \
  createdb -U restore_admin -T carsdb scale_garage_api_test
python3 - <<'PY'
from pathlib import Path
from urllib.parse import quote
password = Path('deploy/.local/postgres-password').read_text().strip()
path = Path('deploy/.local/checkpoint3-test.env')
path.write_text(
    'DATABASE_URL=postgresql://restore_admin:' + quote(password, safe='') +
    '@postgres:5432/scale_garage_api_test\n'
    'COGNITO_USER_POOL_ID=us-east-1_testPool\n'
    'COGNITO_APP_CLIENT_ID=test-client\n'
    'AWS_EC2_METADATA_DISABLED=true\n'
    'RUN_DATABASE_TESTS=1\n'
)
path.chmod(0o600)
PY
docker build --target test -t scale-garage-api:checkpoint3-test backend
docker run --rm --network scale-garage-restore_restore \
  --env-file deploy/.local/checkpoint3-test.env scale-garage-api:checkpoint3-test
docker compose -f deploy/compose.restore.yaml exec -T postgres \
  dropdb -U restore_admin scale_garage_api_test
```

### Remaining work and current resume prompt

Image storage operations still use S3, and messaging operations still use the legacy DynamoDB/API Gateway boundary. These endpoints require their next migration steps before the whole product is ready on Alibaba Cloud. Crawlers and heavy AI/image work also need portable worker commands. The test identity settings above are placeholders for isolated tests. A deployed API needs the retained real Cognito pool/client identifiers and outbound JWKS access, or a deliberately implemented replacement sign-in flow. Offline JWT verification honors expiry and signature checks; immediate session revocation needs separate handling if required.

> Read checkpoint 3 in `/Users/zhuodiao/workplace/malo/docs/portable-server-refactoring-plan.md` and inspect both repositories' uncommitted work. The restored PostgreSQL 17 database, Prisma baseline, and portable API core are complete. Reuse the saved Docker volume and repeat the local API tests as needed. Next inspect stored image URLs/keys and implement the storage boundary and a resumable, verified S3-to-OSS migration plan, then port messaging and background jobs before assembling the deployed Compose stack for Alibaba Cloud Hong Kong. Keep Cognito ID-token verification as the current tested contract unless the owner chooses a complete replacement authentication flow. Preserve original backups, S3 source objects, local data, and unrelated source changes. Save the next checkpoint with exact commands, verification, and pending work.

## Restoration checkpoint 2 — complete

The local restored database now has a verified Prisma migration history. The active migration directory is **`prisma/portable-migrations`**, selected by `LaicaiApi/prisma.config.ts`. The original `prisma/migrations` files, including the user's uncommitted July migration, are preserved in place as historical SQL references. Add future migrations to the active directory.

### Reconciliation findings

- Before changes, Prisma reported no difference between `carsdb` and the existing `prisma/schema.prisma`.
- The baseline `0_restored_aws_schema` captures the complete native PostgreSQL DDL of the restored database. It preserves all 30 original tables, the enum, pgcrypto, the car search function and trigger, check constraints, partial indexes, and foreign-key behavior. Native schema dumps from an empty baseline deployment and the source restore matched exactly after excluding Prisma's migration ledger. The migration resets its session search path after the DDL so Prisma can record completion on the same connection.
- Historical SQL was replayed transactionally on a disposable clone. Fourteen migrations were already represented in the schema. `20260503_showroom_transaction_reviews` fails on replay because its table already exists. `20260426_hot_wheels_staging_source_row_key` has no SQL file. `20260502_showroom_safety` adds the missing `showroom_reports` table.
- Existing repository methods query `showroom_reports`, so that missing schema was added through the new forward migration `202611200001_showroom_reports`, using the preserved legacy SQL. Its model and relations were added to `schema.prisma`. The new table is empty and retains the legacy target/status checks, foreign keys, and indexes.

### Verification and current state

- An empty disposable database successfully applied both active migrations with `prisma migrate deploy`.
- A second populated clone successfully recorded the baseline with `prisma migrate resolve --applied 0_restored_aws_schema`, then applied the report-table migration. Its full native schema matched the empty deployment.
- After those rehearsals, the same adoption was applied to local `carsdb`. All 30 original tables retained identical row counts and full-row fingerprints. Cars, brands, posts, and users remain at 8,649, 5, 8, and 3 respectively.
- Prisma validation passed, Prisma reported no schema difference, both applied migration checksums matched their SQL files, migration status was up to date, and a repeated deploy reported no pending migrations. Valid report insertion and rejection of invalid targets/statuses were verified in a rolled-back transaction on the disposable clone.
- The three disposable databases were removed after verification. The populated `carsdb` restore remains in `scale-garage-restore_postgres_data`. The temporary tooling port and network were removed, returning PostgreSQL to the internal-only Compose configuration. Verification passed again after that container recreation.
- Detailed audit outputs are in `LaicaiApi/deploy/.local/`, including `legacy-migration-audit.json`, the before/after fingerprints, native-schema comparisons, and `checkpoint2-*` logs. This directory stays excluded from Git. The original encrypted backup, its separate key, and the preserved S3 assets remain the recovery sources.

### Commands for the next session

From `/Users/zhuodiao/workplace/LaicaiApi`, verify the existing restored data:

```sh
docker compose -f deploy/compose.restore.yaml up -d --wait postgres
docker compose -f deploy/compose.restore.yaml exec -T postgres \
  psql -X -U restore_admin -d carsdb -v ON_ERROR_STOP=1 \
  < deploy/scripts/verify-restored-db.sql
```

For local Prisma operations, temporarily add the tooling override. It publishes a dynamically assigned port on `127.0.0.1`. The Python helper reads the local password file and injects the URL into the CLI environment.

```sh
docker compose -f deploy/compose.restore.yaml -f deploy/compose.tools.yaml up -d --wait postgres
python3 deploy/scripts/prisma-local.py carsdb migrate status
python3 deploy/scripts/prisma-local.py carsdb migrate diff \
  --from-config-datasource --to-schema prisma/schema.prisma --exit-code
# Close the tooling port afterward.
docker compose -f deploy/compose.restore.yaml up -d --wait postgres
docker network rm scale-garage-restore_tools
```

An empty database is initialized with `prisma migrate deploy` using the active config. A database newly restored from the original encrypted archive first needs its schema verified against `0_restored_aws_schema`, then `migrate resolve --applied 0_restored_aws_schema`, followed by `migrate deploy`. The existing local `carsdb` has already completed these steps. [Prisma baselining guidance](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/baselining)

### Current resume prompt

> Read checkpoint 2 in `/Users/zhuodiao/workplace/malo/docs/portable-server-refactoring-plan.md` and inspect both repositories' uncommitted changes. Reuse and verify the existing PostgreSQL 17 `carsdb` restore. Its Prisma history is established in `prisma/portable-migrations`, including the native baseline and report-table migration. Next implement portable API settings, safe direct authentication for the unpublished app's fresh accounts, and a bounded PostgreSQL connection lifecycle. Inspect current client sign-in and token contracts before choosing the replacement authentication flow. Preserve the restored data, S3 assets, original backups, and unrelated source changes. Save the next completed checkpoint with verification results and resume commands.

## Restoration checkpoint 1 — complete

The portable PostgreSQL dump was restored locally on November 19 using the official PostgreSQL 17.12 Bookworm image, pinned by digest. Docker Desktop was started for this work. The restored `carsdb` database is in the named Docker volume `scale-garage-restore_postgres_data`, served by container `scale-garage-restore-postgres-1`. The container has an internal Docker network and no published host ports.

Implementation files are in `/Users/zhuodiao/workplace/LaicaiApi`:

- `deploy/compose.restore.yaml` defines the isolated restore database and persistent volume.
- `deploy/scripts/restore-local.sh` verifies the encrypted archive checksum, starts the database, refuses an already populated database, and streams decryption into an atomic restore. Invoke it with `bash`. The default dump and key locations are recorded below.
- `deploy/scripts/verify-restored-db.sql` checks the expected source row counts, validates the public indexes and constraints, and reports table counts, extensions, and migration metadata.
- `deploy/.local/restore-verification.log`, `restart-verification.log`, and `rerun-guard.log` contain local verification output. This directory is excluded from Git and also contains the generated local PostgreSQL password. The original encrypted export and its key remain in their separate locations outside the repository.

Verified results:

- PostgreSQL 17.12 restored all 30 public tables with 112 constraints and 84 indexes. The restore completed without errors, with no invalid public indexes or unvalidated public constraints.
- The source baseline matched 8,649 cars, 5 brands, 8 showroom posts, and 3 users. These checks passed again after restarting the container.
- A second invocation of the restore script refused to overwrite the populated database. Data counts remained unchanged. Planner statistics were refreshed with `ANALYZE`.
- `pgcrypto` 1.3 and `plpgsql` 1.0 are installed. The seven AI-cleanup columns from the uncommitted July migration are already present in the restored database.
- **The source database has no `_prisma_migrations` table.** Repository migration files start by altering pre-existing tables. Reconcile and baseline this existing schema before using `prisma migrate deploy`. This step has not been performed yet.

Resume with these commands to inspect the existing restore:

```sh
cd /Users/zhuodiao/workplace/LaicaiApi
docker compose -f deploy/compose.restore.yaml up -d --wait postgres
docker compose -f deploy/compose.restore.yaml exec -T postgres \
  psql -X -U restore_admin -d carsdb -v ON_ERROR_STOP=1 \
  < deploy/scripts/verify-restored-db.sql
```

Use `docker compose -f deploy/compose.restore.yaml stop postgres` to stop local compute. Start it again with `up -d --wait`. Preserve the named volume to retain the restored data. If recreating it intentionally, keep the original encrypted archive and key available and use the restore script with an empty database.

Checkpoint 2 above records the completed schema reconciliation and Prisma baseline. The subsequent checkpoints cover secure portable API authentication/configuration and connection pooling, S3-to-OSS asset migration, and deployment to Alibaba Cloud Hong Kong.

### Resume prompt

> Read the restoration checkpoint in `/Users/zhuodiao/workplace/malo/docs/portable-server-refactoring-plan.md` and inspect both repositories' uncommitted changes. Checkpoint 1 is complete. Reuse the existing PostgreSQL 17 Docker volume and run the saved verification SQL. Continue with schema reconciliation and a Prisma baseline because the restored database has no `_prisma_migrations` table. Preserve the original backup, decryption key, S3 assets, and unrelated source changes. Save the next checkpoint with commands, findings, and any remaining work.

## AWS retirement record

The owner authorized clearing the old backend while preserving the database data and S3 assets. On November 19, the AWS account was verified as `128695244815` in `us-east-1`.

- The RDS instance `laicaiapistack-carsrdscarspsqle9ed1087-ugdm5ysw9rcg` has been deleted. Its encrypted final snapshot `scale-garage-final-2026-11-16` is available. The earlier manual snapshot and the verified local export are also preserved.
- The DynamoDB backup `scale-garage-legacy-messaging-2026-11-16` is available. Its ARN is `arn:aws:dynamodb:us-east-1:128695244815:table/LaicaiApiStack-UserMessagingTable79A6F92E-26Z1NQ0ZG7WC/backup/01794898810396-73d746be`. It preserves the legacy messaging connection and ticket records before the table is retired.
- `LaicaiApiStack` reached `DELETE_COMPLETE` on November 19. Its VPC, subnets, NAT, API Gateway HTTP/REST/WebSocket APIs, Lambda functions, CloudFront image distribution, and application IAM resources were removed. The final deletion pass retried the previously failed API authorizer after it had been removed directly.
- Final Northern Virginia checks returned zero live RDS instances, running EC2 instances, active NAT Gateways, Lambda functions, HTTP/WebSocket APIs, REST APIs, Elastic IP allocations, and EBS volumes. The CloudFront distribution listing was empty. The six application S3 buckets all passed `head-bucket` after stack deletion.
- CloudFormation retained the current crawler data bucket, profile bucket, showroom bucket, crawler data and crawler log DynamoDB tables, Lambda log groups, and the old RDS subnet-group configuration. Historical S3 buckets are preserved as well. The independent `LaicaiAuthStack` and `CDKToolkit` stacks were kept. Reconcile these retained archives and account storage charges after the Alibaba rebuild. The old account is still needed for the S3 assets and AWS backups.
- The standalone recovery host `i-030f2875636118715` is confirmed terminated after its 8 GiB gp3 disk was preserved in EBS snapshot `snap-008d8b4c48f1121f1`. The snapshot reached `completed` and 100% before termination. The original volume was `vol-00789f41be78b7f34`. The disk snapshot is retained for recovery.
- NAT Gateway `nat-0208adeedbd1b4fb8` is confirmed deleted, and its Elastic IP allocation `eipalloc-0f9fd88fe351cf4dd` (`52.70.83.83`) was released. The old HTTP API authorizer initially failed CloudFormation deletion with an AWS internal error. A direct deletion retry succeeded.
- The pending change set `retain-recovery-network-before-retirement` was never executed. Review showed extra provider-property changes, so it was bypassed in favor of deleting the application stack and handling any network dependencies explicitly.

The S3 live-object inventory on November 19 is recorded below. Versioned and noncurrent objects are additional to these totals. The two empty crawler buckets returned no `Contents` in the listing.

| Bucket suffix | Live objects | Live bytes |
| --- | ---: | ---: |
| `b0buyz2l4stg` | 0 | 0 |
| `q7dyeepukpzx` | 0 | 0 |
| `sthyni3cuj9w` | 387 | 119888498 |
| `vhxbdxigpp8w` | 13374 | 4196826379 |
| `profileimagesbuck-mliecbwblpca` | 8 | 2452138 |
| `showroomimagesbu-payhbohowfv8` | 13 | 10126975 |

Retained S3 objects, RDS and DynamoDB backups, EBS snapshots, DynamoDB table storage, log groups, and bootstrap artifacts can still incur storage charges. Confirm actual savings in the next billing period. The rebuild checklist below records how to restore the data and move the assets to Alibaba Cloud. The completed stack screenshot was saved at `/private/tmp/scale-garage-aws-stack-deleted.png` during the cleanup session.

## Current decision and rebuild checklist

Scale Garage is unpublished, so the owner approved retiring the old AWS backend before rebuilding. Start the replacement directly on **Alibaba Cloud Hong Kong**. Follow Test Dog's deployment pattern in `/Users/zhuodiao/workplace/ielts-practice/deploy/README.md`: a Linux VM, Docker Compose, Caddy, and a stable HTTPS hostname. Keep FastAPI and PostgreSQL and keep the application portable across Linux hosts. The phased migration below records the original design and technical checks. Its Lightsail, live RDS cutover, and AWS rollback assumptions are superseded by this checklist.

1. Verify the checksum of `~/Documents/Scale Garage Migration Backups/carsdb-2026-11-16.dump.enc` against the adjacent `.sha256` file. The decryption key is stored separately at `~/.local/share/scale-garage-backup-keys/carsdb-2026-11-16.key`. The archive is a PostgreSQL custom-format dump wrapped in OpenSSL AES-256-CBC with PBKDF2 and 600,000 iterations. Decrypt into a pipe to `pg_restore --exit-on-error --no-owner --no-privileges --dbname=carsdb` against a fresh database. Keep the key and dump out of Git. The local PostgreSQL 14 restore matched 8,649 cars, 5 brands, 8 showroom posts, and 3 users. Rehearse the same restore and check Prisma migration history on supported PostgreSQL 17 before deploying. The AWS manual snapshot `scale-garage-before-aliyun-2026-11-16` is an independent recovery copy.
2. Keep the catalog and image keys. The retained S3 assets include the active crawler bucket ending in `vhxbdxigpp8w`, the legacy crawler bucket ending in `sthyni3cuj9w`, two older crawler buckets, and the profile and showroom buckets. Inventory objects and match them to library, showroom, and profile references in the restored database. Copy the referenced assets to OSS, preserving keys and verifying counts and sample images. Rewrite persisted AWS and CloudFront URLs as needed and verify that signed uploads and reads work before retiring the source buckets.
3. Make the existing API safe to serve directly. Replace the gateway-dependent authentication before exposing FastAPI, and use fresh accounts for the unpublished app. Leave the three source user records intact in the archive and explicitly handle foreign keys from existing catalog and showroom records before deciding what to seed. Add environment-based configuration, a bounded PostgreSQL pool, and health and readiness endpoints. Run workers separately and add native realtime messaging where the launch features need it.
4. Deploy Compose on a dedicated Alibaba Cloud Hong Kong Linux VM. Start the sizing check at 4 GiB RAM. Use Caddy for HTTPS, keep PostgreSQL and any Redis instance private, and prove recovery using an encrypted off-server backup. Point the web, iOS, and admin clients at the controlled hostname and test the product flows on a real device.
5. Launch with one seller account and diecast as the first category. Keep catalog and collection features. Use separate listing and order records with fixed-price checkout and shipment tracking. Choose the first selling market, currency, payment provider, and shipping area before implementing checkout. Later seller onboarding, payouts, moderation, refunds and disputes, and additional categories can build on that model.

### Restore the portable database export

Run against a fresh disposable `carsdb` database, with `PGHOST`, `PGPORT`, `PGUSER`, and a private `PGPASSFILE` configured for that database. Use this rehearsal to validate PostgreSQL 17 and the recorded Prisma migrations before deployment.

```sh
set -euo pipefail
shasum -a 256 -c "$HOME/Documents/Scale Garage Migration Backups/carsdb-2026-11-16.dump.enc.sha256"
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 \
  -pass "file:$HOME/.local/share/scale-garage-backup-keys/carsdb-2026-11-16.key" \
  -in "$HOME/Documents/Scale Garage Migration Backups/carsdb-2026-11-16.dump.enc" \
  | pg_restore --exit-on-error --no-owner --no-privileges --dbname=carsdb
```

The dump and key are two separate local files, and both are needed. Copy both into your chosen backup process before replacing the Mac or clearing its storage. AWS RDS snapshots require restoring an RDS instance to read the database again. The portable export can be restored directly onto the Alibaba PostgreSQL container.

## Purpose of This Document

This is the implementation brief and handoff for rebuilding Scale Garage as a portable, containerized server stack. The AWS architecture and original phased migration below are retained as a reference for the rewrite.

Use this document as the starting instruction in a new coding session. Before changing code, the next session must inspect the current state of both repositories and verify that this document still matches the implementation.

The goal is not to host the application in mainland China. The goal is to:

- reduce fixed infrastructure costs by removing the old RDS instance and NAT Gateway;
- replace a fragmented serverless deployment with a server that is easier to understand and operate;
- run the API, PostgreSQL database, realtime messaging, and background jobs in a portable container stack;
- deploy the first version on Alibaba Cloud Hong Kong;
- keep the option to deploy the same stack on another Linux host;
- preserve the PostgreSQL data and S3 assets while replacing the old runtime and starting with fresh accounts.

## Repository Locations

There are two related repositories on the development machine:

- client applications and shared project documentation: `/Users/zhuodiao/workplace/malo`
- backend application and current AWS CDK infrastructure: `/Users/zhuodiao/workplace/LaicaiApi`

The backend repository is the main implementation target for this refactoring. The client repository should only need endpoint configuration changes after the new backend has been proven.

Both repositories may contain uncommitted user work. Always run `git status --short` in each repository before editing. Do not discard, overwrite, reset, or reformat unrelated changes.

## Scope Decisions

### In scope

- direct JWT verification inside FastAPI;
- portable environment-based configuration;
- a safe PostgreSQL connection lifecycle for a long-running server;
- Docker images and Docker Compose configuration;
- Caddy or an equivalent HTTPS reverse proxy;
- PostgreSQL on the same server for the first low-traffic phase;
- Redis for job coordination, WebSocket presence, and pub/sub;
- background workers for crawlers, AI cleanup, and image work;
- native FastAPI WebSockets;
- automated off-server database backups;
- an incremental RDS-to-container data migration and rollback plan;
- removal of the expensive AWS infrastructure only after cutover is validated.

### Not in scope for the first refactoring phase

- mainland China hosting or ICP filing;
- replacing Cognito immediately;
- replacing S3/CloudFront immediately;
- changing the mobile or web product behavior;
- introducing Kubernetes;
- multi-server high availability;
- deleting any current AWS resource before a tested cutover and rollback window;
- redesigning the database schema unless a change is required for portability.

The scope above was written for the original phased cutover. Use the current checklist for hosting, authentication, assets, product scope, and retirement.

## Why This Refactoring Is Needed

### Cost

The current system pays for infrastructure designed for a more distributed production workload even while the application has little or no live traffic. The NAT Gateway and RDS instance create meaningful fixed monthly costs. API Gateway, Lambda, DynamoDB, CloudFront, S3, and the surrounding infrastructure also increase the number of services that must be maintained.

A small VPS can host the early-stage API, database, Redis, and workers for a much lower fixed monthly price. The major saving comes from consolidating the architecture, not from choosing one VPS provider over another.

### Portability

The FastAPI application is wrapped by Mangum and currently depends on API Gateway request context for authentication. Database credentials come from Secrets Manager. Realtime delivery depends on API Gateway WebSockets and DynamoDB. These dependencies make the runtime difficult to move.

The refactoring must move cloud-specific behavior behind application boundaries so that the same containers can run on a laptop, Lightsail, Alibaba Cloud Hong Kong, or another Linux server.

### Operational simplicity

Today, one user request or background operation may cross several AWS services. The target system has one public entry point, one API process, one database, one Redis instance, and explicit worker processes. This is easier to inspect, back up, reproduce, and debug.

### Security correctness

The current authentication helper reads claims from:

```python
request.scope["aws.event"]["requestContext"]["authorizer"]["jwt"]["claims"]
```

When the Lambda event is absent, it falls back to a hard-coded local user. If the existing FastAPI application were exposed directly through Uvicorn, protected routes could therefore execute as `local-user` without a valid Cognito token. This must be fixed before the API is run publicly outside API Gateway.

The current database helper also keeps one global Psycopg connection. That pattern was written for Lambda reuse and is not safe as the general connection strategy for concurrent, long-running API requests.

## Verified Current Architecture

The following is based on the current CDK stack and backend source in `LaicaiApi`.

```mermaid
flowchart LR
    Clients["Mobile app / Web app"]
    Cognito["Amazon Cognito"]

    subgraph Gateway["AWS API layer"]
        HttpApi["API Gateway HTTP API"]
        JwtAuth["API Gateway JWT authorizer"]
        WsApi["API Gateway WebSocket API"]
        HelperApis["Crawler / helper REST APIs"]
    end

    subgraph Compute["AWS Lambda"]
        FastApi["FastAPI + Mangum"]
        WsHandlers["WebSocket handlers"]
        Crawlers["Crawler Lambdas"]
        AiWorker["AI data-cleanup Lambda"]
        ImageWorker["Image-resize Lambda"]
    end

    subgraph Data["AWS data services"]
        RDS[("PostgreSQL RDS")]
        MessagingDdb[("DynamoDB: connections")]
        LogsDdb[("DynamoDB: crawler logs")]
        CarsDdb[("DynamoDB: crawler data")]
        S3[("S3 image buckets")]
        Secrets["Secrets Manager"]
    end

    CloudFront["CloudFront"]
    NAT["VPC + NAT Gateway"]

    Clients --> Cognito
    Clients --> HttpApi
    HttpApi --> JwtAuth --> FastApi
    Clients <--> WsApi
    WsApi --> WsHandlers --> MessagingDdb
    FastApi --> RDS
    FastApi --> S3
    FastApi --> MessagingDdb
    FastApi --> WsApi
    HelperApis --> Crawlers
    HelperApis --> AiWorker
    Crawlers --> RDS
    Crawlers --> S3
    Crawlers --> LogsDdb
    Crawlers --> CarsDdb
    AiWorker --> RDS
    S3 --> ImageWorker --> CloudFront
    FastApi --> Secrets
    Crawlers --> Secrets
    Compute --> NAT
```

Important current implementation facts:

- `backend/app/main.py` already defines a conventional FastAPI ASGI application.
- `backend/app/handler.py` adds the Mangum Lambda adapter.
- `backend/app/common/auth.py` depends on the API Gateway event and has the unsafe local-user fallback.
- `backend/app/common/db.py` obtains credentials from Secrets Manager and retains one global connection.
- the web and mobile clients currently send the Cognito ID token as `Authorization: Bearer <token>`;
- profile, showroom, and car images use S3 directly, including presigned uploads;
- messaging stores WebSocket connections in DynamoDB and sends events through the API Gateway Management API;
- crawler Lambdas use PostgreSQL, S3, DynamoDB logging, and Secrets Manager;
- the RDS instance is PostgreSQL 14.12, single-AZ, and starts with 20 GB storage;
- the VPC provisions one NAT Gateway;
- Prisma migrations already exist and should remain the database migration authority unless the project deliberately adopts a replacement.

## Target Architecture

```mermaid
flowchart LR
    Clients["Mobile app / Web app"]
    Cognito["Amazon Cognito — retained initially"]

    subgraph Host["One Linux server running Docker Compose"]
        Proxy["Caddy: TLS + reverse proxy"]
        Api["FastAPI API"]
        Worker["Background worker"]
        Scheduler["Job scheduler"]
        Postgres[("PostgreSQL 14")]
        Redis[("Redis")]
        Backup["Backup job"]
    end

    subgraph ObjectStorage["Replaceable object storage"]
        StorageAdapter["Storage interface"]
        S3["Amazon S3 — phase 1"]
        OSS["Alibaba OSS — optional later"]
    end

    Offsite["Encrypted off-server backups"]
    Sources["External crawler sources"]

    Clients --> Cognito
    Clients --> Proxy --> Api
    Clients <--> Proxy
    Proxy <--> Api
    Api --> Postgres
    Api <--> Redis
    Api --> StorageAdapter
    Scheduler --> Worker
    Redis --> Worker
    Worker --> Postgres
    Worker --> StorageAdapter
    Worker --> Sources
    StorageAdapter --> S3
    StorageAdapter -. "provider switch later" .-> OSS
    Backup --> Postgres
    Backup --> Offsite
```

Only Caddy ports 80 and 443 should be public. PostgreSQL and Redis must remain on an internal Docker network and must never be exposed to the public Internet. SSH should be key-only and restricted by firewall rules where practical.

## Architectural Principles

1. **Keep one application, not two forks.** The FastAPI code should remain usable during migration. If temporary Lambda compatibility is needed, keep Mangum as a thin adapter instead of creating a separate server implementation.
2. **Verify authentication in the application.** Never trust claims merely because they appeared in a request payload or Lambda event.
3. **Make cloud services replaceable at boundaries.** Object storage, secrets, jobs, and realtime connection storage should be accessed through small application interfaces.
4. **Preserve API contracts.** Existing mobile and web paths, payloads, status codes, and authentication behavior should remain stable unless a separately documented fix is necessary.
5. **Migrate incrementally.** Each phase needs tests and a rollback point. Do not combine containerization, data cutover, WebSocket replacement, and AWS deletion in one release.
6. **Backups must leave the server.** A backup stored only on the same disk is not a disaster-recovery backup.
7. **Use pinned, reproducible dependencies.** The current backend requirements file lists only `fastapi` and `mangum`, while the application imports additional libraries supplied by Lambda layers or the environment. The container must declare and pin its complete runtime dependency set.

## Required Implementation Phases

## Phase 0 — Baseline and Safety

Before implementation:

1. Inspect `git status --short` in both repositories.
2. Inventory current environment variables from the CDK constructs without printing secret values.
3. Record current API, WebSocket, Cognito, S3, RDS, and migration dependencies.
4. Run the existing backend tests and record which tests genuinely execute.
5. Add or confirm a simple unauthenticated health endpoint that does not touch PostgreSQL, Redis, Cognito, or S3.
6. Add a separate readiness check that can verify required dependencies when deployed.
7. Confirm the current production database engine and migration history before creating a local database.

Do not deploy or alter AWS resources during this phase.

### Phase 0 exit criteria

- the current behavior and failing tests are documented;
- uncommitted work is preserved;
- a health check can distinguish process health from dependency readiness;
- all required container dependencies are known.

## Phase 1 — Portable Configuration and Authentication

Create one typed settings layer for values such as:

- environment name;
- database URL;
- Redis URL;
- Cognito region, user pool ID, application client ID, and issuer;
- allowed CORS origins;
- S3 region and bucket names;
- public asset base URL;
- AI provider secret or key source;
- logging level;
- explicit test-mode flags.

Settings must come from environment variables or mounted secrets. Do not commit real credentials or production `.env` files.

Replace the API Gateway event-based authentication helper with a FastAPI authentication dependency that:

1. requires an `Authorization: Bearer <JWT>` header on protected routes;
2. downloads and caches the Cognito user pool JWKS;
3. verifies the signature and supported algorithm;
4. verifies expiration, issuer, token use, and the expected application audience/client;
5. accepts the Cognito ID-token contract currently used by the clients;
6. returns normalized claims to the route or service;
7. returns HTTP 401 for missing, malformed, expired, incorrectly issued, or incorrectly signed tokens;
8. never creates a fake user outside explicitly isolated tests.

Tests must cover at least:

- missing token;
- malformed bearer header;
- invalid signature;
- expired token;
- wrong user pool issuer;
- wrong client/audience;
- wrong `token_use`;
- valid ID token;
- JWKS caching and key refresh behavior.

The tests should mock the JWKS boundary and must not depend on live Cognito availability.

### Phase 1 exit criteria

- protected routes cannot run without a verified JWT in both Lambda and direct-ASGI execution;
- no production code path returns `local-user` or test claims;
- the existing mobile and web ID-token contract still works;
- configuration can be supplied without Secrets Manager.

## Phase 2 — PostgreSQL Portability and Connection Safety

Add `DATABASE_URL` support while temporarily retaining the current Secrets Manager source only if it is needed for the transition.

Do not simply place a pool behind the existing `get_db_connection()` function if callers never release leased connections. Choose and implement a complete lifecycle. Recommended options are:

- a request-scoped connection dependency passed into repositories; or
- a repository-level context manager that borrows a connection from a bounded thread-safe pool and always returns it in `finally`.

The final server runtime must not share one global Psycopg connection across concurrent requests.

Preserve explicit transaction behavior. Audit repository methods that commit, roll back, or accept an existing connection before mechanically changing them. Avoid mixing autocommit assumptions with multi-step transactions.

Continue to use the existing Prisma migration history for schema deployment during this refactoring. A one-shot migration service may run `prisma migrate deploy` before the new application version starts. Do not introduce Alembic concurrently unless there is a deliberate migration-authority decision.

Add tests for:

- acquiring and releasing connections;
- rollback after an exception;
- concurrent requests using separate leased connections;
- pool exhaustion behavior;
- startup failure with invalid configuration;
- clean shutdown of the pool.

### Phase 2 exit criteria

- the API works with a local PostgreSQL 14 container through `DATABASE_URL`;
- no request relies on Secrets Manager when portable configuration is selected;
- connections return to a bounded pool;
- transaction-sensitive endpoints retain their behavior;
- migrations run deterministically before application startup.

## Phase 3 — Container Foundation

Create production-oriented container definitions for:

- `api`: FastAPI served by Uvicorn or Gunicorn/Uvicorn workers;
- `postgres`: PostgreSQL 14 initially, matching RDS compatibility;
- `redis`: internal-only Redis with persistence configured according to its role;
- `worker`: the same application image with a worker command;
- `scheduler`: a scheduler command, if scheduling is not handled by the host;
- `caddy`: public TLS termination and reverse proxy;
- `backup`: scheduled PostgreSQL backup and off-server upload;
- `migrate`: a one-shot schema migration job.

Container requirements:

- pinned base-image versions;
- a non-root application user;
- no credentials baked into an image;
- health checks;
- restart policies suitable for a single host;
- named volumes for PostgreSQL and any required Redis persistence;
- internal networks for database and Redis;
- structured logs written to stdout/stderr;
- Docker log rotation on the host;
- graceful shutdown for API and worker processes;
- a `.env.example` containing names and safe examples only;
- separate development overrides if source bind mounts or debugging are needed.

Caddy should be the only public application entry point. Configure the real hostname at deployment time and allow Caddy to manage TLS certificates.

Do not expose PostgreSQL port 5432 or Redis port 6379 on the public host interface.

### Phase 3 exit criteria

- a new developer can start the stack from documented commands;
- migrations complete before the API is considered ready;
- authenticated HTTP endpoints work locally through the reverse proxy;
- restarting containers preserves PostgreSQL data;
- the stack starts without AWS Lambda or API Gateway.

## Phase 4 — Storage Boundary

Introduce an object-storage interface for the behaviors the application actually uses:

- generate upload URL;
- generate or resolve public/read URL;
- get object metadata;
- copy/move object;
- delete object;
- read/write object where server-side processing requires it;
- list objects only where unavoidable.

Implement the existing S3 behavior first. Preserve current object keys and URLs during the initial migration. Do not move all images merely to prove portability.

The interface should allow a later OSS implementation, but do not add Alibaba SDK code until there is a real decision to use it. Avoid leaking names such as `s3_url` further into new domain models; retain existing response fields where client compatibility requires them.

### Phase 4 exit criteria

- application services do not construct S3 clients directly;
- existing uploads and image reads continue to work against S3;
- storage provider selection is configuration-driven;
- no bulk object migration is required for the first server cutover.

## Phase 5 — Background Work

Move crawler, AI cleanup, and image-processing execution from Lambda into explicit worker commands or queued jobs.

Recommended first-server behavior:

- Redis-backed queue or an equivalently small job system;
- one worker by default on a 4 GB server;
- bounded concurrency;
- sequential execution for memory-heavy crawlers;
- explicit job timeouts, retries, and idempotency where possible;
- PostgreSQL job/audit records for durable status;
- Redis only for ephemeral coordination;
- structured logs rather than DynamoDB log polling.

Do not run long crawler work inside API request processes. An API endpoint may enqueue a job and return a job ID, while a status endpoint reads durable status.

The AI provider secret should come from the portable secret/configuration layer. Never include provider keys in job payloads, logs, or repository files.

### Phase 5 exit criteria

- each former Lambda job can be invoked as a local worker command or queued job;
- a failed job does not crash the API;
- job status survives API restarts;
- duplicate delivery does not corrupt data;
- crawler logs no longer require a DynamoDB polling API.

## Phase 6 — Native Realtime Messaging

Replace API Gateway WebSockets and the DynamoDB connection registry with:

- a native FastAPI WebSocket route;
- the existing ticket or JWT authentication semantics, reviewed for the new transport;
- Redis for ephemeral connection presence and pub/sub;
- PostgreSQL as the durable source for messages, conversations, unread state, and transaction context.

The mobile and web WebSocket URL should become environment-configurable. Preserve message payload contracts and reconnect behavior to minimize client changes.

Redis presence data must have expiration and cleanup behavior. A dropped connection or restarted server must not leave a permanent online record.

### Phase 6 exit criteria

- two test users can exchange messages in realtime;
- reconnect and missed-message recovery work;
- persisted messages remain correct after API, Redis, or client restarts;
- API Gateway Management API calls and the DynamoDB connection table are no longer required.

## Phase 7 — First Server Deployment

Deploy the proven Compose stack to a small Alibaba Cloud Hong Kong Linux server. A 2-vCPU/4-GB instance is a reasonable starting point, subject to a load and memory check.

Host setup should include:

- supported Linux distribution with automatic security updates;
- Docker Engine and Compose plugin;
- key-only SSH;
- firewall allowing only SSH from restricted sources where possible, plus public 80/443;
- swap sized conservatively for emergency protection, not normal operation;
- time synchronization;
- disk and memory monitoring;
- external uptime and TLS checks;
- alerting for failed backups and low disk space;
- documented container update and rollback commands.

Use a stable API hostname. Clients should not embed a raw server IP.

### Phase 7 exit criteria

- staging traffic reaches the server through HTTPS;
- no database or Redis port is publicly reachable;
- monitoring and alerts are tested;
- a backup has completed off-server;
- a backup has been restored into a disposable database successfully.

## Phase 8 — Database Migration and Cutover

Use a rehearsed PostgreSQL dump/restore process before the real cutover.

Recommended sequence:

1. Create and verify an RDS snapshot.
2. Record current schema migration state and relevant row counts.
3. Rehearse `pg_dump` and restore into a disposable PostgreSQL 14 container.
4. Run automated and manual smoke tests against the restored copy.
5. Schedule a short write-maintenance window for final migration unless a tested replication strategy is adopted.
6. Stop or disable writes to the old backend.
7. Take the final dump and restore it into the new PostgreSQL container.
8. Run migrations only if the new version requires them.
9. Verify row counts, constraints, sequences, critical user data, recent posts, collections, messages, and image references.
10. Change DNS or endpoint configuration to the new server.
11. Monitor errors, latency, database connections, worker failures, and disk growth.
12. Keep the old application and RDS snapshot available for a 7–14 day rollback window.

Define rollback before cutover. A rollback should restore the old API endpoint and explain how writes made after cutover will be handled. If reverse synchronization is not implemented, set a clear threshold for rolling back before meaningful new writes accumulate.

### Phase 8 exit criteria

- production clients use the new HTTPS endpoint;
- authenticated API, uploads, messaging, and background work pass smoke tests;
- database validation checks pass;
- backups and monitoring remain healthy through the rollback window;
- the owner explicitly approves retirement of old infrastructure.

## Phase 9 — AWS Retirement

AWS removal is a separate, deliberate phase. Do not assume `cdk destroy` removes everything: the RDS resource currently has a retain removal policy, and buckets or snapshots may also remain.

Before deletion:

- export the deployed CloudFormation/CDK resource inventory;
- identify retained resources and deletion policies;
- confirm the rollback window has ended;
- confirm a verified off-server backup and RDS snapshot exist;
- confirm no client uses old HTTP or WebSocket endpoints;
- confirm no scheduled or manual workflow invokes the old Lambdas;
- preserve Cognito and S3 resources still used by the new stack.

Then remove only the resources proven unnecessary, including as applicable:

- NAT Gateway and unused Elastic IP;
- RDS instance after final snapshot approval;
- Lambda functions and layers;
- old API Gateway HTTP/REST/WebSocket APIs;
- DynamoDB tables no longer used;
- CloudFront/image Lambda paths replaced by the new design;
- unused VPC subnets, route tables, security groups, and endpoints;
- obsolete Secrets Manager secrets after credentials are rotated and references are gone.

Track actual AWS billing for at least one full billing period after cleanup.

## Backup and Recovery Requirements

Running PostgreSQL on the application server accepts a single-host failure risk for the early phase. That is only reasonable with disciplined recovery controls.

Minimum requirements:

- nightly encrypted PostgreSQL logical backup;
- backup uploaded to storage outside the VPS;
- retention such as 7 daily, 4 weekly, and 3 monthly copies, adjusted for cost and policy;
- weekly provider snapshot if available;
- checksum or integrity verification after upload;
- alert when a scheduled backup is missing or fails;
- periodic restore drill into a disposable database;
- documented recovery-time and recovery-point expectations;
- database credentials excluded from command history and process arguments where possible.

A server snapshot is not a replacement for a database-aware backup, and a database dump on the same disk is not an off-server backup.

## Security Requirements

- Remove the local-user authentication fallback before public direct-ASGI deployment.
- Verify Cognito JWT signature, issuer, expiration, audience/client, and token use.
- Keep Cognito user pool and client IDs configurable; they are identifiers, not secrets.
- Never commit database passwords, AWS keys, Cognito tokens, refresh tokens, or AI provider keys.
- Restrict CORS to the real web origins in production. The current wildcard configuration should not remain the production default.
- Run the API container as a non-root user.
- Keep PostgreSQL and Redis internal-only.
- Use HTTPS for all public HTTP and WebSocket traffic.
- Apply upload size/type controls and preserve presigned-upload restrictions.
- Avoid logging authorization headers, tokens, message contents, personal addresses, or provider secrets.
- Rate-limit authentication-sensitive and abuse-prone endpoints at the proxy or application layer.
- Rotate credentials after the migration and again after retiring old consumers.

## Compatibility and Testing Matrix

At the end of each meaningful phase, test at least:

| Area | Required checks |
| --- | --- |
| Authentication | valid login, expired token, revoked/invalid token, missing token, refresh then retry, logout |
| Users | bootstrap current user, profile view/edit, avatar upload |
| Cars | browse, filter, details, contributions/corrections, admin actions where applicable |
| Collections | create/update/delete collection state, likes, ownership changes |
| Showroom | list, details, create/edit/delete post, images, likes, comments, selling state |
| Messaging | inbox, direct thread, transaction thread, realtime delivery, reconnect, unread/read state |
| Workers | enqueue, success, retry, failure, duplicate execution, status/log visibility |
| Storage | presigned upload, finalize/move, read URL, delete, missing object behavior |
| Database | migrations, transactions, concurrency, restart persistence, dump/restore |
| Operations | health/readiness, TLS, restart, log rotation, backup alert, low-disk alert |

Test with at least two normal users and one admin user. Run client tests against a non-production restored database before final cutover.

## Suggested File Organization

The exact names may change after inspecting the repository, but the implementation should converge toward boundaries similar to:

```text
LaicaiApi/
  backend/
    app/
      common/
        settings.py
        auth.py
        db.py
      storage/
        base.py
        s3.py
      jobs/
      realtime/
      main.py
      handler.py
    tests/
    Dockerfile
    requirements.txt or pyproject.toml
  deploy/
    compose.yaml
    compose.dev.yaml
    Caddyfile
    env.example
    scripts/
      backup-postgres.sh
      restore-postgres.sh
  prisma/
```

Prefer one application image reused with different commands for API, worker, scheduler, and maintenance tasks. Do not copy credentials or production data into the image build context.

## Recommended First Coding Session

The first implementation session should not attempt the entire migration. Its objective should be a secure, portable FastAPI core.

Recommended task order:

1. Read this document completely.
2. Inspect both repository states and current backend tests.
3. Map every environment variable currently injected by `UserFastApiConstruct` and the worker constructs.
4. Add the typed settings layer and safe example environment file.
5. Replace `backend/app/common/auth.py` with direct Cognito ID-token verification.
6. Add focused authentication tests, including proof that direct Uvicorn execution cannot become `local-user`.
7. Add `DATABASE_URL` support and design the connection lifecycle before changing all repositories.
8. Add the initial API and PostgreSQL containers only after authentication tests pass.
9. Run the existing endpoint smoke tests in both the old Lambda-compatible path and direct ASGI path where practical.
10. Stop and report results before touching production infrastructure.

Do not begin by moving production data. Do not delete the Mangum adapter until the old deployment is retired. Do not change mobile or web request contracts merely to make the container work.

## Definition of Overall Completion

This project is complete when:

- the application runs from a reproducible Compose stack on a Linux server;
- protected routes require directly verified Cognito tokens;
- PostgreSQL uses a bounded, concurrency-safe connection lifecycle;
- migrations, workers, realtime messaging, and object storage work without Lambda, API Gateway, DynamoDB, NAT Gateway, or RDS;
- daily encrypted off-server backups and tested restore procedures exist;
- mobile and web regression tests pass against the new endpoint;
- production cutover completes with a documented rollback window;
- unused AWS resources are explicitly inventoried and removed only after owner approval;
- the resulting stack can be copied to another VPS provider by changing configuration, DNS, and restored data rather than rewriting application code.

## Handoff Prompt for a New Session

The following can be used to begin the implementation in a new session:

> Start with the current decision and rebuild checklist in `/Users/zhuodiao/workplace/malo/docs/portable-server-refactoring-plan.md`. Inspect both `/Users/zhuodiao/workplace/malo` and `/Users/zhuodiao/workplace/LaicaiApi`, including uncommitted changes. Rehearse a local restore from the encrypted dump on PostgreSQL 17, then implement portable settings, direct API authentication for fresh accounts, and a bounded database connection lifecycle. Use the old API and schema as references for the diecast features. Build and test Compose locally before deploying to Alibaba Cloud Hong Kong.
