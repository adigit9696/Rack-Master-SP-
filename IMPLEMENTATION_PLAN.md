# Implementation Plan: Rack Master (Pharmacy Operations & Shelf Placement System)
**Powered by Oasis Medteck** · Pharmacy Intelligence Platform  
**Target Environment:** Local Offline-First Web Application (React.js + Vite) & Cross-Platform Desktop App (Electron)  
**Primary Users:** Retail Pharmacy Staff, Dispensary Technicians, Inventory Managers, Pharmacists  

---

## 1. Executive Architecture & Technology Stack

### 1.1 Architecture Overview
Rack Master is architected as an **offline-first, high-reliability pharmacy workstation application**. It bridges high-volume daily pharmaceutical invoices (from Marg ERP) with physical pharmacy shelf positions, eliminating staff guesswork and dispensary delays.

The system is designed with strict separation between three core data layers:
1. **Master Medicine Catalog**: Static reference catalog of 5,148+ medicines and baseline rack coordinates imported once from `LOCATION Master-List.xlsx`.
2. **Persistent Rack Assignment Store**: Overridden, staff-edited shelf locations that persist across app reboots, browser sessions, and daily file imports.
3. **Daily Inward & Stock Ledger**: Ephemeral daily transaction data parsed from a single daily folder upload containing `PURCHASE BY SUPPLER.pdf` and `CURRENT STOCK.XLS`.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        RACK MASTER FRONTEND                            │
│                  (Powered by Oasis Medteck)                            │
├──────────────────┬──────────────────┬─────────────────┬────────────────┤
│    Dashboard     │ Medicine Records │   Print Sheet   │    Settings    │
│  (KPIs & Inward) │ (Search & Edit)  │ (A4 by Supplier)│ (Store & Master│
└────────┬─────────┴────────┬─────────┴────────┬────────┴────────┬───────┘
         │                  │                  │                 │
┌────────▼──────────────────▼──────────────────▼─────────────────▼────────┐
│                         CORE APPLICATION LAYER                         │
│  - Folder Ingestion Engine (webkitdirectory / HTML5 File API)           │
│  - Multi-Tier Reconciler & Matching Pipeline                           │
│  - In-Browser PDF Parser (pdfjs-dist) & Excel Parser (SheetJS xlsx)    │
│  - Rack State Orchestrator & Audit Tracker                             │
│  - Natural Alphanumeric Rack Sorter (A1 -> A2 -> A10)                  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                    OFFLINE STORAGE LAYER (IndexedDB)                   │
│  - DB: 'RackMasterDB'                                                  │
│    ├── Store 1: 'master_catalog' (5,148 items, code index, name index) │
│    ├── Store 2: 'rack_assignments' (overrides, audit timestamps, user) │
│    ├── Store 3: 'daily_imports' (date, supplier groups, matched items) │
│    └── Store 4: 'app_settings' (pharmacy profile, PIN, print config)   │
└────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Technology Stack

| Layer | Selected Technology | Version | Rationale & Trade-Offs |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React.js | 18.3+ | Component-driven architecture, fast declarative UI, robust ecosystem for data grids. |
| **Build & Tooling** | Vite | 6.x | Near-instant development startup (<300ms), `es2020`/`chrome90` target, vendor chunk splitting. |
| **Styling & Design System** | Tailwind CSS v3 + Vanilla CSS Variables | 3.4+ | Pure sRGB `#hex`/`rgb()` output (zero `oklch`/`oklab`/`color-mix`) for 100% Windows 7 Chrome 109 compatibility. |
| **Typography** | Self-hosted `@fontsource` (`Outfit` + `Plus Jakarta Sans` + `JetBrains Mono`) | Latin `.woff2`/`.woff` | Bundled offline typography (`Outfit` headers, `Plus Jakarta Sans` UI copy, `JetBrains Mono` tabular data/racks). |
| **Icons** | `@phosphor-icons/react` | 2.1+ | Priority icon family per `design.md`, consistent 1.5px stroke width across all modules. |
| **Motion & Micro-interactions** | `motion` (`motion/react`) | 12.x | Hardware-accelerated transitions, Opening Splash Screen choreography, layout animations without jank. |
| **Local Storage Engine** | IndexedDB via `idb` / `dexie` | 4.x | High-capacity structured client-side storage (exceeds 5MB localStorage limit); supports instant queries over 5,000+ records. |
| **Spreadsheet Parsing** | SheetJS (`xlsx`) | 0.18.5 | Offline parsing of BIFF8 Marg `.xls` and modern `.xlsx` formats with zero server dependency. |
| **PDF Extraction** | `pdfjs-dist` (Mozilla PDF.js) | 3.11+ / 4.x | In-browser PDF text and coordinate extraction; handles Marg ERP multi-page tables reliably. |
| **Printing & PDF Generation** | CSS Paged Media (`@page`, `@media print`) | Native | Guaranteed 1:1 pixel fidelity for A4 printouts without external rendering servers. |
| **Optional Desktop Packaging** | Electron (NSIS Target) | 22.x LTS | Single-file Windows `.exe` installer for standalone billing counter PCs with limited internet. |

### 1.3 Project Structure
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
│   │   │   ├── SplashAnimation.jsx # Opening Splash Screen (1.2s, click/key skip)
│   │   │   ├── Sidebar.jsx         # Clinical forest navigation + mobile drawer + readiness bar
│   │   │   ├── Topbar.jsx          # Date chip, '/' & Ctrl+K quick search, Upload CTA
│   │   │   ├── Badge.jsx           # Status pills (Matched, Check, No Match, Confirmed)
│   │   │   └── Toast.jsx           # Non-blocking clinical feedback notification
│   │   ├── dashboard/
│   │   │   ├── DailyDropzone.jsx   # Single folder / dual-file dropzone (PDF + Excel)
│   │   │   ├── DailySummary.jsx    # Hairline-accented KPI grid & readiness bar
│   │   │   └── SupplierBreakdown.jsx # Distributor bento grid with readiness bars & inline table
│   │   ├── records/
│   │   │   ├── MedicineTable.jsx   # 5,148+ SKU searchable grid (50 rows/page)
│   │   │   ├── RackEditCell.jsx    # Inline rack input with keyboard-navigable autocomplete
│   │   │   ├── AddMedicineModal.jsx # Register new SKU to master catalog
│   │   │   ├── PinPromptModal.jsx  # 4-digit PIN gate (default: 2002) with shake error feedback
│   │   │   └── AuditHistoryModal.jsx # View previous rack changes for selected item
│   │   ├── print/
│   │   │   └── A4PrintSheet.jsx    # Per-supplier A4 worksheet studio & Print Preview pagination
│   │   └── settings/
│   │       └── SettingsView.jsx    # Master Excel import, store profile/PIN, JSON backup/restore
│   ├── core/
│   │   ├── parsers/
│   │   │   ├── excelMasterParser.js # LOCATION Master-List.xlsx parser
│   │   │   ├── excelStockParser.js  # CURENT STOCK.XLS parser & ratio decoder
│   │   │   ├── pdfPurchaseCore.js   # Universal Marg ERP PDF parser core (bill/TAX/EXP/batch)
│   │   │   ├── pdfPurchaseParser.js # Browser PDF.js worker loader & wrapper
│   │   │   └── folderScanner.js     # Detects PDF + Excel from dropped folder
│   │   ├── matching/
│   │   │   ├── normalizer.js        # String sanitization & dosage-pack stripping
│   │   │   ├── multiTierMatcher.js  # 5-tier matching engine & confidence scoring
│   │   │   └── rackSorter.js        # Natural alphanumeric sorter (cached Intl.Collator)
│   │   └── storage/
│   │       ├── db.js                # IndexedDB schema initialization (RackMasterDB)
│   │       ├── catalogRepository.js # Master catalog CRUD operations
│   │       ├── rackRepository.js    # Persistent rack location store & audit logs
│   │       └── dailyRepository.js   # Daily inward sessions & app settings
│   ├── App.jsx                      # App root, state orchestration & global shortcuts
│   ├── index.css                    # Tailwind v3 entry, design tokens & A4 @media print rules
│   └── main.jsx                     # Bootstrap & self-hosted @fontsource Latin font imports
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## 2. Source-to-Field Mappings & Data Schemas

### 2.1 Schema Separation Architecture
To ensure **100% data integrity**, the application strictly isolates data into four distinct models:
1. `MasterMedicine`: Immutable reference item extracted from `LOCATION Master-List.xlsx`.
2. `RackAssignment`: Mutable, audited shelf assignment tied by `medicineCode`.
3. `DailyPurchaseItem`: Transactional line extracted from `PURCHASE BY SUPPLER.pdf`.
4. `DailyClosingStock`: Stock balance extracted from `CURRENT STOCK.XLS`.

```mermaid
erDiagram
    MASTER_MEDICINE ||--|| RACK_ASSIGNMENT : "referenced by code"
    MASTER_MEDICINE ||--o{ DAILY_PURCHASE_ITEM : "matched via multi-tier reconciler"
    MASTER_MEDICINE ||--o{ DAILY_CLOSING_STOCK : "matched via description + packing"
    DAILY_PURCHASE_ITEM }o--|| SUPPLIER_GROUP : "belongs to"

    MASTER_MEDICINE {
        string code PK "e.g. 2"
        string name "e.g. 1 AL TAB 1*10TAB"
        string unit "e.g. TABS"
        string company "e.g. FDC LTD."
        string initialRack "e.g. A18"
    }

    RACK_ASSIGNMENT {
        string medicineCode PK "Foreign Key to Master"
        string currentRack "e.g. A18 (Updated: B4)"
        string updatedBy "Staff / Admin"
        timestamp updatedAt "ISO timestamp"
        array auditLog "Historical rack changes"
    }

    DAILY_PURCHASE_ITEM {
        string id PK "Unique UUID"
        string billNo "e.g. A021066"
        string supplierName "e.g. AGARAWAL TRADING CORP"
        string rawDescription "e.g. SKINTEL GEL 1*20GM"
        string batch "e.g. BSG2503"
        string expiry "e.g. 11/27"
        number inwardQty "e.g. 1"
        number mrp "e.g. 366.50"
        number totalAmount "e.g. 366.50"
        string matchedMasterCode "Linked Master Code"
        string matchConfidence "exact | composite | fuzzy | unmatched"
    }

    DAILY_CLOSING_STOCK {
        string description PK "e.g. ACILOC 150 MG TAB"
        string packing "e.g. 1*30TAB"
        string rawPurchase "e.g. 1:0"
        string rawSale "e.g. 0:6"
        string rawClosingStock "e.g. 8:6"
        number parsedBoxes "e.g. 8"
        number parsedLoose "e.g. 6"
        string reportDate "e.g. 12/10/2026"
    }
```

### 2.2 Source-to-Field Mapping Specifications

#### Specification A: Master Medicine Catalog (`LOCATION Master-List.xlsx`)
* **Header Row**: Row index 2 (`Code`, `Product Name`, `Unit`, `Company`, `Rack No.`).
* **Row Count**: 5,148 medicine items.

| Source Excel Column | Master Data Property | Data Type | Validation Rules | Sample Value |
| :--- | :--- | :--- | :--- | :--- |
| `Code` (Col 0) | `code` | `string` | Mandatory; unique primary key; trimmed. | `"2"` |
| `Product Name` (Col 1) | `name` | `string` | Mandatory; uppercase trimmed; contains brand + strength + pack. | `"1 AL TAB 1*10TAB"` |
| `Unit` (Col 2) | `unit` | `string` | Optional; standard packaging unit (`TAB`, `PCS`, `CAP`, `AMPL`). | `"TABS"` |
| `Company` (Col 3) | `company` | `string` | Optional; manufacturer name. | `"FDC LTD."` |
| `Rack No.` (Col 4) | `initialRack` | `string` | Optional; alphanumeric shelf coordinate, box code, or Hindi zone. | `"A18"`, `"BOX 2"`, `"INJ-01"` |

#### Specification B: Daily Purchase Details (`PURCHASE BY SUPPLER.pdf` / `REPORT (1).pdf`)
* **Header Indicator**: `SUPPLIER/ITEM WISE PURCHASE STATEMENT AS ON DD/MM/YYYY`.
* **Grouping**: Grouped by distributor header (e.g., `AGARAWAL TRADING CORPORATION PRAYAGRAJ`, `KUMAR SONS ALLAHABAD`).
* **Line Format**: Starts with bill voucher number (letters, digits, and punctuation such as `*`, `/`, `-`, `.`, including merged 8-character tokens like `27*09222PUNARNAVASAVA` or `TE014115RANOXIR`), followed by item name, pack, optional batch, optional expiry, tax, qty, optional free qty, rate, discount, amount, net rate, loos, MRP, amount.

| Extracted Field | Property Name | Data Type | Extraction & Parsing Logic | Sample Value |
| :--- | :--- | :--- | :--- | :--- |
| Supplier Name | `supplierName` | `string` | Extracted from group header preceding bill lines; filters out page footers (`-- X of Y --`), `Continued..`, and `^(TOTAL|GRAND TOTAL)\b`. | `"AGRAWAL TRADING CORPORATION PRAYAGRAJ"`, `"KUMAR SONS ALLAHABAD"` |
| Bill Number | `billNo` | `string` | Column-X-aware + `BILL_MERGED_RE` extraction supporting `*`, `/`, `-`, `.` and merged 8-char tokens. | `"A021066"`, `"27*09222"`, `"TE014115"` |
| Item Name & Pack | `rawDescription` | `string` | Text between bill number and batch/TAX; splits merged `PACKING+BATCH` (e.g., `1*100TAB832`). | `"SKINTEL GEL 1*20GM"`, `"G 32 TAB (100 TAB) 1*100TAB"` |
| Batch Code | `batch` | `string` | Extracted cleanly even when `EXP.` is missing or merged (`1F00101112/27`, `1*100TAB832`). | `"BSG2503"`, `"832"`, `"KU0001"` |
| Expiry Date | `expiry` | `string` | Month/year tail match (`(0?[1-9]|1[0-2])/(2[4-9]|3\d)`); optional without leaking `TAX` into description. | `"11/27"`, `"5/36"`, `""` |
| Inward Quantity | `quantity` | `number` | TAX-anchored `QTY.` extraction (handles optional `FREE` qty column). | `1`, `2`, `5` |
| Unit M.R.P. | `mrp` | `number` | Second-to-last numeric float on item row. | `366.50`, `215.00` |
| Total Bill Amount | `totalAmount` | `number` | Last numeric float on item row (`quantity * mrp`). | `366.50`, `215.00` |

#### Specification C: Daily Closing Stock (`CURRENT STOCK.XLS`)
* **Sheet Name**: `MARG ERP AI+ Excel Report`.
* **Date Header**: Row 2 regex `IN/OUT & CLOSING STATEMENT (DD/MM/YYYY) - (DD/MM/YYYY)`.
* **Header Row**: Row 3 (`DESCRIPTION`, `PACKING`, `PURCHASE`, `SALE`, `C.STOCK`).

| Source Excel Column | Property Name | Data Type | Extraction & Parsing Logic | Sample Value |
| :--- | :--- | :--- | :--- | :--- |
| Report Date | `reportDate` | `string` | Extracted from row 2 date pattern. | `"12/10/2026"` |
| `DESCRIPTION` (Col 0) | `description` | `string` | Brand name without packing suffix. | `"ACILOC 150 MG TAB"` |
| `PACKING` (Col 1) | `packing` | `string` | Strip/bottle multiplier. | `"1*30TAB"` |
| `PURCHASE` (Col 2) | `purchaseQty` | `string` | Inward ratio or integer (e.g. `" 1:0"`, `1`, `"-"`). | `"1:0"`, `"5"`, `"-"` |
| `SALE` (Col 3) | `saleQty` | `string` | Outward dispensed qty (e.g. `"0:6"`, `1`). | `"0:6"` |
| `C.STOCK` (Col 4) | `closingStock` | `string` | Closing balance ratio (`Boxes:Loose`) or integer. | `" 8:6"`, `4`, `" - "` |
| Parsed Boxes | `parsedBoxes` | `number` | Extracted integer before colon in ratio. | `8` |
| Parsed Loose Units | `parsedLoose` | `number` | Extracted integer after colon in ratio. | `6` |

---

## 3. Workflows: Master Import, Daily Ingestion & Reconciliation

### 3.1 One-Time Master Catalog Import Workflow
Staff only performs this once during initial setup or when doing a seasonal whole-store reorganization:

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Pharmacy Staff
    participant UI as Settings / Master Import
    participant Parser as Excel Master Parser
    participant DB as IndexedDB (master_catalog)
    participant RackStore as IndexedDB (rack_assignments)

    Staff->>UI: Selects "LOCATION Master-List.xlsx"
    UI->>Parser: Read ArrayBuffer via SheetJS
    Parser->>Parser: Validate Header Row (Code, Product Name, Unit, Company, Rack No.)
    alt Header Invalid or Missing Columns
        Parser-->>UI: Reject with error: "Missing required catalog headers"
    else Header Valid
        Parser->>Parser: Parse 5,148 rows & trim text fields
        Parser->>DB: Bulk insert/upsert Master Medicine records
        Parser->>RackStore: Initialize default rack assignments (if not already set)
        DB-->>UI: Import successful (5,148 medicines indexed)
        UI-->>Staff: Display green toast: "Master Catalog loaded successfully"
    end
```

**Validation & Data Protection Rules**:
* **Catalog Independence**: The master catalog file is stored in IndexedDB. Daily file uploads NEVER overwrite or reset the master list.
* **Preserving Existing Edits**: If a medicine already has a staff-modified rack in `rack_assignments`, re-importing the master list DOES NOT overwrite the staff's custom rack assignment unless the user explicitly checks *"Force Overwrite Custom Racks"*.

---

### 3.2 Daily Folder Ingestion & Parsing Workflow
Every morning or evening, staff drags and drops **one single folder** into the app dropzone.

```mermaid
flowchart TD
    A[Staff Drops Single Daily Folder into Dropzone] --> B[Folder Scanner Traverses Entries]
    B --> C{Contains Both Files?}
    C -- Missing PDF or Excel --> D[Show Error: 'Folder must contain both PURCHASE BY SUPPLER.pdf and CURRENT STOCK.XLS']
    C -- Yes: Found PDF and Excel --> E[Simultaneous Async Parsing]
    
    subgraph Parsing [File Parsing Engine]
        E --> F1[pdfPurchaseParser.js]
        E --> F2[excelStockParser.js]
        F1 --> G1[Extract: Date, Suppliers, Bills, Items, MRP, Qty]
        F2 --> G2[Extract: Date, Descriptions, Packings, Closing Stock]
    end

    G1 & G2 --> H{Date Consistency Check}
    H -- Dates Differ --> I[Warning Banner: 'PDF Date (12/10/2026) differs from Stock Date (11/10/2026)']
    H -- Dates Match --> J[Reconciliation & Multi-Tier Matching Engine]
    
    subgraph Matching [Data Integrity Matcher]
        J --> K1[Tier 1: Exact Master Match]
        K1 -- No --> K2[Tier 2: Description + Packing Composite Match]
        K2 -- No --> K3[Tier 3: Pack-Stripped Normalization]
        K3 -- No --> K4[Tier 4: Token Jaccard Fuzzy Match >= 0.70]
        K4 -- No --> K5[Tier 5: Flag as Unmatched / Discrepancy Queue]
    end

    K1 & K2 & K3 & K4 & K5 --> L[Merge PDF Inward Data + Excel Closing Stock + Master Rack]
    L --> M[Save Daily Session to IndexedDB 'daily_imports']
    M --> N[Display Daily Import Summary & Open Dashboard]
```

#### Folder Input Technical Handling
* In modern web browsers, folder upload is achieved via standard HTML5 directory support:
  `<input type="file" webkitdirectory directory multiple />`
* For Drag-and-Drop, the app handles `e.dataTransfer.items`:
  ```javascript
  // Uses webkitGetAsEntry() to recursively traverse dropped folder
  for (const item of e.dataTransfer.items) {
    const entry = item.webkitGetAsEntry();
    if (entry && entry.isDirectory) {
      await traverseDirectory(entry);
    }
  }
  ```
* **Fallback Flexibility**: If a staff member accidentally selects the two files directly rather than the folder, the dropzone accepts both files seamlessly.

---

### 3.3 Multi-Tier Reconciliation & Data Integrity Matching Engine
To prevent erroneous rack associations, the reconciler uses a verified 5-tier pipeline:

```
[PDF Inward Item: e.g. "SKINTEL GEL 1*20GM"]
                  │
                  ▼
   [Sanitization & Normalization]
   - Convert to uppercase
   - Strip non-alphanumeric symbols -> single spaces
   - Condense whitespace
                  │
   ┌──────────────┴──────────────┐
   ▼                             ▼
[Tier 1: Exact Master Match]   [Tier 2: Composite Description + Packing]
- Match directly against        - Combine Excel DESCRIPTION ("ACILOC 150 MG TAB")
  Master Catalog name.            + PACKING ("1*30TAB") -> "ACILOC 150 MG TAB 1*30TAB"
- Confidence: 1.00 (Exact)      - Confidence: 0.95 (Composite Match)
   │                             │
   └──────────────┬──────────────┘
                  │ (If not matched)
                  ▼
[Tier 3: Pack-Stripped Normalization]
- Strip dosage suffixes: TAB, CAP, SYP, INJ, GEL, OINT, LOTION, POWDER
- Strip pack sizes: 1*10TAB, 10 10, 100ML
- Confidence: 0.85 (High Confidence)
                  │
                  ▼ (If not matched)
[Tier 4: Token Jaccard Similarity Fuzzy Match]
- Score = |Tokens(PDF) ∩ Tokens(Master)| / |Tokens(PDF) ∪ Tokens(Master)|
- If Score >= 0.70: Matched with 'fuzzy' flag (Amber pill, suggested rack)
- Confidence: 0.70 - 0.84
                  │
                  ▼ (If Score < 0.70)
[Tier 5: Discrepancy Queue / Unmatched]
- Kept in dedicated 'No Match' tab
- NEVER silently linked or discarded; manual rack entry required by staff.
- Confidence: 0.00
```

---

## 4. UI/UX Design System & Core Application Views

Following `design.md`, the UI delivers a modern, high-contrast, professional medical cockpit.

### 4.1 Design System Specifications
* **Aesthetic Language**: Clinical Forest Emerald (`#071E19` Deep Forest Sidebar/Headers, `#047857` Emerald Primary CTA, `#F4F6F5` Neutral Canvas, `#FFFFFF` Elevated Cards, `#0F172A` Slate Ink).
* **Typography Scale (Bundled Offline via `@fontsource`)**:
  * Headings: `Outfit` (500-900).
  * Interface Copy: `Plus Jakarta Sans` (400-700).
  * Data/Racks/Numbers: `JetBrains Mono` (400-700) with `tabular-nums`.
* **Micro-Interactions & Accessibility**:
  * Opening Splash Screen: Lightweight clinical emblem with **"Powered by Oasis Medteck"**, auto-fading after 1.2s (instant click/key skip, `prefers-reduced-motion` aware).
  * Tactile button pushes (`active:scale-[0.98]`), `/` and `Ctrl+K` quick search focus, and Up/Down/Enter/Esc keyboard navigation in rack autocomplete.
  * Pure sRGB CSS tokens (`#hex` / `rgb()`) ensuring identical rendering on Windows 7 Chrome 109+ and modern browsers, with zero GPU-heavy `backdrop-blur` filters.
  * Contrast ratio guaranteed $\ge 4.5:1$ (WCAG AA).

---

### 4.2 Module 1: Dashboard
* **Header**: Store name `"SARITA PHARMACY"`, current report date, and `"Powered by Oasis Medtech"`.
* **Daily Inward Dropzone**: Drag-and-drop zone accepting single folder upload or dual-file selection.
* **Metric Cards Grid (4 Animated KPI Cards)**:
  1. *Total Daily Purchased Items*: Count of inward line items with purchase qty > 0.
  2. *Verified Rack Locations*: Count of items with known shelf positions.
  3. *Needs Staff Check*: Amber warning count for fuzzy matches requiring confirmation.
  4. *Unmatched / New Medicines*: Red warning count for items missing from master catalog.
* **Physical Shelving Readiness Bar**:
  $$\text{Readiness \%} = \frac{\text{Verified Located Items}}{\text{Total Purchased Items}} \times 100$$
* **Supplier Intake Breakdown (Bento Grid)**:
  Visual summary showing each distributor (e.g., *Agarawal Trading*, *Anjali Medicose*, *Astha Distributers*), number of bills, item counts, and invoice MRP totals.

---

### 4.3 Module 2: Medicine Records & Persistent Rack Edit Mode

This view fulfills the dual requirement: staff can browse the **entire 5,148+ Master Medicine Catalog** at any time, while also seeing daily stock and inward purchase data when imported.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ MEDICINE RECORDS                                              [Edit Mode: OFF / ON 🔒]  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [Search medicine, company, or rack...]   [All Master (5,148)] [Today's Inward (161)]   │
│                                          [To Check (12)]      [No Match (4)]           │
├───────┬──────────────────────────┬───────────┬─────────────┬──────────┬────────┬───────┤
│ Code  │ Medicine Name            │ Company   │ Inward Qty  │ C.Stock  │ Rack   │ Action│
├───────┼──────────────────────────┼───────────┼─────────────┼──────────┼────────┼───────┤
│ 2     │ 1 AL TAB 1*10TAB         │ FDC LTD.  │ -           │ 12:0     │ [A18 ] │  ...  │
│ 4     │ AB FLO CAP 1*15CAP       │ LUPIN     │ 2           │ 8:6      │ [A-3 ] │  ...  │
│ 3015  │ MORGLIN M 20/500 1*10    │ MOREISH   │ 1 (Bill)    │ 5:0      │ [M10 ] │  ...  │
│ 4227  │ SKINTEL GEL 1*20GM       │ WOCKHARDT │ 1 (Bill)    │ 1        │ [B2  ] │  ...  │
└───────┴──────────────────────────┴───────────┴─────────────┴──────────┴────────┴───────┘
```

#### Rack Edit Mode Specifications
* **Toggle Activation**: Staff clicks the **"Edit Rack Mode"** toggle in the toolbar.
  * A 4-digit PIN security dialog (`PinPromptModal`, default: `2002`) unlocks editing.
  * When active, table rack cells become editable inputs with a glowing green accent border.
* **Real-Time Autocomplete**: As staff types in the rack box (e.g. typing `"A"`), a popover displays existing active store racks (`A1`, `A2`, `A3`, `A18`, `BOX 2`, `INJ-01`, `PICHE`, `BAGAL`).
* **Instant Persistence**:
  * Changes save immediately to IndexedDB `rack_assignments` store (debounced 300ms).
  * Does NOT modify the baseline master spreadsheet; stores as an active overlay.
  * Survives page refreshes, application restarts, and future daily file imports.
* **Audit History**: Clicking the row action menu allows viewing previous coordinates:
  * e.g., *"Rack changed from A18 to B4 on 15 Oct 2026, 11:20 am by Dispensary Staff"*.
* **Visual Feedback**: Saving produces a gentle emerald cell pulse and a bottom toast notification: `"Rack for ACILOC 150 updated to A16"`.

---

### 4.4 Module 3: Print Sheet (Continuous & Per-Supplier A4 Shelving Worksheets)

The **Print Sheet** is tailored for dispensary staff walking through pharmacy aisles to stock cartons into physical shelf boxes, sorted from the largest supplier down to the smallest.

#### Key Formatting Requirements:
1. **Pack No-Split — Continuous Minimum-Page Flow (Default Mode):**
   * When **All Suppliers** is selected, suppliers are sorted **descending by medicine count** (largest distributor first, 1-item distributors last).
   * The first supplier begins immediately beneath the letterhead on Page 1 (`break-inside: auto`, zero blank Page 1), and suppliers flow continuously across pages using the minimum number of sheets.
   * Tiny suppliers (`<= 5` items after index 0) keep `break-inside: avoid` so short lists stay intact without wasting paper; larger suppliers repeat `<thead>` across pages with `break-after: avoid` on banners and `break-inside: avoid` on `<tr>` rows.
2. **Optional `1 Supplier / Page` Mode:**
   * Renders each supplier inside a self-contained `.supplier-sheet` with its own letterhead, sign-off footer, and `.supplier-sheet-break` (`break-before: page`) for separate staff handouts.
3. **Full-Visibility Table (`table-fixed`) & Bundled `₹` Glyph:** Uses proportional percentage column widths summing to `100%` without `overflow-x-auto` clipping, and falls back to bundled `Plus Jakarta Sans` (`latin-ext`) so `₹` (`U+20B9`) renders properly on Windows 7 PCs.
4. **A4 Pagination & Print Unfolding:**
   * Uses CSS `@page { size: A4 portrait; margin: 7mm 7mm 9mm 7mm; }` and resets `.app-shell`, `.app-main`, and `.print-root-stack` to `display: block !important; overflow: visible !important;` so Chrome 109 prints every page and every medicine without clipping.

---

### 4.5 Module 4: Settings
* **Master Medicine Catalog Management**:
  * One-time upload card for `LOCATION Master-List.xlsx`.
  * Catalog summary stats: Total Active Records (5,148), Assigned Racks Count, Unassigned Racks Count.
  * Re-index and Export Clean Catalog buttons.
* **Pharmacy Profile Configuration**:
  * Store Name (`SARITA PHARMACY`), Store Address (`5/1/1 Madhokunj Katra, Prayagraj - 211002`), Drug License Numbers, Contact Info.
* **Security & Access Control**:
  * Admin PIN setting (Default: `2002`) for enabling Rack Edit Mode.
* **Data Backup & Disaster Recovery**:
  * One-click **"Export Full System Backup (.json)"**: Downloads complete master catalog, rack assignments, audit logs, and daily import history.
  * **"Restore System Backup"**: Uploads JSON snapshot to recover state instantly.
  * Storage Health Meter: Displays IndexedDB storage usage.
* **Branding & Theme**:
  * Dark Mode / Light Mode toggle (compliant with `design.md`).
  * Permanent brand attribution: **"Powered by Oasis Medtech"**.

---

## 5. Error Handling, Edge Cases, Security & Recovery

### 5.1 Edge Cases & Mitigation Matrix

| Unusual Scenario / Edge Case | System Impact | Mitigation Strategy & Staff Safeguard |
| :--- | :--- | :--- |
| **Missing File in Daily Folder** (e.g., PDF dropped without Excel stock sheet) | Cannot calculate closing stock. | Folder scanner halts import, highlights the missing file in red, and prompts staff to ensure both files are inside the folder. |
| **Date Mismatch Between PDF and Excel** (e.g., PDF dated 12/10/2026, Excel dated 11/10/2026) | Stale stock comparison. | Prompts non-blocking modal: *"Warning: Supply invoice is dated 12/10/2026 while Stock file is dated 11/10/2026. Proceed or re-select?"* |
| **Duplicate Daily Import** (staff uploads the same folder twice on the same day) | Risk of duplicate transaction counts. | Detects matching date and invoice hashes. Prompts: *"A session for 12/10/2026 already exists. Overwrite daily data or resume existing session?"* |
| **New Medicine in Daily Supply Not in Master Catalog** | Missing shelf location. | Flagged as `unmatched` with red `NO MATCH` badge. Added to Discrepancy Queue. Rack cell opens for instant inline entry with live autocomplete. |
| **Hindi Vernacular Rack Locations** (`PICHE`, `BAGAL ME`, `UPAR`, `NICHE`) | Potential sort order issues. | Natural sort engine recognizes Hindi landmark codes, placing them in logical physical store zones after numbered racks. |
| **Marg Loose Ratio Quantities** (`8:6`, `0:1`, `0:0`) | Number parse errors (`NaN`). | Dedicated parser converts `8:6` into structural object `{ boxes: 8, loose: 6 }`; ignores `0:0` as zero purchase. |
| **Network or Power Outage During Work** | Loss of unsaved staff inputs. | Every rack update and note is written immediately to IndexedDB. Opening the app shows *"Saved Session Available - Continue Work"*. |

### 5.2 Security & Data Safety
* **Zero External Data Leakage**: The application functions 100% offline in client browser / Electron memory. Patient data, store sales, and supplier prices never leave the pharmacy local machine.
* **Role Separation**: Frontline dispensers can view and print sheets freely; unlocking Rack Edit Mode requires PIN authorization (`2002` default, editable in Settings).
* **Automated Daily Snapshot**: Whenever a daily folder is processed, a compressed JSON snapshot of that day's session is archived locally in IndexedDB, retaining a 90-day searchable history.

---

## 6. Implementation Roadmap, Milestones & Acceptance Criteria

### 6.1 Phased Implementation Roadmap

```mermaid
gantt
    title Rack Master Implementation Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Foundation
    Scaffold Vite + React + Tailwind v3         :p1_1, 2026-10-16, 2d
    IndexedDB Architecture & Schemas            :p1_2, after p1_1, 2d
    Opening Splash Animation & Design Tokens     :p1_3, after p1_2, 2d
    
    section Phase 2: Ingestion & Parsers
    Excel Master Catalog Parser (5,148 rows)    :p2_1, after p1_3, 3d
    PDF Multi-Page Purchase Parser              :p2_2, after p2_1, 3d
    Marg Excel Stock Parser & Ratio Decoder     :p2_3, after p2_2, 2d
    Single Folder Scanner Engine                :p2_4, after p2_3, 2d

    section Phase 3: Core Features
    Multi-Tier Reconciliation Engine            :p3_1, after p2_4, 3d
    Medicine Records & Persistent Rack Editor   :p3_2, after p3_1, 4d
    A4 Print Sheet by Supplier with Dividers    :p3_3, after p3_2, 3d
    Dashboard KPIs & Bento Visuals              :p3_4, after p3_3, 2d

    section Phase 4: Polish & Packaging
    Settings, Backup/Restore & PIN Gate         :p4_1, after p3_4, 2d
    Testing, Edge Cases & Print Validation      :p4_2, after p4_1, 3d
    Electron NSIS Desktop Build Packaging       :p4_3, after p4_2, 2d
```

### 6.2 Phase Deliverables & Acceptance Criteria

#### Phase 1: Project Scaffolding & Storage Foundation
* **Deliverables**: Initialized Vite React project, Tailwind v3 sRGB theme tokens, `@phosphor-icons/react`, self-hosted typography, and IndexedDB schema setup.
* **Acceptance Criteria**:
  * App boots in <500ms with branded Splash Animation ("Powered by Oasis Medtech").
  * IndexedDB initializes stores: `master_catalog`, `rack_assignments`, `daily_imports`, `app_settings`.
  * Zero console errors; strict WCAG AA contrast compliance.

#### Phase 2: File Ingestion & Parsing Engines
* **Deliverables**: `excelMasterParser.js`, `pdfPurchaseParser.js`, `excelStockParser.js`, `folderScanner.js`.
* **Acceptance Criteria**:
  * Successfully parses all 5,148 items from `LOCATION Master-List.xlsx` in <800ms.
  * Correctly extracts all 161+ line items, suppliers, bills, quantities, and MRPs from `PURCHASE BY SUPPLER.pdf`.
  * Correctly extracts dates and closing stock ratios (e.g. `8:6`) from `CURRENT STOCK.XLS`.
  * Dragging a single folder automatically extracts both files without manual file-by-file selection.

#### Phase 3: Reconciliation Engine & Staff Workflows
* **Deliverables**: 5-tier matching engine, Dashboard module, Medicine Records with Rack Edit Mode, A4 Print Sheet module.
* **Acceptance Criteria**:
  * High-accuracy automated matching between PDF items and master catalog (>90% first-pass match).
  * In 'Medicine Records', staff can edit any rack with real-time store rack autocomplete.
  * Edited racks persist across page refresh and re-imports.
  * 'Print Sheet' groups medicines by distributor, renders partition lines between suppliers, displays rack coordinates, and fits cleanly onto standard A4 pages without broken rows.

#### Phase 4: Hardening, Backup/Recovery & Deployment
* **Deliverables**: Settings page, PIN authentication, JSON backup/restore, offline desktop NSIS installer (`Sarita-Pharmacy-Rack-Master-Setup.exe`).
* **Acceptance Criteria**:
  * Exporting system backup produces a clean, restorable `.json` archive.
  * 100% offline functionality verified (works with network disconnected).
  * Natural rack sort orders items linearly (`A1` -> `A2` -> `A10` -> `B1` -> `BOX 1`).

---

## 7. Assumptions & Client Clarifications

### 7.1 Key Project Assumptions & Hardware Targets
1. **Excel & PDF Compatibility**: Daily files generated by Marg ERP maintain tabular structures comparable to `PURCHASE BY SUPPLER.pdf` and `CURENT STOCK.XLS`.
2. **Legacy Shop Counter Hardware**: Designed and verified for **Windows 7+ (Chrome 109 / Edge 109+)** as well as Windows 10/11 PCs with **Pentium / dual-core CPUs, 4GB RAM, and HDD storage** (pure sRGB CSS, zero `oklch`/`color-mix`, local bundled `@fontsource` fonts, chunked JS bundles, cached `Intl.Collator`, and minimal IndexedDB HDD scans).
3. **Storage Quota**: Client browsers grant persistent IndexedDB storage (`RackMasterDB`), sufficient for years of daily pharmacy transaction history and audit logs.
4. **Printer Configuration**: Pharmacy printers use standard A4 paper in portrait orientation (`@page { size: A4 portrait; margin: 8mm 8mm 10mm 8mm; }`).

### 7.2 Open Clarifying Questions for the Client
1. **Marg Ratio Display Preference**:
   * Marg ERP reports closing stock in `Boxes:Loose` ratio syntax (e.g. `8:6`). On the A4 Print Sheet, would staff prefer to see the exact Marg format (`8:6`), an expanded text format (`8 Box, 6 Tab`), or both?
2. **Supplier Ordering on Print Sheet**:
   * When printing the daily A4 sheet grouped by supplier, should suppliers be sorted alphabetically by distributor name, or by invoice arrival order?
3. **PIN Requirement for Everyday Rack Editing**:
   * Should quick rack modifications during daily shelving require the 4-digit PIN every time, or should PIN authentication be reserved strictly for master catalog re-imports and settings changes?
4. **Handling Partial Shipments**:
   * If a supplier invoice lists a medicine with a free bonus quantity (e.g., `10 + 1 Free`), should the inward quantity reflect total physical packs (`11`) or billed packs (`10`)?

---

*Document compiled and approved by Senior Full-Stack Architect.*  
*Brand: Powered by Oasis Medtech · Pharmacy Intelligence Platform.*
