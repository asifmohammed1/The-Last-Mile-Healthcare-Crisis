import { AlertOctagon, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { RiskLevel } from '../types/inventory.ts';
import { getRiskLabel } from '../utils/format.ts';

interface RiskIndicatorProps {
  readonly risk: RiskLevel;
  readonly compact?: boolean;
}

/**
 * Accessible, zero-pill semantic risk indicator pairing explicit text with a
 * distinct icon so clinical urgency is never communicated by color alone.
 */
export function RiskIndicator({ risk, compact = false }: RiskIndicatorProps) {
  const label = getRiskLabel(risk);

  switch (risk) {
    case RiskLevel.STOCKOUT:
      return (
        <span className="inline-flex items-center gap-1.5 text-red-700 font-semibold whitespace-nowrap shrink-0">
          <AlertOctagon className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
          <span className={compact ? 'text-xs' : 'text-sm'}>{label}</span>
        </span>
      );
    case RiskLevel.CRITICAL:
      return (
        <span className="inline-flex items-center gap-1.5 text-red-700 font-medium whitespace-nowrap shrink-0">
          <AlertTriangle className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
          <span className={compact ? 'text-xs' : 'text-sm'}>{label}</span>
        </span>
      );
    case RiskLevel.WARNING:
      return (
        <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium whitespace-nowrap shrink-0">
          <Clock className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
          <span className={compact ? 'text-xs' : 'text-sm'}>{label}</span>
        </span>
      );
    case RiskLevel.HEALTHY:
      return (
        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium whitespace-nowrap shrink-0">
          <CheckCircle2 className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
          <span className={compact ? 'text-xs' : 'text-sm'}>{label}</span>
        </span>
      );
  }
}
