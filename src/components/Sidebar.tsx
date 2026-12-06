import { useEffect } from 'react';
import {
  Activity,
  ClipboardList,
  History,
  Package,
  Truck,
  X,
} from 'lucide-react';
import { ActiveView } from '../types/inventory.ts';

interface SidebarProps {
  readonly activeView: ActiveView;
  readonly onSelectView: (view: ActiveView) => void;
  readonly urgentCount: number;
  readonly activeDispatchCount: number;
  readonly clinicCount: number;
  readonly mobileOpen: boolean;
  readonly onCloseMobile: () => void;
}

interface NavItemConfig {
  readonly view: ActiveView;
  readonly label: string;
  readonly icon: typeof Activity;
  readonly count?: number;
}

export function Sidebar({
  activeView,
  onSelectView,
  urgentCount,
  activeDispatchCount,
  clinicCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) {
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);
  const navItems: readonly NavItemConfig[] = [
    {
      view: ActiveView.OVERVIEW,
      label: 'Predictive Overview',
      icon: Activity,
      count: urgentCount > 0 ? urgentCount : undefined,
    },
    {
      view: ActiveView.INVENTORY,
      label: 'Clinic Inventory',
      icon: Package,
    },
    {
      view: ActiveView.DISPATCH,
      label: 'Resupply & Clinics',
      icon: Truck,
      count: activeDispatchCount > 0 ? activeDispatchCount : undefined,
    },
    {
      view: ActiveView.AUDIT,
      label: 'Audit Ledger',
      icon: History,
    },
  ];

  const handleNavigate = (view: ActiveView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64">
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          MedReach
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden min-h-10 min-w-10 inline-flex items-center justify-center rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => handleNavigate(item.view)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-10 flex items-center justify-between gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 truncate">
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="font-mono tabular-nums text-xs font-semibold text-slate-600">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-200 space-y-1">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <ClipboardList className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          <span>Regional Supply Hub</span>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          {clinicCount} remote clinics monitored · Local offline-ready storage
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 flex">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
