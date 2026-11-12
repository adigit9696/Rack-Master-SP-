# Project Context & Architecture Specification: Rack Master
**Application Name:** Rack Master (Sarita Pharmacy — Daily Purchase & Rack Location Report System)  
**Powered By:** Oasis Medtek · Pharmacy Intelligence Platform  
**Target Environment:** Offline Desktop Application (Electron) & Browser-Compatible Local Web App  
**Primary Users:** Retail Pharmacy Staff, Dispensers, Inventory Managers, Pharmacists  

---

## 1. Executive Summary & Vision

### 1.1 What is "Rack Master"?
**Rack Master** is a specialized, offline-first pharmacy operations management software designed to automate and accelerate medicine intake, rack identification, and shelf stocking in high-volume retail pharmacies. 

In traditional Indian community pharmacies, distributors deliver hundreds of medicine packs daily accompanied by invoices or closing stock statements generated from ERP systems (most prominently **Marg ERP**). Because ERP invoices do not display the pharmacy's physical shelf and rack positions, staff members manually guess, memorize, or wander through aisles searching for where each box belongs.

**Rack Master bridges this operational gap.** Staff drop their daily Marg ERP Excel statement into the app. The system:
1. Strips out all non-purchased inventory (zero-purchase or stock-only items).
2. Normalizes medicine nomenclature and executes a multi-tiered fuzzy matching algorithm against the store's Master Medicine Catalog (5,000+ items).
3. Automatically maps exact rack locations (e.g., `A18`, `A-3`, `BOX 2`, `INJ-01`, `PICHE`, `BAGAL`).
4. Sorts items in **physical rack sequence** so workers can walk through aisles linearly rather than crisscrossing the shop.
5. Provides an interactive review dashboard to resolve unmatched or ambiguous items.
6. Generates pixel-perfect, multi-page paginated **A4 printouts** and **PDF reports** complete with store letterhead, closing balance notes, and a pharmacist verification signature block.
7. Houses a password-protected **Rack Location Master** management studio for updating and auditing shelf coordinates for thousands of products.

---

## 2. Business Context & Physical Store Operations

### 2.1 The Retail Pharmacy Operational Environment
The software is tailored for retail pharmacies such as **Sarita Pharmacy** (Katra, Prayagraj). In retail pharmacies:
* **SKU Volume:** 5,000 to 15,000 unique medicines, surgicals, FMCG products, cosmetics, and ayurvedic formulations.
* **Daily Inward Shipments:** 100 to 400 distinct line items delivered daily from 5 to 15 pharmaceutical distributors.
* **Store Layout & Hindi Rack Terminology:** Shelf codes combine alphanumeric rack numbering with physical store landmarks:
  * Alphanumeric codes: `A1`, `A2`, `A18`, `B4`, `C10` (modular shelving units).
  * Storage zones: `INJ-01`, `INJECTION-01` (refrigerators or locked injection trays).
  * Group containers: `BOX 2`, `BOX 4`, `BOX 5` (overflow plastic bins for fast-moving generics).
  * Hindi vernacular location markers:
    * `PICHE` (पीछे) = Back storage room / rear racks.
    * `BAGAL` / `BAGAL ME` (बगल में) = Side counter shelf.
    * `UPAR` (ऊपर) = Topmost shelf (high-reach storage).
    * `NICHE` (नीचे) = Bottom-level cabinet.
    * `AAGYE` (आगे) = Front billing counter shelf.

### 2.2 Staff Pain Points Resolved
| Traditional Manual Flow | "Rack Master" Automated Flow |
| :--- | :--- |
| Staff read 30-page Marg ERP reports containing thousands of unsold items mixed with new purchases. | System auto-filters strictly items where `Purchase Qty > 0`, reducing 5,000 rows to 100-250 items in under 200ms. |
| Staff guess where new or unfamiliar medicines belong, leading to misplaced stock and lost sales. | Multi-tier algorithm matches brand names and variants to physical rack locations automatically. |
| Staff walk randomly back and forth across aisles searching for racks. | One-tap "Natural Rack Sequence" sort orders items linearly (`A1` → `A2` → `B1` → `C1` → `BOX 1`), streamlining shelving. |
| Incomplete stock records when staff change shifts or lose loose paper bills. | Auto-persists work to `localStorage`; resume unfinished sessions seamlessly next morning. |
| Manual rack changes not communicated across staff. | Password-protected Rack Master editor allows updating coordinates with live auto-save across the app. |

