import { useCallback, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { ActiveView, InventoryForecast } from './types/inventory.ts';
import { useInventoryStore } from './hooks/useInventoryStore.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { InventoryView } from './components/InventoryView.tsx';
import { DispatchView } from './components/DispatchView.tsx';
import { AuditLogView } from './components/AuditLogView.tsx';
import { ModalRequest, StockActionModal } from './components/StockActionModal.tsx';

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
        </main>
      </div>

      {modalRequest && (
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
      )}

      {/* Accessible polite live-region notification toast */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-50 max-w-sm w-full pointer-events-none"
      >
        {toastMessage && (
          <div className="pointer-events-auto flex items-center justify-between gap-3 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-md text-sm">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{toastMessage}</span>
            </span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-white rounded cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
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
