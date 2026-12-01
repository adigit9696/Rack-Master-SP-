# Project Context & Architecture Specification: Rack Master v3
**Application Name:** Rack Master (Sarita Pharmacy — Daily Purchase & Rack Location Report System)  
**Powered By:** Oasis Medteck · Pharmacy Intelligence Platform  
**Target Environment:** 100% Offline-First Local Web Application (React 18 + Vite 6) — Compatible with Windows 7+ (Chrome 109 / Edge 109+) and Legacy Hardware (Pentium, 4GB RAM, HDD)  
**Primary Users:** Retail Pharmacy Staff, Dispensers, Inventory Managers, Pharmacists  

---

## 1. Executive Summary & Vision

### 1.1 What is "Rack Master"?
**Rack Master** is a specialized, offline-first pharmacy operations management software designed to automate and accelerate medicine intake, rack identification, and shelf stocking in high-volume retail pharmacies.

In traditional Indian community pharmacies, distributors deliver hundreds of medicine packs daily accompanied by Marg ERP supplier purchase statements (`PURCHASE BY SUPPLER.pdf`) and closing stock statements (`CURENT STOCK.XLS`). Because supplier invoices do not display the pharmacy's physical shelf and rack coordinates, staff members manually guess, memorize, or wander through aisles searching for where each box belongs.

**Rack Master bridges this operational gap.** Staff drop a single daily folder containing the supply invoice PDF and closing stock Excel file into the app. The system:
1. Parses multi-page Marg ERP supplier purchase PDFs (`pdfjs-dist` legacy build) and merges canonical distributor entries (e.g., `AGRAWAL TRADING CORPORATION, PRAYAGRAJ`).
2. Parses closing stock statements (`CURENT STOCK.XLS`) and decodes Marg `Boxes:Loose` ratios (e.g., `8:6`).
3. Normalizes medicine nomenclature and executes a 5-tier matching pipeline against the persistent 5,148+ SKU Master Medicine Catalog stored in browser IndexedDB (`RackMasterDB`).
4. Automatically maps exact shelf coordinates (e.g., `A18`, `A-3`, `BOX 2`, `INJ-01`, `PICHE`, `BAGAL`) while respecting staff rack overrides saved across sessions.
5. Sorts items in **natural alphanumeric rack sequence** so workers walk aisles linearly rather than crisscrossing the store.
6. Provides an interactive **Dashboard** & **Medicine Records** studio with PIN-protected (`2002` default, configurable) inline rack editing, real-time store rack autocomplete, new medicine registration, and audit trails.
7. Generates clean **A4 Print Worksheets** grouped by distributor, where each supplier starts on a fresh A4 page in both the on-screen Print Sheet view and browser Print Preview (`Ctrl+P`) so sheets can be distributed separately to different staff members.

---

## 2. Business Context & Physical Store Operations

### 2.1 The Retail Pharmacy Operational Environment
The software is tailored for retail pharmacies such as **Sarita Pharmacy** (5/1/1 Madhokunj Katra, Prayagraj - 211002):
* **SKU Volume:** 5,000 to 15,000 unique medicines, surgicals, FMCG products, cosmetics, and ayurvedic formulations (5,148 baseline records in `LOCATION Master-List.xlsx`).
* **Daily Inward Shipments:** 100 to 400 distinct line items delivered daily from 5 to 15 pharmaceutical distributors.
* **Store Layout & Hindi Rack Terminology:** Shelf codes combine alphanumeric rack numbering with physical store landmarks:
  * Alphanumeric codes: `A1`, `A2`, `A18`, `B4`, `C10` (modular shelving units).
  * Storage zones: `INJ-01`, `INJECTION-01` (refrigerators or locked injection trays).
  * Group containers: `BOX 2`, `BOX 4`, `BOX 5` (overflow plastic bins for fast-moving generics).
  * Hindi vernacular location markers (ordered after standard alphanumeric racks in `rackSorter.js`):
    * `PICHE` (पीछे) = Back storage room / rear racks.
    * `BAGAL` / `BAGAL ME` (बगल में) = Side counter shelf.
    * `UPAR` (ऊपर) = Topmost shelf (high-reach storage).
    * `NICHE` (नीचे) = Bottom-level cabinet.
    * `AAGYE` (आगे) = Front billing counter shelf.