---

## 3. End-to-End Staff Workflow

```mermaid
flowchart TD
    A[Distributor Delivers Stock Cartons] --> B[Staff Generates Daily Stock Report in Marg ERP]
    B --> C[Export Excel File .xls/.xlsx from Marg ERP]
    C --> D[Launch Rack Master Desktop App]
    D --> E{Resume Card Detected?}
    E -- Yes: Previous Unfinished Work --> F[Click 'Continue Work' or 'Discard']
    E -- No: Fresh Day --> G[Drag & Drop Marg Excel File into Dropzone]
    G --> H[File Parsing & Zero-Purchase Stripping]
    H --> I[Intelligent Multi-Tier Master List Matching]
    I --> J[Display KPI Stat Cards & Interactive Table]
    J --> K[Staff Filters: 'To Check' / 'No Match']
    K --> L[Verify or Input Rack with Live Autocomplete]
    L --> M[One-Click Natural Rack Sequence Sorting]
    M --> N{Output Channel}
    N --> O[In-App Print Preview Studio -> Print A4 Hardcopy]
    N --> P[Export Clean Excel with Racks & Notes]
    N --> Q[Save as Native A4 PDF]
    O --> R[Staff Shelves Medicines Sequentially Across Aisles]
    R --> S[Pharmacist Signs Verification Block on Page Footer]
```

### 3.1 Step-by-Step Task Breakdown
1. **File Ingestion:** Staff drag the Marg Excel file onto the dropzone (or click to browse).
2. **Automated Auditing:** Within fractions of a second, the app parses the sheet, discovers the date range, identifies purchase lines, strips zero-purchase entries, and runs the matching algorithm.
3. **Triaging Ambiguities:**
   * Staff switch to the **"To Check"** tab (marked with an amber warning badge). They review fuzzy matches and click **"✓ Confirm"** or type a different rack.
   * Staff switch to the **"No Match"** tab (red badge) for new drugs not yet in the master catalog. They type the rack code directly into the input cell; the app provides real-time autocomplete suggestions based on other medicines in that rack.
4. **Alphanumeric Sequencing:** Staff click **"Sort by Location (Rack Sequence)"**. The table reorders numerically and alphabetically by rack (`A1`, `A2`, `A10`, `B1`, etc.).
5. **Physical Stock Shelving:** Staff click **"Save as PDF"** or **"Print"**. The paginated A4 printout has checkboxes, medicine names, purchase quantity, closing stock, rack location, and staff notes.
6. **Master Catalog Maintenance:** When staff reorganize racks or add new inventory, authorized staff click the Hamburger Menu → **"Rack Location History"**, enter PIN `1234`, search the medicine, and update rack or company fields directly.

---

## 4. System Architecture & Technical Specifications

### 4.1 Technology Stack
* **Desktop Shell:** Electron 22.x (`x64`, Windows NSIS target).
* **Front-End Core:** Pure Vanilla JavaScript (ES6+), HTML5, Vanilla CSS3 (Single-Page App inside `index.html`). Zero external JS frameworks (no React/Vue/Angular), guaranteeing instant startup and minimal RAM footprint.
* **Spreadsheet Parsing & Generation:** SheetJS (`xlsx.full.min.js` v0.18.5) packaged locally in `./assets/` for 100% offline functionality.
* **Storage Layer:** Browser `localStorage` with JSON serialization (isolated per report date and master directory).
* **Typography:** Modern Google Fonts loaded via CSS (`Outfit` for headings, `Plus Jakarta Sans` for UI copy, `JetBrains Mono` for rack codes and counts).
* **Packaging & Distribution:** `electron-builder` producing single-installer NSIS executable (`Sarita-Pharmacy-Setup-1.0.0.exe`).

