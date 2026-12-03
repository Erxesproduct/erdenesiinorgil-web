# Bayannuur produce storefront

Mongolian storefront for **FRESH FRUITS & VEGETABLES DIRECTLY FROM BAYANNUUR**, owner Gan-Ochir. Upgrades the public catalog browsing experience at https://erdenesiinorgil.com. The existing merchant checkout remains at the source site until order, payment, receipt and delivery services are connected.

React + TypeScript + Vite. Separate Home (`/`), catalog (`/products`) and product (`/products/:id`) pages, header Home/Vegetables/Fruit shortcuts, search, sorting, verified discounts and a persistent cart. The 55 local optimized product photos originate from this merchant's public catalog. Previous query-based links continue to reach the new pages.

## Branding and Home content

The official logo is the image published in the source shop's `logo` field: `https://cdn.zochil.shop/308976e4-cc2a-4251-aee5-191a58e55ddc.png`. It contains **ERDENESIIN ORGIL**. The header uses a compact composition of that image's original mark and lettering; the footer preserves the full original image. The handwritten Mongolian replacement and decorative leaf icon have been removed.

Home uses short Mongolian copy, a sage background, category shortcuts, four discounted products and the merchant's own enabled Home banner (source banner ID `46775`). The separate Zochil platform advertising campaign is excluded. Its source title and image URL are retained in `catalog.broadcasts`. The repeated benefits/phone strip, story and delivery promotional blocks, favorites icons and product icons have been removed. Contact information stays in the footer and cart review.

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm run build
npm run import:catalog
```

## Catalog provenance and review

`src/data/catalog.json` records capture time, upstream shop ID, source page SHA-256 hashes, 55 products and four public category nodes. The read-only importer validates account, currency, pagination, unique IDs and numeric prices. It whitelists public fields and never persists raw upstream shop payloads, payment configuration or tokens. The `data/*-review.csv` files are review worksheets, **not an executed erxes import or a verified erxes template**.

Twenty products have an unresolved import category: 19 reference old category IDs `324617` or `324831`, and one has no primary category. Their original IDs remain in the catalog and import worksheets. For the requested storefront shortcuts, `src/lib/catalog.ts` groups current and legacy vegetable category IDs plus the unassigned parsley record into **Ногоо** (35), current/legacy fruit IDs into **Жимс** (17), and the remaining three machines into **Тоног төхөөрөмж**. This changes presentation only; it does not repair or write erxes categories. No product variants were present at capture time. Unit/pack sizes are not defined by the source and must be confirmed. Published stock is a snapshot, not an inventory reservation.

The importer also reconciles the merchant's public `/saled-products` page: 22 products are currently listed at 1,800 MNT against a 2,000 MNT base price. A sale is eligible only when its ID and both prices match that page; non-finite, zero, negative, higher-than-base, not-yet-active, expired and invalid-date discounts are rejected. Product cards, detail pages, sorting, cart totals and copied selections all use the same `priceFor` function. Original sale fields are retained for review.

Prices use the source's MNT currency. The cart calculates a preliminary merchandise subtotal and labels unit, availability and delivery confirmation requirements. Cart IDs and quantities stay in the customer's browser and do not create an order. To update the checked-in photos, download the source `images[0]` URLs and optimize them to `public/images/<id>.webp` (1000px max, quality 84); new/missing images fall back to the public source.

## Repository workflow

GitHub API confirmed the new repository's default branch was `main` before creating `cc/lead-zochil-erdenesiinorgil-com-20261203`. Task work is committed in plan order with one numbered commit per task. No merchant secrets belong in Git, the static client bundle, or public deployment metadata.

## Manual steps

### [1.1] Review and import catalog

- **Admin path:** Settings → Products (`/settings/products`); use the tenant's Categories control and its supported import UI. The precise category/import path must be checked in the actual tenant.
- Obtain the instance URL and the existing credential environment variable **names**, then configure their values securely on the server. None were supplied; do not invent variable names or use GitHub/Vercel tokens as erxes credentials.
- Review `data/categories-review.csv` and `data/products-review.csv` with Gan-Ochir. Confirm units/pack sizes, tax treatment, stable SKU mapping, active prices and stock. Resolve the 20 category issues in `catalog.json` before import.
- Download the real tenant's import template, map fields, create parents before children, import a small sample, then import the remainder. Reconcile accepted/rejected counts and retry by stable merchant SKU to prevent duplicates. No erxes data has been changed by this repository.

### [1.2] QPay merchant configuration

- **Admin path:** Payment → Payment methods → Add/Edit → QPay (`/payment/settings/methods`); Payment → Invoices (`/payment/invoices`). Paths are verified against the supplied erxes 3.0 source; confirm tenant version and permissions.
- Register the merchant's own QPay account, settlement details and invoice code in protected erxes admin controls. Confirm the supported test environment and callback contract. GitHub/Vercel access is not merchant payment access.
- Once the actual erxes endpoint, credential variable names and API contract exist, connect a server that calculates authoritative totals and creates invoices idempotently. Verify the paid state with the provider server-side; reject mismatched totals, expired invoices and repeated fulfillment.
- Test unpaid, paid, expired, failed and duplicated callback cases. Keep only non-secret test references.
- Current checkout offers cart review, a copyable selection and merchant contact. QPay is disabled. No payment, bank details, QR or order confirmation is fabricated. Activating a visual switch alone is insufficient to enable payment.

### [1.3] eBarimt merchant setup

- **Admin path:** Mongolian → eBarimt (`/mongolian/settings/ebarimt`); Mongolian → Put response (`/mongolian/put-response`). Confirm labels and permissions against the actual tenant.
- Register and configure the merchant tax identity, branch, district, VAT classifications and supported PosAPI/receipt service endpoint. PosAPI installation, registration, printer setup and operator training are manual operational work.
- Configure protected receipt service credentials through the merchant's admin. Issue a fiscal receipt only for the correct order state with authoritative tax totals and an accepted provider response. Deduplicate receipt requests by order/payment ID and test retries, rejected receipts, cancellations and refunds.
- Validate individual and business receipts against the real contract before collecting buyer TIN/name. The disconnected preview collects no tax identity and produces no fiscal QR, receipt number or invented tax calculations.
- Current review explicitly reports that eBarimt is disconnected and no receipt is issued. This task remains manual and unperformed in erxes.

### [1.4] Delivery zones, fees and order statuses

- **Admin paths:** Sales → POS settings → selected POS → Delivery (`/sales/settings/pos`); Sales → Deals settings (`/sales/settings/deals`). The local source's Delivery form exposes pipeline/stage, map field, assignees/watchers and delivery product; it does not demonstrate a geographic tariff engine. Confirm the actual tenant's controls before implementing zone rules.
- The public source lists one option titled **Өмнөговь аймаг**, covering Өмнөговь, Ханбогд and Цагаан хад, with published fee `0.00` and no threshold. This is retained in `catalog.json` as evidence only, not treated as an approved free-delivery policy. No fee is added to the merchandise subtotal; checkout explicitly says delivery is unquoted and excluded.
- Gan-Ochir must confirm boundaries, exclusions, fees, minimums/free thresholds, weight or chilled handling, delivery windows and pickup availability. Configure the approved delivery service products and supported POS/zone controls in admin; test inside, outside and boundary addresses and both sides of any threshold.
- Agree and configure order stages through admin. Suggested stages for review: new → awaiting payment → paid → preparing → out for delivery → delivered; cancellation/refund branches must follow the actual service contract. These are proposals, not configured tenant statuses.
- Only a server-confirmed payment may move an order to paid/fulfillment. Test repeated events, failed payment, cancellations and refunds without duplicate orders or stock changes. The current website has no order creation or tracking and shows no invented order timeline.

### [1.5] Cart-to-receipt acceptance

- **Customer path:** product → cart → review → merchant-supported payment → accepted fiscal receipt. Current local verification ends at cart review because the merchant services are not connected.
- **Admin paths for the eventual live test:** Payment → Invoices (`/payment/invoices`); Sales → POS (`/sales/pos`); Mongolian → Put response (`/mongolian/put-response`).
- Complete the approved catalog import, merchant payment/receipt setup and delivery policy first. Connect the actual authenticated server-side order/inventory APIs using the existing variable names supplied by the tenant administrator.
- Agree a test SKU, quantity, unit, stock, tax, zone/fee and expected total. Use supported merchant test services when available. Record order, invoice and accepted fiscal receipt references without credentials or customer information; reconcile totals, stock and order stage.
- Verify unpaid/expired/failed payments never fulfill an order, repeated callbacks/retries never duplicate orders or receipts, rejected receipts are recoverable, and cancellation/refund/cleanup preserves the audit trail.
- **Verified locally:** lint, typecheck and production build pass; seven catalog/cart data tests and 26 desktop/mobile browser tests pass. Checks cover official branding, real sales/banner content, compact header, separate Home/catalog/product routes, category shortcuts, direct links/refresh/browser Back, all 55 photos/products, overflow, search/reset, numeric sale-price sorting, expired/invalid discount rejection, cart focus/quantity/stock/persistence, discounted totals/clipboard, corrupt storage, mobile navigation and cart review with disabled QPay/no receipt/no payment or order mutations.
- **Blocked:** a successful paid order and accepted fiscal receipt cannot be claimed without erxes instance access, merchant services and the approved delivery/tax policy. No test order was submitted to the old live store.

## Vercel Git connection

Project creation succeeded, but Vercel refused Git repository linking with: “You need to add a Login Connection to your GitHub account first.” This preview is deployed directly from the clean committed source, with the commit SHA recorded in deployment metadata.

**Manual path:** Vercel → Account Settings → Authentication → Login Connections → GitHub; then Project → Settings → Git → Connect Git Repository → `Erxesproduct/erdenesiinorgil-web`. Check actual account labels. This is required for automatic future deployments on push.

## Task status

| Task | Status | Outcome / remaining work |
| --- | --- | --- |
| 1.1 | manual | Website snapshot imported: 55 products, four category nodes and all product photos. erxes import needs tenant access, units/prices approval and 20 category mappings. |
| 1.2 | manual | Checkout review works; merchant QPay registration/admin configuration and server integration are not performed. |
| 1.3 | manual | Receipt availability is explicit; merchant tax/PosAPI setup and accepted receipt integration are not performed. |
| 1.4 | manual | Published delivery coverage is shown; approved zone fees, tenant controls and order stages are not configured. |
| 1.5 | blocked | Frontend cart-to-review checks pass; live cart-to-payment-to-fiscal-receipt acceptance awaits tasks 1.1–1.4 and erxes credentials. |

Run `npm test` for catalog/cart data checks and `npm run test:e2e` for browser checks. The browser suite uses installed Google Chrome via Playwright's `chrome` channel (`npx playwright install chrome` on a machine without Chrome).