### 2.2 Staff Pain Points Resolved
| Traditional Manual Flow | "Rack Master v3" Automated Flow |
| :--- | :--- |
| Staff read multi-page Marg ERP invoices and guess shelf boxes manually. | Multi-tier matcher links PDF bills + closing stock + Master Catalog in milliseconds. |
| Staff walk randomly back and forth across aisles searching for racks. | Natural rack sequence sort (`A1` -> `A2` -> `B1` -> `BOX 1` -> `PICHE`) orders items linearly. |
| Supplier lists print back-to-back on the same page, preventing separate staff handouts. | Per-supplier A4 worksheet pagination starts each distributor on a fresh page with its own letterhead and sign-off block. |
| Rack corrections lost across daily uploads or browser restarts. | Persistent IndexedDB `rack_assignments` overlay preserves staff edits and full audit history across future imports. |
| Slow/broken UI on older shop counter PCs (Windows 7, Pentium, 4GB RAM, HDD). | Pure sRGB Tailwind v3 CSS (Chrome 109 compatible), self-hosted offline fonts, and optimized sorting/IO prevent lag and missing colors. |

---

## 3. End-to-End Staff Workflow

```mermaid
flowchart TD
    A[Distributor Delivers Stock Cartons] --> B[Export PURCHASE BY SUPPLER.pdf & CURENT STOCK.XLS from Marg ERP]
    B --> C[Open Rack Master Web App]
    C --> D[Auto-Seed 5,148 Master SKUs into IndexedDB on First Boot]
    D --> E[Drop Single Daily Folder or Select Files in Daily Intake Station]
    E --> F[Simultaneous PDF + Excel Parsing & Date Check]
    F --> G[5-Tier Reconciliation Against Master Catalog & Persistent Racks]
    G --> H[Dashboard: KPI Summary Cards + Per-Supplier Breakdown]
    H --> I[Medicine Records: Review 'To Check' / 'No Match' & Edit Racks with PIN]
    I --> J[Print Sheet Studio: 1 Supplier per A4 Page or Pack No-Split]
    J --> K[Print via Ctrl+P & Distribute Separate Supplier Sheets to Staff]
```

### 3.1 Step-by-Step Task Breakdown
1. **Master Catalog Bootstrap:** On first launch, `App.jsx` automatically seeds `master_catalog` in IndexedDB from `/sample-data/LOCATION Master-List.xlsx` (and migrates any legacy `localStorage` data from `sarita_rack_location_master_v1` if present).
2. **Daily Folder Ingestion:** Staff drag a single daily folder (or pick the two files manually) into `DailyDropzone`. `folderScanner.js` locates both the supply invoice PDF and closing stock Excel file.
3. **Reconciliation & Dashboard Overview:** `DailySummary` shows total inward items, verified locations, fuzzy items (`To Check`), unmatched items (`No Match`), and shelf readiness percentage. `SupplierBreakdown` lists every distributor with per-supplier located ratios, bill counts, item counts, MRP totals, and an expandable inline medicines table with live rack editing.
4. **Catalog & Discrepancy Triage (`Medicine Records`):** Staff search globally (`/` or `Ctrl+K`), filter (`All Master`, `Today's Inward`, `To Check`, `No Match`), sort (`Code` or `Aisle Rack`), unlock **Edit Rack Mode** with the 4-digit PIN (`2002` default), assign racks via keyboard-navigable autocomplete (`RackEditCell`), add missing SKUs (`AddMedicineModal`), or inspect rack change history (`AuditHistoryModal`).
5. **Per-Supplier A4 Printing (`Print Sheet`):** Staff select `All Suppliers` (sorted descending by medicine count — highest first) or a single distributor. In the default **Pack No-Split** mode, suppliers flow continuously from Page 1 right beneath the letterhead using the minimum number of A4 pages without unnecessary blank space, while keeping small suppliers (`<= 5` items) unbroken. An optional **1 Supplier / Page** mode is available when separate staff handouts are needed.
6. **Settings & Recovery:** Staff can re-import `LOCATION Master-List.xlsx`, edit store letterhead details and Admin PIN, export/restore full JSON snapshots, or clear the daily inward cache.

