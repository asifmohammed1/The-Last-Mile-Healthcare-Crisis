import { useMemo, useState } from 'react';
import { Snowflake, Truck } from 'lucide-react';
import {
  InventoryForecast,
  RiskLevel,
  ScenarioParameters,
} from '../types/inventory.ts';
import { NetworkSummaryMetrics } from '../domain/forecasting.ts';
import { formatNumber, formatShortDate } from '../utils/format.ts';
import { RiskIndicator } from './RiskIndicator.tsx';
import { ForecastChart } from './ForecastChart.tsx';
import { NetworkKpiStrip } from './overview/NetworkKpiStrip.tsx';
import { ScenarioSimulator } from './overview/ScenarioSimulator.tsx';
import { PriorityActionQueue } from './overview/PriorityActionQueue.tsx';

interface OverviewViewProps {
  readonly forecasts: readonly InventoryForecast[];
  readonly summary: NetworkSummaryMetrics;
  readonly scenario: ScenarioParameters;
  readonly onChangeScenario: (next: ScenarioParameters) => void;
  readonly onRequestDispatch: (forecast: InventoryForecast) => void;
  readonly onOpenDispense: (forecast: InventoryForecast) => void;
  readonly onNavigateInventory: () => void;
}

/** Primary clinical command view combining network KPIs, 30-day projection, and priority actions. */
export function OverviewView({
  forecasts,
  summary,
  scenario,
  onChangeScenario,
  onRequestDispatch,
  onOpenDispense,
  onNavigateInventory,
}: OverviewViewProps) {
  const [selectedItemId, setSelectedItemId] = useState<string>(
    () => forecasts[0]?.item.id ?? ''
  );

  const selectedForecast = useMemo(
    () => forecasts.find((f) => f.item.id === selectedItemId) ?? forecasts[0] ?? null,
    [forecasts, selectedItemId]
  );

  const urgentQueue = useMemo(
    () => forecasts.filter((f) => f.riskLevel !== RiskLevel.HEALTHY),
    [forecasts]
  );

  return (
    <div className="space-y-6">
      <NetworkKpiStrip summary={summary} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section
          aria-labelledby="forecast-section-heading"
          className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h2
                id="forecast-section-heading"
                className="text-base font-semibold text-slate-900"
              >
                30-Day Predictive Stockout Trajectory
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                EWMA consumption trend adjusted for terrain lead time and scheduled deliveries
              </p>
            </div>

            <div className="w-full sm:w-72">
              <label htmlFor="forecast-sku-select" className="sr-only">
                Select medicine and clinic to forecast
              </label>
              <select
                id="forecast-sku-select"
                value={selectedForecast?.item.id ?? ''}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full min-h-10 px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md"
              >
                {forecasts.map((f) => (
                  <option key={f.item.id} value={f.item.id}>
                    {f.item.name} — {f.clinic.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedForecast ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                    <span>{selectedForecast.item.name}</span>
                    {selectedForecast.item.coldChainRequired && (
                      <span className="inline-flex items-center gap-1 text-xs font-normal text-sky-700">
                        <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cold Chain 2-8°C</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedForecast.clinic.name} · {selectedForecast.clinic.region} · Lot{' '}
                    {selectedForecast.item.lotNumber} · Exp{' '}
                    {formatShortDate(selectedForecast.item.expiryDate)}
                  </p>
                </div>
                <RiskIndicator risk={selectedForecast.riskLevel} />
              </div>

              <ForecastChart forecast={selectedForecast} />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-slate-200">
                <div>
                  <span className="block text-xs text-slate-500">On Hand / In Transit</span>
                  <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {formatNumber(selectedForecast.item.currentStock)} /{' '}
                    {formatNumber(selectedForecast.inTransitQuantity)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Daily Burn Rate</span>
                  <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {selectedForecast.adjustedDailyBurnRate.toFixed(1)}/day
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Projected Stockout</span>
                  <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {selectedForecast.projectedStockoutDate
                      ? `${formatShortDate(selectedForecast.projectedStockoutDate)} (${selectedForecast.daysOfStockRemaining?.toFixed(1)}d)`
                      : 'None'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Effective Lead Time</span>
                  <span className="mt-0.5 block font-mono tabular-nums text-sm font-semibold text-slate-900">
                    {selectedForecast.effectiveLeadTimeDays} days
                  </span>
                </div>
              </div>

              <ScenarioSimulator
                scenario={scenario}
                onChangeScenario={onChangeScenario}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-600">
                  {selectedForecast.recommendedOrderQty > 0
                    ? `Recommended preventive dispatch: ${formatNumber(selectedForecast.recommendedOrderQty)} ${selectedForecast.item.unit} for 30-day target coverage.`
                    : 'No immediate resupply required under current parameters.'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenDispense(selectedForecast)}
                    disabled={selectedForecast.item.currentStock <= 0}
                    className="min-h-10 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Record Dispensing
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDispatch(selectedForecast)}
                    className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Order Resupply</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">No medicine inventory items tracked yet.</p>
          )}
        </section>

        <PriorityActionQueue
          urgentForecasts={urgentQueue}
          selectedItemId={selectedForecast?.item.id ?? ''}
          onSelectItem={setSelectedItemId}
          onRequestDispatch={onRequestDispatch}
          onNavigateInventory={onNavigateInventory}
        />
      </div>
    </div>
  );
}
