# MedReach — Last-Mile Medicine Stockout Prevention

**Preventing Essential Medicine Stockouts Before They Happen for Remote Communities**

- **GitHub Repository:** https://github.com/asifmohammed1/The-Last-Mile-Healthcare-Crisis.git
- **Live Demo (Vercel):** https://the-last-mile-healthcare-crisis-beige.vercel.app

---

## Problem Statement

Remote last-mile healthcare clinics face recurring stockouts of WHO Essential Medicines (antimalarials, pediatric antibiotics, insulin, maternal oxytocin, oral rehydration salts) due to long transport lead times, seasonal road washouts, cold-chain constraints, and delayed manual reporting. Once a medicine reaches zero on shelf, emergency replenishment often arrives days too late.

**MedReach** bridges this gap with a clean, offline-ready web application combining **predictive stockout analytics** and **real-time clinic inventory tracking**.

---

## Key Capabilities

1. **30-Day Predictive Stockout Trajectory (`src/domain/forecasting.ts`)**
   - Uses Exponentially Weighted Moving Average (**EWMA**, $\alpha = 0.35$) daily consumption velocity to react quickly to rising demand trends.
   - Computes statistical safety stock ($Z_{0.95} \cdot \sigma_d \cdot \sqrt{L_{\text{eff}}}$) and dynamic reorder points ($ROP$) accounting for each clinic's terrain access penalty (`Road Clear`, `Seasonal Delay +2d`, `Air / Drone Only +3d`).
   - Projects scheduled in-transit resupply arrivals onto an interactive, keyboard-navigable SVG burn-down chart.
2. **Last-Mile Disruption Stress-Test Simulator**
   - Interactive sliders allow regional supply officers to simulate monsoon road delays (`+0` to `+10 days`) and seasonal outbreak demand surges (`+0%` to `+100%`), immediately recalculating stockout risk and suggested order quantities across all clinics.
3. **Real-Time Clinic Inventory Ledger & FEFO Monitoring**
   - Live client-side search, clinic filter, risk filter, and multi-column sorting (`aria-sort`) across remote clinics and WHO Essential Medicine SKUs.
   - Tracks lot numbers, cold-chain (`2–8°C`) requirements, and First-Expired-First-Out (**FEFO**) expiry waste risk within 45 days.
   - One-click **Dispense**, **Restock**, **Order Resupply**, **Add Medicine SKU**, and **OWASP-safe CSV Export**.
4. **Remote Clinic Network & Automated Delivery Stock Crediting**
   - Tracks resupply orders through `Requested` $\rightarrow$ `In Transit` $\rightarrow$ `Delivered`. Confirming delivery atomically increments the destination clinic's shelf inventory and writes an immutable entry to the **Audit Ledger**.

---

## Architecture & Engineering Quality