---

## 4. System Architecture & Technical Specifications

### 4.1 Technology Stack
* **Front-End Framework:** React 18.3 + Vite 6.x (`build.target: ['es2020', 'chrome90']`, `cssTarget: 'chrome90'`).
* **Styling Engine:** Tailwind CSS v3.4 (`postcss` + `autoprefixer`) emitting 100% standard sRGB `#hex` and `rgb()`/`rgba()` CSS — zero `oklch()`, `oklab()`, or `color-mix()`, guaranteeing full rendering on **Windows 7 Chrome 109 / Edge 109**.
* **Self-Hosted Offline Typography:** `@fontsource/outfit`, `@fontsource/plus-jakarta-sans` (`latin` + `latin-ext` including `U+20B9` Rupee `₹`), and `@fontsource/jetbrains-mono` (bundled as local `.woff2`/`.woff` assets in `dist/assets/`).
* **Icons & Motion:** `@phosphor-icons/react` (`^2.1.7`) and `motion` (`^12.4.7`) with `prefers-reduced-motion` support.
* **Offline Storage Layer:** IndexedDB (`RackMasterDB` v1) via `idb` (`^8.0.2`).
* **File Parsers:** SheetJS (`xlsx` `^0.18.5`) and Mozilla PDF.js (`pdfjs-dist/legacy/build/pdf.mjs` `^4.10.38`, including built-in `Promise.withResolvers` legacy polyfill).