### 4.2 File & Directory Structure
```
SP - Daily Stock Report/
├── assets/
│   ├── icon.ico                  # 256x256 Windows application icon
│   ├── icon.png                  # PNG raster icon
│   ├── logo.png                  # Pharmacy brand letterhead logo
│   └── xlsx.full.min.js          # Standalone SheetJS offline bundle
├── dist/                         # electron-builder output directory
├── LOCATION Master-List.xlsx     # Source master spreadsheet (5,148 medicines)
├── location_master_data.js       # Auto-generated JSON bundle of master medicines
├── master_data.js                # Lightweight name/rack master dataset
├── main.js                       # Electron main process & IPC handlers
├── preload.js                    # Secure context bridge exposing savePDF()
├── build_location_master.js      # Build utility converting Excel -> JS array
├── build_app.js                  # Builder script bundling HTML + Master data
├── prepare_index.js              # Script replacing CDN scripts with local assets
├── package.json                  # Dependencies, build metadata & NSIS settings
├── index.html                    # The complete single-file application
└── Context.md                    # System architecture documentation (this file)
```

---

## 5. Deep-Dive Feature Specifications & Logic

### 5.1 Marg ERP Excel Ingestion & Parsing Engine
Marg ERP exports daily stock activity statements with varying header lines, disclaimers, and mixed columns. The parser in `processRows(rows)` handles all variations:

#### Date Extraction (`extractDate`)
* Inspects the first 8 rows of the spreadsheet.
* Searches for date ranges using regex: `/(\d{1,2}\/\d{1,2}\/\d{4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})/`. If start and end dates are identical, returns single date; otherwise returns range (e.g., `01/10/2026 - 01/10/2026` → `01/10/2026`).
* Searches for single dates: `/(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})/`.
* Falls back gracefully to system date (`new Date().toLocaleDateString('en-IN')`).

#### Dynamic Column Discovery
* Loops through rows to locate the header row by searching for `DESCRIPTION`, `PARTICULARS`, `ITEM NAME`, or substrings containing `DESCRIPT`.
* Identifies the **Purchase / Inward Column**: Looks for column headers containing `PURCHASE`, `IN`, or matching `QTY`.
* Identifies the **Closing Stock Column**: Looks for column headers containing `C.STOCK`, `CLOSING`, `CSTOCK`, or `BALANCE`.
* Graceful validation: If no `DESCRIPTION` column is located, halts loader, reveals empty state, and prompts user via toast notification.

#### Row Iteration & Break Triggers
* Starts below the header row.
* Terminates scanning when reading footer summary rows: descriptions matching `TOTAL`, `GRAND TOTAL`, or `VALUE`.
* Ignores header noise lines containing `MARG ERP` or `CLOSING STOCK STATEMENT`.

#### Zero-Purchase Filter (`hasPurchase`)
In a pharmacy inventory statement with 5,000 rows, only medicines purchased that day must be listed.
* Evaluates purchase cell content:
  * Returns `false` if null, undefined, empty, `-`, or `"0"`.
  * Handles Marg ERP loose-pack ratio syntax: `/^(-?\d+)\s*:\s*(-?\d+)$/` (where `0:0` means zero boxes and zero loose tablets; returns `false`).
  * Parses numeric floats (stripping commas): `num !== 0`.
  * Drops any non-purchased inventory lines automatically.

---

### 5.2 Intelligent Multi-Tier Matching Engine
Medicine names in distributor invoices rarely match the pharmacy catalog verbatim (e.g., `AB FLO CAP 1*15CAP` vs `AB-FLO 100MG CAP` vs `AB FLO CAPSULE`). The matching engine uses a 4-tier pipeline:

```
[Raw Medicine Name from Marg Bill]
               │
               ▼
   [Normalization & Cleaning]
   - Convert to uppercase
   - Strip non-alphanumeric symbols -> spaces
   - Condense whitespace
               │
   ┌───────────┴───────────┐
   ▼                       ▼
[Tier 1: Exact Match]   [Normalize String]
   │ (Found in exactMap?)
   ├─► YES ──► Check Rack? ──► [MATCHED / UNMATCHED]
   │
   ▼ NO
[Tier 2: Pack-Stripped Match]
   - Strip dosage forms: TAB, CAP, SYP, INJ, GEL, OINT, etc.
   - Strip pack multipliers: 1*10TAB, 10 10 TAB, 100ML
   │ (Found in strippedMap?)
   ├─► YES ──► Check Rack? ──► [MATCHED / UNMATCHED]
   │
   ▼ NO
[Tier 3: Collapsed Match]
   - Remove ALL whitespace entirely
   │ (Found in collapsedMap?)
   ├─► YES ──► Check Rack? ──► [MATCHED / UNMATCHED]
   │
   ▼ NO
[Tier 4: Token Jaccard Similarity Fuzzy Match]
   - Compare word tokens against pre-indexed master keys
   - Score = (Tokens Intersection) / (Tokens Union)
   - Highest Score >= 0.55?
   ├─► YES ──► [FUZZY / CHECK] (Shows suggested rack + '✓ Confirm' button)
   │
   ▼ NO
[Tier 5: Fallback]
   └─► [UNMATCHED / NO MATCH] (Rack left empty for manual staff entry)
```

#### Normalization Functions
* `normalize(s)`: `(s||'').toString().toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim().replace(/\s+/g,' ')`
* `stripPack(normed)`: Strips pack sizes and forms:
  * Strips: `/\d+\s*\*\s*\d+\s*[A-Z]*$/g`
  * Strips: `/\d+\s+\d+\s*[A-Z]*$/g`
  * Strips dosage forms: `\b(TAB|CAP|SYP|SYRUP|INJ|GEL|OINT|DROPS|SUSP|RESPULES|KIT|SACHET|SOAP|CREAM|LOTION|POWDER)\b`
* `collapse(s)`: `s.replace(/\s+/g, '')`
* `tokenScore(a, b)`: Computes Jaccard index between unique word tokens:
  $$\text{Score} = \frac{|A \cap B|}{|A \cup B|}$$

#### Match Statuses & Visual Identifiers
| Status Code | Badge Label | Badge Style | Operational Meaning | Staff Action |
| :--- | :--- | :--- | :--- | :--- |
| `matched` | *(None / Clean)* | Normal text | Exact or clean master match with known rack | Ready for shelving |
| `fuzzy` | `CHECK` | Amber pill (`#FEF3C7` bg, `#92400E` text) | Approximate match (token score $\ge 0.55$) | Verify and click "✓ Confirm" or edit |
| `unmatched` | `NO MATCH` | Red pill (`#FFE4E6` bg, `#9F1239` text) | Drug not found in master catalog | Type rack in cell; auto-suggestions aid entry |
| `resolved` | `✓ SET` | Emerald pill (`#ECFDF5` bg, `#065F46` text) | Staff confirmed suggested rack or manually entered rack | Marked as completed |

---

### 5.3 Live Table Features & Staff Interactions

#### 1. Metric Dashboard & Stat Cards
Displays four animated metric cards powered by `requestAnimationFrame` cubic easing (`1 - (1-p)^3`):
* **Purchased Items (`statTotalNum`):** Total count of inward items with purchase quantity > 0.
* **Rack Matched (`statMatchedNum`):** Count of items verified with an existing rack location.
* **To Check (`statToCheckNum`):** Count of items flagged with ambiguous/fuzzy match.
* **No Match (`statNoMatchNum`):** Count of items missing from the master list.

#### 2. Strict Progress Bar Calculation
The progress bar calculates genuine physical readiness:
$$\text{Progress \%} = \frac{\text{Items with Verified / Non-Fuzzy Rack}}{\text{Total Purchased Items}} \times 100$$
Updates live whenever a staff member confirms a location, inputs a new rack, or resolves an unmatched line.

#### 3. Filter Tabs Toolbar
Tab counters update dynamically:
* **All Items:** Complete purchase list.
* **To Check:** Filtered strictly to `dataset.status === 'fuzzy'`.
* **No Match:** Filtered strictly to `dataset.status === 'unmatched'`.
* **Located:** Filtered to verified items (`matched` or `resolved`).

#### 4. Natural Alphanumeric Rack Sequence Sorting
Sorting strings like `A1`, `A10`, `A2` normally results in `A1`, `A10`, `A2`. Rack Master implements standard natural collation:
```javascript
function naturalCompare(a, b) {
  if (!a && !b) return 0;
  if (!a) return 1;  // Unassigned racks sort to the bottom
  if (!b) return -1;
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}
```
* **Toggle Modes:** Staff click `#sortBtn` to toggle between:
  1. `Sorted by Location (Rack Sequence)` — orders items for walking aisles.
  2. `Default Order (Marg Bill Sequence)` — original order matching distributor invoice.