```text
src/
├── config/constants.ts          # Centralized clinical & validation constants
├── types/
│   ├── inventory.ts             # Strict domain interfaces and standard enums
│   └── actions.ts               # Discriminated union of inventory reducer actions
├── domain/
│   ├── statistics.ts            # Pure EWMA, sample standard deviation & median math
│   ├── forecasting.ts           # Predictive stockout, safety stock & FEFO engine
│   └── inventoryQuery.ts        # Pure clinic ledger filtering & multi-column sorting
├── utils/
│   ├── date.ts                  # Deterministic UTC calendar arithmetic
│   ├── stateSchema.ts           # Runtime persistence schema guards & safe JSON parsing
│   ├── validation.ts            # Input sanitization, draft validation & CSV injection guard
│   ├── storage.ts               # Decoupled, injectable persistence adapter with corruption recovery
│   ├── chartGeometry.ts         # Pure SVG coordinate scaling engine
│   ├── csvExport.ts             # RFC-4180 formula-safe CSV serialization & Blob download
│   └── format.ts                # Locale date, timestamp, numeric & domain label helpers
├── data/
│   ├── clinicsSeed.ts           # Remote last-mile clinic baseline profiles
│   ├── inventorySeed.ts         # Declarative WHO Essential Medicine seed templates
│   └── seedData.ts              # Dynamically anchored clinical baseline state builder
├── hooks/
│   ├── inventoryReducer.ts      # Pure deterministic state transitions & UUID audit trail
│   ├── useInventoryStore.ts     # Memoized forecasts + decoupled storage persistence
│   ├── useFocusTrap.ts          # Reusable WCAG dialog focus trap & scroll-lock hook
│   └── useToast.ts              # Timed accessible notification lifecycle hook
└── components/
    ├── ui/styles.ts             # Centralized button & form control Tailwind style tokens
    ├── overview/                # NetworkKpiStrip, ForecastLegend, ForecastSummaryPanel, ScenarioSimulator, PriorityActionQueue
    ├── inventory/               # InventoryToolbar, SortableColumnHeader, InventoryTableRow, InventoryEmptyState
    ├── dispatch/                # ClinicNetworkGrid, DispatchQueueTable
    └── modals/                  # Focus-trapped ModalShell, FormField/TextInputField, AddMedicineForm, StockTransactionForm
```

### Engineering Highlights
- **Code Quality:** Strict TypeScript (`strict`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`), zero-warning ESLint + SonarQube/SonarJS flat config (`eslint.config.js` + `sonar-project.properties` enforcing `sonarjs.configs.recommended`, `sonarjs/cognitive-complexity <= 10`, `sonarjs/no-duplicate-string`, `sonarjs/prefer-read-only-props`, `complexity <= 10`, `max-depth <= 3`, `consistent-type-imports`, `no-nested-ternary`, `no-else-return`, `no-duplicate-imports`, `prefer-template`, `eqeqeq`, `no-console`, `no-explicit-any`, `no-non-null-assertion`), `.prettierrc`, `.editorconfig`, zero unused dependencies, unidirectional architecture layering, and route-level code splitting with zero build warnings.
- **Security:** Strict text/integer sanitization, OWASP CSV formula-injection neutralization (`=`, `+`, `-`, `@`), prototype-pollution key stripping, `localStorage` payload size bounds (`512 KB`), runtime state schema validation, and clinical cold-chain compatibility checks.
- **Efficiency:** Zero heavy charting libraries (custom memoized SVG trajectory chart), lazy-loaded secondary views, single-pass $O(N)$ network aggregations, and memoized table rows.
- **Accessibility (WCAG 2.1 AA):** Skip-to-content link, semantic landmarks, keyboard Tab focus-trapping with focus restoration in modals, arrow-key inspectable SVG chart with screen-reader summary, `aria-sort` table headers, `aria-valuetext` sliders, `aria-live="polite"` notifications, `prefers-reduced-motion`, and non-color-only risk indicators.
- **Automated Testing:** 41 unit and React markup accessibility tests across 9 suites powered by Node's native test runner (`node:test`).

---

## Getting Started

### Prerequisites
- Node.js `>= 20.19.0`
- npm `>= 10`

### Local Development
```bash
git clone https://github.com/asifmohammed1/The-Last-Mile-Healthcare-Crisis.git
cd The-Last-Mile-Healthcare-Crisis
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

### Verification Commands
```bash
npm run lint   # Strict TypeScript check + zero-warning ESLint audit
npm test       # Run all 41 automated unit & UI accessibility tests
npm run build  # Build production bundle into dist/
```

---

## Deploying to Vercel

This repository includes `vercel.json` and `.npmrc` pre-configured for zero-error Vite static deployments:
- **Framework Preset:** `Vite`
- **Node.js Version:** `22.x` (automatically selected via `engines.node >= 20.19.0`)
- **Install Command:** `npm install --legacy-peer-deps`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

Import the GitHub repository in Vercel and deploy directly — no environment variables or backend server are required.