### 4.2 File & Directory Structure
```
SP - Rack Master-v3/
├── public/
│   ├── favicon.svg
│   └── sample-data/
│       ├── CURENT STOCK.XLS
│       ├── LOCATION Master-List.xlsx
│       └── PURCHASE BY SUPPLER.pdf
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Badge.jsx                # Semantic status pills (Matched, Check, No Match, Confirmed)
│   │   │   ├── Sidebar.jsx              # Clinical forest navigation + mobile drawer + readiness widget
│   │   │   ├── SplashAnimation.jsx      # Lightweight boot splash (1.2s, click/key skip)
│   │   │   ├── Toast.jsx                # Non-blocking clinical notification toast
│   │   │   └── Topbar.jsx               # Store header, date chip, '/' / Ctrl+K search, Upload CTA
│   │   ├── dashboard/
│   │   │   ├── DailyDropzone.jsx        # Folder / dual-file drag-and-drop intake station
│   │   │   ├── DailySummary.jsx         # Hairline-accented KPI cards & shelving readiness meter
│   │   │   └── SupplierBreakdown.jsx    # Distributor bento cards with per-supplier readiness & inline table
│   │   ├── print/
│   │   │   └── A4PrintSheet.jsx         # Per-supplier A4 worksheet studio & Print Preview pagination
│   │   ├── records/
│   │   │   ├── AddMedicineModal.jsx     # Register new SKU to master_catalog
│   │   │   ├── AuditHistoryModal.jsx    # Rack change audit trail timeline
│   │   │   ├── MedicineTable.jsx        # 5,148+ SKU searchable/filterable table (50 rows/page)
│   │   │   ├── PinPromptModal.jsx       # 4-digit PIN security modal with shake animation
│   │   │   └── RackEditCell.jsx         # Inline rack editor with keyboard-navigable autocomplete
│   │   └── settings/
│   │       └── SettingsView.jsx         # Master Excel import, profile/PIN form, JSON backup/restore
│   ├── core/
│   │   ├── matching/
│   │   │   ├── multiTierMatcher.js      # 5-tier reconciliation & matching engine
│   │   │   ├── normalizer.js            # Text normalization, pack stripping & Jaccard tokens
│   │   │   └── rackSorter.js            # Natural alphanumeric + Hindi landmark sorter (cached Intl.Collator)
│   │   ├── parsers/
│   │   │   ├── excelMasterParser.js     # LOCATION Master-List.xlsx parser
│   │   │   ├── excelStockParser.js      # CURENT STOCK.XLS parser & ratio decoder
│   │   │   ├── folderScanner.js         # Recursive folder & file scanner
│   │   │   ├── pdfPurchaseCore.js       # Universal Marg ERP PDF parser core (bill/TAX/EXP/batch)
│   │   │   └── pdfPurchaseParser.js     # Browser PDF.js worker loader & wrapper
│   │   └── storage/
│   │       ├── catalogRepository.js     # IndexedDB master_catalog CRUD
│   │       ├── dailyRepository.js       # IndexedDB daily_imports & app_settings CRUD
│   │       ├── db.js                    # RackMasterDB IndexedDB schema
│   │       └── rackRepository.js        # IndexedDB rack_assignments & audit log store
│   ├── App.jsx                          # Application state, routing & global shortcuts
│   ├── index.css                        # Tailwind v3 entry, design tokens & A4 @media print rules
│   └── main.jsx                         # App bootstrap & self-hosted @fontsource Latin CSS imports
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── Context.md                           # Architecture specification (this file)
├── IMPLEMENTATION_PLAN.md               # Detailed technical & workflow blueprint
└── design.md                            # Frontend design system reference
```

---

## 5. Core Feature & Logic Specifications

### 5.1 Marg ERP PDF Extraction & 5-Tier Matching Pipeline (`pdfPurchaseCore.js`, `multiTierMatcher.js`)
* **Universal Bill & Field Parsing (`pdfPurchaseCore.js`):**
  * Dynamically detects the `ITEM` column X-coordinate boundary and splits both standalone bills (`A025997`, `27*09222`) and 8-character fixed-width merged tokens (`27*09222PUNARNAVASAVA`, `TE014115RANOXIR`, `MH026358DALSTEP`), including punctuation (`*`, `/`, `-`, `.`).
  * Uses right-to-left `TAX`-anchored parsing (`0.00`–`40.00`) to isolate `QTY.` and optional `FREE` quantities, cleanly handles rows with missing `EXP.` or missing `BATCH`, and splits merged `PACKING+BATCH` (`1*100TAB832`) and `BATCH+EXP` (`1F00101112/27`) tokens without polluting `rawDescription`.
* **5-Tier Matching Pipeline (`multiTierMatcher.js`):**
1. **Tier 1 (Exact Match — confidence `1.00`):** Normalized raw PDF description matches normalized master `name`.
2. **Tier 2 (Composite Stock Match — confidence `0.95`):** Matches against composite `DESCRIPTION + PACKING` from `CURENT STOCK.XLS` and resolves into master catalog.
3. **Tier 3 (Pack-Stripped Match — confidence `0.85`):** Strips dosage forms (`TAB`, `CAP`, `SYP`, `INJ`, etc.) and pack multipliers (`1*10TAB`, `100ML`) before lookup.
4. **Tier 4 (Token Jaccard Fuzzy Match — confidence `>= 0.70`):** Flags item as `fuzzy` (`CHECK`) with suggested rack.
5. **Tier 5 (Unmatched Fallback — confidence `0.00`):** Flags item as `unmatched` (`NO MATCH`) and populates `"Please check"` note for manual staff rack assignment.