#### 5. Live Search & Highlight Navigation
* Typing in `#searchInput` live-filters table rows matching medicine name or rack code.
* Dropdown autocomplete shows top 10 matching medicines with purchase quantities and rack numbers.
* Clicking an autocomplete item:
  * Automatically applies filter.
  * Scrolls smoothly to the specific row (`scrollIntoView({ behavior: 'smooth', block: 'center' })`).
  * Highlights row with an emerald green glow (`2px solid var(--brand-emerald)`) that gently fades after 2 seconds.

#### 6. Inline Location Input & Real-Time Rack Autocomplete
* Every rack cell contains an editable `<input class="loc-input">`.
* Typing inside the cell queries `buildSuggestions(query)` across the master catalog and pops up a suggestion overlay showing matching medicine names and their corresponding racks.
* Selecting a suggestion instantly sets the rack, converts status to `resolved`, updates counts, and saves state.

#### 7. Inline Notes & Comments
* An editable text cell allows staff to add operational comments (e.g., `"Keep in Fridge"`, `"Short Expiry 08/26"`, `"Damaged Outer Box"`, `"Return to Distributor"`).
* Included in Excel exports and printed A4 reports.

---

### 5.4 Auto-Save & Session Resume Engine
Pharmacy environments frequently suffer power interruptions, browser closes, or shift handovers. 

#### Local Storage Data Schema
* **Key Format:** `sarita_report_v2_<REPORT_DATE>` (e.g., `sarita_report_v2_13/10/2026`)
* **Pointer Key:** `sarita_last_session_key`
```json
{
  "reportDate": "13/10/2026",
  "totalScanned": 5120,
  "savedAt": 1791910800000,
  "savedAtFormatted": "13 Oct 2026, 10:30 pm",
  "items": [
    {
      "name": "AUGMENTIN 625 MG TAB 1*10TAB",
      "purchase": "50",
      "close": "120",
      "location": "A7",
      "notes": "Batch 2984",
      "status": "matched"
    }
  ]
}
```

#### Session Resume Card (`#resumeCard`)
* On app initialization or when returning to the upload screen via **"Change File (ESC)"**, the app checks `sarita_last_session_key`.
* If a session exists, a banner card appears on the upload screen:
  * Displays: `🕒 Saved Session Available · Report Date: 13/10/2026 · Uploaded on 13 Oct 2026, 10:30 pm · 184 items (172 located)`.
  * **"Continue Work →"**: Restores report state, table rows, user edits, notes, and statuses instantly.
  * **"Clear / Discard"**: Deletes the cached session from `localStorage`.

---

### 5.5 In-App Print Preview Studio Engine
Standard browser printing often causes clipped tables, broken rows across page margins, or missing headers. Rack Master contains a dedicated **Print Preview Studio Modal**.

#### Sheet Pagination Algorithm
Calculates exact row splits based on A4 physical page proportions:
* **Page 1 (`ROWS_PER_PAGE_FIRST = 26`):** Fewer rows to accommodate the store letterhead, metadata box, and divider.
* **Subsequent Pages (`ROWS_PER_PAGE_SUBSEQUENT = 30`):** Full table capacity.

#### Virtual A4 Sheet Component
Renders individual `.print-sheet` elements into a scrollable gray workspace (`#printViewport`):
1. **Store Letterhead:**
   * Pharmacy Name: `"SARITA PHARMACY"`
   * Address: `"5/1/1 Madhokunj Katra, Prayagraj - 211002"`
   * Meta Grid: Report Date, Purchased Items count, Scanned Lines count.
2. **Fixed Column Table:**
   * Colgroup: `#` (5%), `Medicine Name` (35%), `Purchase Qty` (11%), `Closing Stock` (11%), `Location` (16%), `Notes / Comments` (22%).
3. **Running Footer:**
   * Left: `"Oasis Medtek Pharmacy Suite · Page X of Y"`
   * Right (Last Page Only): `"Pharmacist Signature: __________________"`

