# Эрдэнэсиин Оргил — Bayannuur produce storefront

Mongolian storefront for **FRESH FRUITS & VEGETABLES DIRECTLY FROM BAYANNUUR**, owner Gan-Ochir. Upgrades the public catalog browsing experience at https://erdenesiinorgil.com. The existing merchant checkout remains at the source site until order, payment, receipt and delivery services are connected.

React + TypeScript + Vite. Responsive catalog, shareable product/filter links, search, category hierarchy, sorting, saved products, accessible product dialogs, and persistent cart. The 55 local optimized product photos originate from this merchant's public catalog.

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

Twenty products have an unresolved category: 19 reference old category IDs `324617` or `324831`, and one has no primary category. Their original IDs are preserved and the storefront groups them under **Бусад бүтээгдэхүүн**. No categories are inferred from product names. No product variants were present at capture time. Unit/pack sizes are not defined by the source and must be confirmed. Published stock is a snapshot, not an inventory reservation. Original sale fields are retained for review; the storefront uses the published base price until sale activation rules are confirmed.

Prices use the source's MNT currency. The cart calculates a preliminary merchandise subtotal and labels unit, availability and delivery confirmation requirements. Cart and favorites contain only product IDs and quantities, stay in the customer's browser, and do not create an order. To update the checked-in photos, download the source `images[0]` URLs and optimize them to `public/images/<id>.webp` (1000px max, quality 84); new/missing images fall back to the public source.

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
