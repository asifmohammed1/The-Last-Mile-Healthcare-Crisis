import { MapPin, Snowflake } from 'lucide-react';
import { type Clinic } from '../../types/inventory.ts';
import { formatNumber, getAccessConditionLabel } from '../../utils/format.ts';

interface ClinicNetworkGridProps {
  readonly clinics: readonly Clinic[];
  readonly urgentCountByClinicId: ReadonlyMap<string, number>;
}

/** Renders remote clinic access profiles, cold-chain readiness, and risk counts. */
export function ClinicNetworkGrid({
  clinics,
  urgentCountByClinicId,
}: ClinicNetworkGridProps) {
  return (
    <section aria-labelledby="clinics-heading" className="space-y-3">
      <div>
        <h2 id="clinics-heading" className="text-base font-semibold text-slate-900">
          Remote Clinic Supply Network
        </h2>
        <p className="text-xs text-slate-500">
          Last-mile access profiles, cold-chain readiness, and catchment coverage
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {clinics.map((clinic) => {
          const urgentCount = urgentCountByClinicId.get(clinic.id) ?? 0;

          return (
            <article
              key={clinic.id}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{clinic.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {clinic.region} · {clinic.distanceKm} km from hub ·{' '}
                      {formatNumber(clinic.catchmentPopulation)} residents
                    </span>
                  </p>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                    urgentCount > 0 ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {urgentCount > 0 ? `${urgentCount} SKUs at risk` : 'All SKUs nominal'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <span className="block text-slate-500">Access Route</span>
                  <span className="mt-0.5 block font-medium text-slate-800">
                    {getAccessConditionLabel(clinic.accessCondition)}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Base Lead Time</span>
                  <span className="mt-0.5 block font-mono tabular-nums font-medium text-slate-800">
                    {clinic.baseLeadTimeDays} days
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Cold Chain</span>
                  <span className="mt-0.5 inline-flex items-center gap-1 font-medium text-slate-800">
                    {clinic.coldChainCapable ? (
                      <>
                        <Snowflake className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                        <span>Solar 2-8°C</span>
                      </>
                    ) : (
                      <span>Ambient Only</span>
                    )}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-500">
                Field Coordinator: <span className="text-slate-700">{clinic.coordinatorName}</span>
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