#### Print Control Sidebar
Allows setting print parameters before delegating to `window.print()`:
* Destination, Page selection, Copies count, Layout (Portrait).
* Actions: **"Print"** and **"Cancel"**.

---

### 5.6 Native PDF & Excel Export

#### 1. Electron Native PDF Export (`save-pdf`)
* Triggered from Hamburger Menu → **"Save as PDF"**.
* Calls `electronAPI.savePDF()` through the preload bridge.
* IPC handler invokes `mainWindow.webContents.printToPDF`:
  ```javascript
  {
    landscape: false,
    marginsType: 0,
    printBackground: true,
    pageSize: 'A4',
    printSelectionOnly: false,
    preferCSSPageSize: true
  }
  ```
* Displays OS native file save dialog with default filename: `Sarita-Pharmacy-Report-YYYY-MM-DD.pdf`.

#### 2. Clean Excel Export (`exportToExcel`)
* Uses SheetJS to generate a clean, formatted `.xlsx` workbook containing:
  `#`, `Medicine Name`, `Purchase Qty`, `Closing Stock`, `Rack Location`, `Notes / Comments`, `Status`.
* Automatically triggers browser/app download: `sarita-purchase-report-YYYY-MM-DD.xlsx`.

---

### 5.7 Password-Protected Rack Location Master (RLH)

The system includes a master rack database management tool accessible via Hamburger Menu → **"Rack Location History"**.

#### 1. PIN Security Gate
* Modal prompt: **"🔒 Authentication Required"**.
* Protected by master PIN: `1234` (`RLH_PASSWORD`).
* Auto-submits as soon as 4 digits are entered.
* Wrong PIN triggers an error shake animation and toast alert.

#### 2. High-Performance Virtualized / Chunked Rendering
The master database contains **5,148+ medicines**. Rendering 5,000 table rows at once freezes low-spec hardware. Rack Master uses chunked animation frame rendering:
```javascript
const CHUNK = 100;
let pos = 0;
function renderChunk() {
  const fragment = document.createDocumentFragment();
  const end = Math.min(pos + CHUNK, filtered.length);
  for (let j = pos; j < end; j++) {
    // build row
  }
  rlhTableBody.appendChild(fragment);
  pos = end;
  if (pos < filtered.length) requestAnimationFrame(renderChunk);
}
```
* Renders 100 rows per animation frame (16ms), ensuring a completely responsive 60 FPS UI while populating 5,000+ entries.

#### 3. Real-Time Master Search & Autocomplete
* Live search filters across Medicine Name, Rack Code, or Pharmaceutical Company.
* Top 10 autocomplete dropdown displays medicine name, highlighted rack badge, and manufacturer.
* Selecting an item scrolls smoothly to that medicine in the master table.

#### 4. Inline Master Editing & Auto-Persistence
* Both **Company** and **Rack** columns feature inline editable text fields.
* Typing updates the master array in-memory.
* Debounced auto-save (`scheduleRlhSave`, 400ms) commits changes directly to `localStorage` under key `sarita_rack_location_master_v1`.
* All future uploaded daily reports match against the updated rack locations.

---

## 6. UI/UX Design System & Color Palette

### 6.1 Color Tokens
The interface utilizes an **Emerald Tech Theme** combining medical trust with high-contrast data visibility:

```css
:root {
  /* Brand Theme: Modern Emerald Tech */
  --brand-primary: #0A3A2F;        /* Deep Forest Green */
  --brand-primary-hover: #072820;
  --brand-emerald: #10B981;        /* Vivid Emerald Accent */
  --brand-emerald-soft: #ECFDF5;   /* Mint Pill Background */
  --brand-emerald-dark: #065F46;

  /* Semantic Statuses */
  --gold: #D97706;                 /* To Check / Warning */
  --gold-soft: #FEF3C7;
  --gold-text: #92400E;

  --blue: #2563EB;                 /* Info / Total Count */
  --blue-soft: #EFF6FF;
  --blue-text: #1E40AF;

  --rose: #E11D48;                 /* No Match / Error */
  --rose-soft: #FFE4E6;
  --rose-text: #9F1239;

  /* Neutrals */
  --canvas: #F8FAFC;               /* Crisp Background */
  --panel: #FFFFFF;                /* Card Surfaces */
  --text-primary: #0F172A;         /* Slate 900 */
  --text-secondary: #475569;       /* Slate 600 */
  --text-muted: #64748B;           /* Slate 500 */
  --border: #E2E8F0;               /* Slate 200 */
  --border-subtle: #F1F5F9;
}
```

