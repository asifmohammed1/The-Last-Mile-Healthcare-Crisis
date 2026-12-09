import { type NetworkSummaryMetrics } from '../../domain/forecasting.ts';

interface NetworkKpiStripProps {
  readonly summary: NetworkSummaryMetrics;
}

/** Single-elevation KPI strip summarizing network-wide last-mile stockout risk. */
export function NetworkKpiStrip({ summary }: NetworkKpiStripProps) {
  return (
    <section aria-label="Network summary metrics">
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Stockouts &amp; Critical Risk</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
            {summary.stockoutCount + summary.criticalCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {summary.stockoutCount} out of stock · {summary.criticalCount} inside lead time
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Reorder Threshold Reached</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {summary.warningCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {summary.healthyCount} of {summary.totalTrackedSkus} SKUs healthy
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active Resupply Dispatches</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary.activeDispatchCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {summary.expiringSoonCount} lots expiring within 45 days
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Median Stock Coverage</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-teal-700">
            {summary.medianDaysOfStock.toFixed(1)}d
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Across {summary.totalTrackedSkus} essential medicine SKUs
          </p>
        </div>
      </div>
    </section>
  );
}
