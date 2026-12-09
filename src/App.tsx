import { lazy, Suspense, useCallback, useState } from 'react';
import { ActiveView, type InventoryForecast } from './types/inventory.ts';
import { useInventoryStore } from './hooks/useInventoryStore.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { ToastBanner } from './components/ToastBanner.tsx';
import type { ModalRequest } from './components/StockActionModal.tsx';

const InventoryView = lazy(() =>
  import('./components/InventoryView.tsx').then((m) => ({ default: m.InventoryView }))
);
const DispatchView = lazy(() =>
  import('./components/DispatchView.tsx').then((m) => ({ default: m.DispatchView }))
);
const AuditLogView = lazy(() =>
  import('./components/AuditLogView.tsx').then((m) => ({ default: m.AuditLogView }))
);
const StockActionModal = lazy(() =>
  import('./components/StockActionModal.tsx').then((m) => ({ default: m.StockActionModal }))
);

function ViewLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading view"
      className="bg-white border border-slate-200 rounded-lg p-8 space-y-4"
    >
      <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
      <div className="h-36 w-full bg-slate-100 rounded animate-pulse" />
    </div>
  );
}

function MedReachWorkspace() {
  const {
    state,
    scenario,
    setScenario,
    forecasts,
    summary,
    toastMessage,
    dismissToast,
    dispenseStock,
    restockStock,
    createDispatch,
    advanceDispatchStatus,
    addMedicineItem,
    resetDemoData,
  } = useInventoryStore();

  const [activeView, setActiveView] = useState<ActiveView>(ActiveView.OVERVIEW);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalRequest, setModalRequest] = useState<ModalRequest | null>(null);

  const handleOpenDispense = useCallback((forecast: InventoryForecast) => {
    setModalRequest({ kind: 'dispense', forecast });
  }, []);

  const handleOpenRestock = useCallback((forecast: InventoryForecast) => {
    setModalRequest({ kind: 'restock', forecast });
  }, []);

  const handleOpenDispatch = useCallback((forecast: InventoryForecast) => {
    setModalRequest({ kind: 'dispatch', forecast });
  }, []);

  const urgentCount =
    summary.stockoutCount + summary.criticalCount + summary.warningCount;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-teal-700 focus:text-white focus:rounded-md focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        urgentCount={urgentCount}
        activeDispatchCount={summary.activeDispatchCount}
        clinicCount={state.clinics.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={() => setModalRequest({ kind: 'quick-log' })}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto outline-none"
        >
          {activeView === ActiveView.OVERVIEW && (
            <OverviewView
              forecasts={forecasts}
              summary={summary}
              scenario={scenario}
              onChangeScenario={setScenario}
              onRequestDispatch={handleOpenDispatch}
              onOpenDispense={handleOpenDispense}
              onNavigateInventory={() => setActiveView(ActiveView.INVENTORY)}
            />
          )}

          <Suspense fallback={<ViewLoadingFallback />}>
            {activeView === ActiveView.INVENTORY && (
              <InventoryView
                forecasts={forecasts}
                clinics={state.clinics}
                onDispense={handleOpenDispense}
                onRestock={handleOpenRestock}
                onDispatch={handleOpenDispatch}
                onAddMedicine={() => setModalRequest({ kind: 'add-medicine' })}
              />
            )}

            {activeView === ActiveView.DISPATCH && (
              <DispatchView
                clinics={state.clinics}
                forecasts={forecasts}
                orders={state.orders}
                onAdvanceStatus={advanceDispatchStatus}
              />
            )}

            {activeView === ActiveView.AUDIT && (
              <AuditLogView
                entries={state.auditLog}
                onRequestReset={() => setModalRequest({ kind: 'confirm-reset' })}
              />
            )}
          </Suspense>
        </main>
      </div>

      {modalRequest && (
        <Suspense fallback={null}>
          <StockActionModal
            request={modalRequest}
            clinics={state.clinics}
            forecasts={forecasts}
            onClose={() => setModalRequest(null)}
            onDispense={dispenseStock}
            onRestock={restockStock}
            onCreateDispatch={createDispatch}
            onAddMedicine={addMedicineItem}
            onConfirmReset={resetDemoData}
          />
        </Suspense>
      )}

      <ToastBanner message={toastMessage} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MedReachWorkspace />
    </ErrorBoundary>
  );
}
