import { RotateCcw } from 'lucide-react';
import { type ScenarioParameters } from '../../types/inventory.ts';
import { FORECAST_CONFIG } from '../../config/constants.ts';

interface ScenarioSimulatorProps {
  readonly scenario: ScenarioParameters;
  readonly onChangeScenario: (next: ScenarioParameters) => void;
}

/** Interactive disruption stress-test controls for monsoon transport delays and outbreak surges. */
export function ScenarioSimulator({
  scenario,
  onChangeScenario,
}: ScenarioSimulatorProps) {
  const isScenarioActive =
    scenario.extraDelayDays !== 0 || scenario.demandSurgePercent !== 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-slate-700">
          Last-Mile Disruption Stress-Test Simulator
        </h3>
        {isScenarioActive && (
          <button
            type="button"
            onClick={() => onChangeScenario({ extraDelayDays: 0, demandSurgePercent: 0 })}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Scenario</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
            <label htmlFor="sim-delay-range">Transport Delay (Monsoon / Road)</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              +{scenario.extraDelayDays} days
            </span>
          </div>
          <input
            id="sim-delay-range"
            type="range"
            min={FORECAST_CONFIG.MIN_SCENARIO_DELAY_DAYS}
            max={FORECAST_CONFIG.MAX_SCENARIO_DELAY_DAYS}
            step={1}
            value={scenario.extraDelayDays}
            aria-valuetext={`${scenario.extraDelayDays} extra transport delay days`}
            onChange={(e) =>
              onChangeScenario({ ...scenario, extraDelayDays: Number(e.target.value) })
            }
            className="w-full accent-teal-700 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
            <label htmlFor="sim-surge-range">Outbreak Demand Surge</label>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              +{scenario.demandSurgePercent}%
            </span>
          </div>
          <input
            id="sim-surge-range"
            type="range"
            min={FORECAST_CONFIG.MIN_SCENARIO_SURGE_PERCENT}
            max={FORECAST_CONFIG.MAX_SCENARIO_SURGE_PERCENT}
            step={10}
            value={scenario.demandSurgePercent}
            aria-valuetext={`${scenario.demandSurgePercent} percent demand surge`}
            onChange={(e) =>
              onChangeScenario({ ...scenario, demandSurgePercent: Number(e.target.value) })
            }
            className="w-full accent-teal-700 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
