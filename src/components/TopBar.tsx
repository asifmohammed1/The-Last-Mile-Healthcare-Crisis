import { Menu, Plus } from 'lucide-react';
import { ActiveView } from '../types/inventory.ts';

interface TopBarProps {
  readonly activeView: ActiveView;
  readonly onOpenMobileMenu: () => void;
  readonly onPrimaryAction: () => void;
}

const VIEW_TITLES: Readonly<Record<ActiveView, string>> = {
  [ActiveView.OVERVIEW]: 'Predictive Overview',
  [ActiveView.INVENTORY]: 'Clinic Inventory',
  [ActiveView.DISPATCH]: 'Resupply & Clinics',
  [ActiveView.AUDIT]: 'Audit Ledger',
};

/**
 * Clean SaaS Top Bar following the strict breadcrumb + single primary CTA contract.
 */
export function TopBar({ activeView, onOpenMobileMenu, onPrimaryAction }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden min-h-10 min-w-10 inline-flex items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
            MedReach
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="text-base font-semibold text-slate-900 truncate">
            {VIEW_TITLES[activeView]}
          </h1>
        </nav>
      </div>

      <button
        type="button"
        onClick={onPrimaryAction}
        className="min-h-10 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Log Stock Update</span>
      </button>
    </header>
  );
}
