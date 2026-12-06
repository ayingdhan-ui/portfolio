# Supplier Product Feed Processor

An n8n workflow that ingests raw supplier CSV data, normalizes it, applies pricing calculations, and writes clean records to Google Sheets — with invalid rows routed to an error log instead of being dropped.

Built to demonstrate everyday data-transformation patterns in n8n: normalize, validate, flag instead of drop, and re-run safely.

---

## What It Does

```
CSV from supplier
        ↓
   Parse CSV → one item per row (blank lines skipped)
        ↓
   Normalize + Validate + Calculate (per item)
   • SKU:         uppercase, strip spaces (hyphens kept)
   • Description: title case, collapse whitespace
   • Brand:       uppercase trim
   • Price:       cost_usd → PHP → +30% markup → +12% VAT → round up to the next ₱50
   • Errors:      missing/invalid fields → flagged, never dropped
        ↓
   Flag Repeated SKUs
   • same supplier_code + sku twice in one feed → first row kept, repeat flagged
        ↓
   Route: valid   → Inventory sheet (Append or Update, matched on composite_key)
          invalid → Error Log sheet
```

---

## Sample Input → Output

**Input (from `sample-feed.csv`, 16 rows):**

| row | sku_raw | description_raw | brand | cost_usd | qty_on_hand | supplier_code |
|---|---|---|---|---|---|---|
| 1 | ` TC-4028A ` | `hydraulic cylinder seal kit - 4-stage ` | `NIPPON ` | `42.50` | `15` | `NIP` |
| 3 | ` tc-4028a ` | `hydraulic cylinder seal kit - 4-stage` | `NIPPON` | `42.50` | `3` | `NIP` |
| 4 | `GS-779B` | `gear shift cable assy ` | `GATES` | `22.75` | `0` | `GAT` |
| 6 | *(blank)* | `hydraulic pump seal kit` | `PARKER` | *(blank)* | `12` | `PAR` |
| 7 | `XJ-991` | `engine mount rubber isolator` | `LEMFORDER` | `34.80` | `-2` | `LEM` |
| 9 | *(blank row)* | | | | | |

**Output — Inventory sheet (11 valid rows; 3 shown):**

| composite_key | sku | description | brand | qty_on_hand | cost_usd | cost_php | price_php_ex_vat | vat_php | price_php_inc_vat |
|---|---|---|---|---|---|---|---|---|---|
| NIP-TC-4028A | TC-4028A | Hydraulic Cylinder Seal Kit - 4-Stage | NIPPON | 15 | 42.50 | 2,465.00 | 3,204.50 | 384.54 | **3,600** |
| GAT-GS-779B | GS-779B | Gear Shift Cable Assy | GATES | 0 | 22.75 | 1,319.50 | 1,715.35 | 205.84 | **1,950** |
| NIP-TC-4028B | TC-4028B | Hydraulic Cylinder Seal Kit - 5-Stage | NIPPON | 10 | 48.00 | 2,784.00 | 3,619.20 | 434.30 | **4,100** |

**Output — Error Log sheet (3 rows):**

| row_index | composite_key | sku_raw | error_summary |
|---|---|---|---|
| 3 | NIP-TC-4028A | tc-4028a | repeat of row 1 |
| 6 | PAR- | *(blank)* | missing sku_raw; invalid cost_usd: "" |
| 7 | LEM-XJ-991 | XJ-991 | negative qty_on_hand: -2 |

The two blank lines (rows 9 and 14) are skipped by the parser: they hold no data, so there is nothing to log.

---

## Pricing Logic

```
cost_php        = cost_usd × 58.00          (exchange rate — update or fetch from API)
price_ex_vat    = cost_php × 1.30           (30% markup, about 23% gross margin)
vat             = price_ex_vat × 0.12       (12% Philippine VAT)
price_inc_vat   = price_ex_vat + vat
price_final     = ceil(price_inc_vat / 50) × 50   (round UP to the next ₱50)
```

Rounding is always up — never down — to protect margin.

---

## Re-runs and repeated SKUs