### 5.2 Print Sheet Studio & `@media print` Pagination (`A4PrintSheet.jsx`)
* **Default Mode (`Pack No-Split` — Continuous Minimum-Page Flow):**
  * Suppliers are sorted descending by medicine count (highest item count first, alphabetical tie-break) and flow continuously right below the letterhead starting on Page 1 with zero blank page gaps.
  * Suppliers with `> 5` items (and the first supplier) use `.supplier-flow-block` (`break-inside: auto`) with `thead { display: table-header-group; }`, `print-supplier-banner { break-after: avoid; }`, and `tr { break-inside: avoid; }`. Tiny suppliers (`<= 5` items after index 0) use `.supplier-compact-block` (`break-inside: avoid`) to stay intact without wasting paper.
  * Full-visibility `table-fixed` table (`Chk`, `Bill`, `Medicine Description & Packing`, `Batch / Exp`, `Qty`, `MRP`, `C.Stock`, `Rack`, `Notes`) with `break-words` wrapping and no `overflow-x-auto` clipping.
* **Optional Mode (`1 Supplier / Page`):**
  * Each distributor renders inside its own `.supplier-sheet` with `.supplier-sheet-break` (`page-break-before: always; break-before: page;`), its own letterhead, and a Pharmacist Sign-Off footer.

---

## 6. UI/UX Design System & Legacy Hardware Optimizations

### 6.1 Clinical Forest Emerald Palette
* **Dark Sidebar & Modal Headers:** `#071E19` (`forest-900`), `#0F352C` (`forest-800`), `#041410` (`forest-950`)
* **Primary Actions & Focus Accent:** `#047857` (`emerald-700`) / `#059669` (`emerald-600`)
* **Canvas & Surfaces:** `#F4F6F5` (`canvas`), `#FFFFFF` (`panel`), `#E2E8F0` (`border`)
* **Semantic Badges:** Verified Emerald (`#ECFDF5` / `#065F46`), Check Amber (`#FFFBEB` / `#92400E`), Unmatched Rose (`#FFF1F2` / `#9F1239`), Info Blue (`#EFF6FF` / `#1E40AF`)

### 6.2 Windows 7, Pentium, 4GB RAM & HDD Optimizations
1. **Chrome 109 CSS Compatibility:** Tailwind CSS v3 emits pure `#hex` / `rgb()` rules (0 `oklch`, 0 `oklab`, 0 `color-mix`), preventing transparent sidebars and invisible buttons on Windows 7 Chrome/Edge 109.
2. **Offline Bundled Typography:** Latin-only `@fontsource` `.woff2`/`.woff` files load directly from local bundle with zero internet dependency.
3. **Chunked Vendor Splitting:** `vite.config.js` splits `vendor-react`, `vendor-xlsx`, and `vendor-pdfjs` for faster initial parse on Pentium CPUs.
4. **Zero Expensive GPU Blur Filters:** Modal scrims and toasts use solid translucent fills rather than `backdrop-blur`, avoiding software-rasterized frame drops.
5. **Reduced Disk & CPU Overhead:** `rackSorter.js` reuses module-level `Intl.Collator` instances; `MedicineTable.jsx` pre-computes numeric sort keys, debounces search (`150ms`), and paginates at `50` rows/page; `App.jsx` updates `storeRacks` incrementally in memory on rack edits instead of scanning all 5,148 IndexedDB objects on HDD.

---

## 7. Summary Data Reference
* **IndexedDB Database:** `RackMasterDB` (v1)
  * `master_catalog` (keyPath: `code`)
  * `rack_assignments` (keyPath: `medicineCode`, retains up to 20 audit log entries per SKU)
  * `daily_imports` (keyPath: `id`, retains daily reconciled sessions)
  * `app_settings` (keyPath: `key` — `store_profile`, `admin_pin` default `'2002'`)
* **Legacy Migration:** Automatically imports `localStorage.getItem('sarita_rack_location_master_v1')` if present on initialization.
