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
├── types/inventory.ts           # Strict domain interfaces and standard enums
├── domain/forecasting.ts        # Pure EWMA forecasting, safety stock & FEFO engine
├── utils/
│   ├── validation.ts            # Input sanitization, schema guards & CSV injection protection
│   ├── csvExport.ts             # RFC-4180 formula-safe CSV serialization & Blob download
│   └── format.ts                # Locale date, timestamp, numeric & domain label helpers
├── data/seedData.ts             # Dynamically anchored clinical baseline dataset
├── hooks/
│   ├── inventoryReducer.ts      # Pure deterministic state transitions & audit trail
│   └── useInventoryStore.ts     # Memoized forecasts + validated localStorage persistence
└── components/
    ├── overview/                # NetworkKpiStrip, ScenarioSimulator, PriorityActionQueue
    ├── inventory/               # InventoryToolbar, SortableColumnHeader, InventoryTableRow
    ├── dispatch/                # ClinicNetworkGrid, DispatchQueueTable
    └── modals/                  # Focus-trapped ModalShell, FormField, AddMedicineForm, StockTransactionForm
```

### Engineering Highlights
- **Code Quality:** Strict TypeScript (`strict`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`), zero `any`, zero unsafe casts, React `StrictMode`, and cohesive single-responsibility modules.
- **Security:** Strict text/integer sanitization, OWASP CSV formula-injection neutralization (`=`, `+`, `-`, `@`), prototype-pollution key stripping, `localStorage` payload size bounds (`512 KB`), runtime state schema validation, and clinical cold-chain compatibility checks.
- **Efficiency:** Zero heavy charting libraries (custom memoized SVG trajectory chart), single-pass $O(N)$ network aggregations, and memoized table rows.
- **Accessibility (WCAG 2.1 AA):** Skip-to-content link, semantic landmarks, keyboard Tab focus-trapping with focus restoration in modals, arrow-key inspectable SVG chart with screen-reader summary, `aria-sort` table headers, `aria-valuetext` sliders, `aria-live="polite"` notifications, `prefers-reduced-motion`, and non-color-only risk indicators.
- **Automated Testing:** 28 unit and React markup accessibility tests across 5 suites powered by Node's native test runner (`node:test`).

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
npm run lint   # Strict TypeScript type-check (tsc --noEmit)
npm test       # Run all 28 automated unit & UI accessibility tests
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