`composite_key = supplier_code + '-' + sku` identifies a product.

- **Across runs:** the Inventory step uses n8n's **Append or Update** operation, matched on `composite_key`. Running the workflow again on the same feed updates the existing rows instead of adding them again. This matters for scheduled daily runs where the supplier resends a full catalog.
- **Within one feed:** Append or Update reads the sheet once per run, so if a feed lists the same key twice, both rows would be appended. **Flag Repeated SKUs** runs first: the first row is kept and each repeat goes to the Error Log as `repeat of row N`, for a person to check.
- The Error Log is append-only: each run logs its own errors with `processed_at`.

---

## Setup

### 1. Import the workflow

In n8n: **Workflows → Import from file** → select `workflow.json`.

### 2. Create the Google Sheet

Create a spreadsheet with two tabs:

**Tab: `Inventory`**  
Columns (row 1): `composite_key`, `sku`, `description`, `brand`, `supplier_code`, `qty_on_hand`, `cost_usd`, `cost_php`, `price_php_ex_vat`, `vat_php`, `price_php_inc_vat`, `markup_pct`, `processed_at`, `source`

**Tab: `Error Log`**  
Columns (row 1): `row_index`, `composite_key`, `sku_raw`, `error_summary`, `source`, `processed_at`

### 3. Connect credentials

Open **Sheets: Inventory** and **Sheets: Error Log** and, in each:

- **Credential:** either a Google Sheets OAuth2 credential (Sign in with Google), or a Google service account: set **Authentication** to **Service Account**, pick the credential, and share the spreadsheet with the service account's email as **Editor**. A service account never needs signing in again; an OAuth app left in Google's "Testing" mode stops working every 7 days.
- **Document:** replace `YOUR_SPREADSHEET_ID` with the ID from your sheet's URL (the part between `/d/` and `/edit`), or switch the field to **From list** and pick the sheet.

### 4. Run

Click **Execute workflow** at the bottom of the canvas. Don't use **Publish**: it's only for workflows that start on a schedule, webhook or app event, so for this one n8n answers that it "has no trigger nodes that require publishing".

The sample feed has 16 rows; expect 11 valid → Inventory, 3 invalid → Error Log (one of them the repeated TC-4028A), 2 blank lines skipped by the parser. Run it again: Inventory still has 11 rows, updated in place; the Error Log gets the same 3 rows again with a new `processed_at`.

Tested on n8n 2.47 with a service account: two runs gave exactly that.

### 5. Production: swap the data source

Replace the **Load Feed (sample)** Code node with:
- **HTTP Request** node → GET the CSV from a supplier URL or FTP
- **Gmail Trigger** + **Extract from File** → process CSV email attachments automatically
- **Google Drive** node → fetch a file dropped in a shared supplier folder
- **Webhook** node → let the supplier POST directly to n8n

No other node needs to change.

---

## Limits

- **CSV parsing** splits each line on commas, so a quoted field that contains a comma (`"seal kit, 4-stage"`) would shift the columns. For real feeds, parse with n8n's **Extract from File** node instead of the Parse CSV Code node.
- **Exchange rate** is a fixed 58.00 PHP per USD (see "Live FX rate" below).

---

## Extending to Real Supplier Feeds

| Requirement | How |
|---|---|
| Multiple suppliers, different CSV column names | Add a **Switch** node after Parse → route by `supplier_code` → one Code node per supplier that maps their columns to the standard schema |
| XML feeds | Replace Parse CSV node with an XML parser Code node or the n8n XML node |
| JSON feeds from an API | HTTP Request node returns items directly; skip Parse CSV |
| Live FX rate | Add HTTP Request to `api.exchangerate-api.com` before the Calculate node; pass rate as input |
| Same SKU across runs | Already handled: Append or Update on `composite_key` |
| Slack/Telegram alert on errors | Add Telegram node after Sheets: Error Log with count of bad rows |

---

## Files

```
supplier-feed-processor/
├── workflow.json       — import this into n8n
├── sample-feed.csv     — 16 rows of realistic test data with intentional errors
└── README.md           — this file
```
