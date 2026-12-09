import { useMemo, useState } from 'react';
import {
  type InventoryForecast,
  RiskLevel,
  type ScenarioParameters,
} from '../types/inventory.ts';
import { type NetworkSummaryMetrics } from '../domain/forecasting.ts';
import { NetworkKpiStrip } from './overview/NetworkKpiStrip.tsx';
import { ForecastSummaryPanel } from './overview/ForecastSummaryPanel.tsx';
import { ScenarioSimulator } from './overview/ScenarioSimulator.tsx';
import { PriorityActionQueue } from './overview/PriorityActionQueue.tsx';
import { UI_SELECT_CONTROL } from './ui/styles.ts';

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
                className={UI_SELECT_CONTROL}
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
              <ForecastSummaryPanel
                forecast={selectedForecast}
                onOpenDispense={onOpenDispense}
                onRequestDispatch={onRequestDispatch}
              />
              <ScenarioSimulator
                scenario={scenario}
                onChangeScenario={onChangeScenario}
              />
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
