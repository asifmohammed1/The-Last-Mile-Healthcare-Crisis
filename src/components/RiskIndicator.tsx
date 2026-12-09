import type { ComponentType } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { RiskLevel } from '../types/inventory.ts';
import { getRiskLabel } from '../utils/format.ts';

interface RiskIndicatorProps {
  readonly risk: RiskLevel;
  readonly compact?: boolean;
}

interface RiskVisualSpec {
  readonly Icon: ComponentType<{ readonly className?: string; readonly 'aria-hidden'?: boolean }>;
  readonly toneClass: string;
}

const RISK_VISUALS: Readonly<Record<RiskLevel, RiskVisualSpec>> = {
  [RiskLevel.STOCKOUT]: {
    Icon: AlertOctagon,
    toneClass: 'text-red-700 font-semibold',
  },
  [RiskLevel.CRITICAL]: {
    Icon: AlertTriangle,
    toneClass: 'text-red-700 font-medium',
  },
  [RiskLevel.WARNING]: {
    Icon: Clock,
    toneClass: 'text-amber-700 font-medium',
  },
  [RiskLevel.HEALTHY]: {
    Icon: CheckCircle2,
    toneClass: 'text-emerald-700 font-medium',
  },
};

/**
 * Accessible, zero-pill semantic risk indicator pairing explicit text with a
 * distinct icon so clinical urgency is never communicated by color alone.
 */
export function RiskIndicator({ risk, compact = false }: RiskIndicatorProps) {
  const { Icon, toneClass } = RISK_VISUALS[risk];
  const iconClass = compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0';
  const textClass = compact ? 'text-xs' : 'text-sm';

  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${toneClass}`}>
      <Icon className={iconClass} aria-hidden={true} />
      <span className={textClass}>{getRiskLabel(risk)}</span>
    </span>
  );
}