### 6.2 Typography Hierarchy
* **Headings:** `'Outfit'`, sans-serif (weights 600, 700, 800) — modern, friendly geometric headers.
* **Body Text:** `'Plus Jakarta Sans'`, sans-serif (weights 400, 500, 600) — clean, readable interface typography.
* **Data & Numerical Values:** `'JetBrains Mono'`, monospace (weights 500, 700) — tabular alignment for quantities, codes, and rack identifiers.

### 6.3 Micro-Animations & Accessibility
* **Startup Splash Screen:** Displays animated loading progress bar and brand emblem, auto-fading after 2.6 seconds.
* **Interactive Toast System:** Bottom-center feedback notification pill with auto-dismiss (3.8s).
* **Keyboard Shortcuts:**
  * `ESC` key dismisses any open modal (Password Gate, Rack History, Print Preview, Hamburger Menu).
  * Pressing `ESC` from the report view returns staff to the Upload Screen without losing session data.

---

## 7. Performance Optimizations for Legacy Pharmacy PCs

Pharmacy billing computers in India frequently run legacy hardware (e.g., 3rd/4th generation Intel Core i3 or dual-core Celeron CPUs, 4GB RAM, integrated graphics, Windows 7/10). 

### Optimization Techniques Implemented
1. **Chromium Hardware Flags (`main.js`):**
   * `--disable-features=CalculateNativeWinOcclusion,RendererCodeIntegrity`
   * `--disable-site-isolation-trials` (minimizes process overhead and RAM consumption).
   * `--force-color-profile=srgb` (avoids expensive GPU color lookups).
   * `spellcheck: false` (saves background CPU cycles).
2. **Zero Heavy Framework Runtime:** No Virtual DOM overhead; table rows are standard DOM nodes updated through direct mutation.
3. **Pre-Indexed String Matching:** Master dataset is pre-indexed into HashMaps (`exactMap`, `strippedMap`, `collapsedMap`) on startup, turning 90%+ of lookups into $O(1)$ operations.
4. **Debounced Disk I/O:** Storage commits are debounced (400-500ms) to prevent UI thread lockups during fast keyboard entry.
5. **Frame-Throttled Master Table:** Chunked document fragments prevent UI freezing during large data rendering.

---

## 8. Complete Blueprint to Rebuild "Rack Master" from Scratch

To create the new project named **"Rack Master"**, follow this implementation plan:

### Phase 1: Environment Setup & Project Scaffolding
1. Initialize project folder: `Rack-Master/`.
2. Initialize `package.json` with scripts:
   * `"start": "electron ."`
   * `"dist": "electron-builder --win --x64"`
3. Install dependencies:
   * Dev dependencies: `electron@22.3.27`, `electron-builder@^25.1.8`.
   * Runtime dependencies: `xlsx@^0.18.5`.
4. Create asset bundle in `./assets/`:
   * High-resolution application icon (`icon.ico`, `icon.png`).
   * Store letterhead logo (`logo.png`).
   * Local copy of SheetJS (`xlsx.full.min.js`).

### Phase 2: Master Medicine Catalog Pipeline
1. Create `build_location_master.js`:
   * Reads the pharmacy's master Excel list (`LOCATION Master-List.xlsx`).
   * Extracts columns: `code`, `name`, `unit`, `company`, `rack`.
   * Exports an optimized JS file: `location_master_data.js` containing `const LOCATION_MASTER = [...]`.

### Phase 3: Core Desktop Application Wrapper
1. Write `main.js`:
   * Enforce single-instance lock (`app.requestSingleInstanceLock`).
   * Apply low-RAM Chromium optimization flags.
   * Window dimensions: 1240x840 (minimum 900x600).
   * Implement IPC handler `save-pdf` using `webContents.printToPDF` and `dialog.showSaveDialog`.
2. Write `preload.js`:
   * Secure `contextBridge` exposing `savePDF()`.

### Phase 4: UI Design System & Component Markup
1. Implement single-page application structure in `index.html`:
   * Branded animated splash screen overlay.
   * Fixed topbar: Return to Upload button, Search box with autocomplete dropdown, hidden file input, and hamburger action menu.
   * Letterhead banner with pharmacy address and dynamic stats.
   * Drag-and-drop file ingestion zone with bilingual Hindi/English prompt.
   * Resume Previous Session banner card.
   * Stat metrics grid (Total, Matched, To Check, No Match) with icon chips.
   * Progress bar with strict verification calculation.
   * Filter tabs toolbar (`All`, `To Check`, `No Match`, `Located`) + Natural Sort button.
   * Main data table with inline rack and notes editing.
   * In-App Print Preview Studio modal (paginated A4 sheets + print control sidebar).
   * Password Authentication Gate modal (`1234`).
   * Rack Location History management modal with chunked rendering.

### Phase 5: Logic & Algorithms
1. **File Reader & Marg Parser:**
   * Integrate SheetJS array buffer reader.
   * Implement `extractDate(rows)`.
   * Implement `processRows(rows)` with flexible header discovery (`DESCRIPTION`, `PURCHASE`, `C.STOCK`).
   * Implement `hasPurchase(val)` supporting integer, float, and ratio (`0:0`) syntax.
2. **Matching Engine:**
   * Implement string sanitizers: `normalize()`, `stripPack()`, `collapse()`.
   * Build indexed lookup maps: `exactMap`, `strippedMap`, `collapsedMap`.
   * Implement token Jaccard similarity scoring: `tokenScore()`.
   * Implement multi-tier matching function: `matchMedicine()`.
3. **Table Controller:**
   * Implement render loop with status badge assignment (`matched`, `fuzzy`, `unmatched`, `resolved`).
   * Implement confirmation handlers (`markResolved`).
   * Implement natural alphanumeric sorting (`naturalCompare`).
   * Implement search filter with autocomplete suggestions and scroll-to-highlight animation.
4. **Storage & Persistence:**
   * Implement session save (`getReportState`, `saveCurrentSession`, debounced).
   * Implement resume card display and restoration (`checkAndDisplayResumeCard`).
5. **Print & Export Modules:**
   * Implement Print Preview pagination (26 rows page 1, 30 rows page 2+).
   * Integrate Electron PDF save and SheetJS Excel export (`exportToExcel`).
6. **Rack Location Master (RLH):**
   * Implement PIN authentication logic.
   * Implement chunked table rendering (100 rows per frame).
   * Implement live catalog search, autocomplete, and inline editing with auto-save to `localStorage`.

### Phase 6: Packaging & Delivery
1. Configure NSIS installer options in `package.json`:
   * Product Name: `"Sarita Pharmacy - Rack Master"`.
   * Target: Windows `x64` NSIS setup.
   * Custom installation directory selection and automatic desktop shortcuts.
2. Run build script: `npm run dist`.
3. Test generated installer on Windows 10/11 standalone machines.

---

## 9. Summary Data Reference

### Master Medicine Schema
```typescript
interface MasterMedicine {
  code: string;       // e.g. "1"
  name: string;       // e.g. "1 AL TAB 1*10TAB"
  unit: string;       // e.g. "TABS"
  company: string;    // e.g. "FDC LTD."
  rack: string;       // e.g. "A18", "BOX 2", "PICHE", "INJ-01"
}
```

### Daily Bill Item Schema
```typescript
interface DailyReportItem {
  name: string;                                     // Medicine name from Marg bill
  purchase: string;                                 // Quantity purchased (e.g. "50", "2:0")
  close: string;                                    // Closing stock balance
  location: string;                                 // Physical rack code
  notes?: string;                                   // User notes / comments
  status: 'matched' | 'fuzzy' | 'unmatched' | 'resolved'; // Classification status
}
```

### Application Storage Keys
* `sarita_rack_location_master_v1`: Master medicine database JSON array.
* `sarita_report_v2_<DATE>`: Daily session data containing all edited items.
* `sarita_last_session_key`: Pointer string to the most recent daily session.
* Admin PIN: `1234`.
