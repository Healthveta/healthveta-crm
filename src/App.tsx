import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import {
  addLeadNote,
  batchImportLeads,
  createLead,
  deleteLead,
  subscribeToLeads,
  updateLead,
  updateLeadFollowUp,
  updateLeadStage,
} from './services/leadsService';
import { exportLeadsToCsv } from './lib/csv';
import { getTodayIsoDate } from './lib/validation';
import type {
  CurrencyCode,
  Lead,
  LeadFormValues,
  LeadStage,
  NoteType,
} from './types/lead';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SidebarLayout, type CrmRoute } from './components/SidebarLayout';
import { DashboardView } from './components/DashboardView';
import { PipelineView } from './components/PipelineView';
import { LeadsTableView } from './components/LeadsTableView';
import { LeadDetailDrawer } from './components/LeadDetailDrawer';
import { QuickAddModal } from './components/QuickAddModal';
import { CsvImportModal } from './components/CsvImportModal';
import { ProposalModal } from './components/ProposalModal';
import { PinLockScreen } from './components/PinLockScreen';

function resolveRoute(pathname: string): CrmRoute {
  if (pathname === '/pipeline') return '/pipeline';
  if (pathname === '/leads') return '/leads';
  return '/';
}

const CURRENCY_PREF_KEY = 'healthveta_display_currency';
const LOCK_PREF_KEY = 'healthveta_crm_unlocked';

function CrmWorkspace({ onLock }: { onLock: () => void }) {
  const [route, setRoute] = useState<CrmRoute>(() => resolveRoute(window.location.pathname));
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [proposalLead, setProposalLead] = useState<Lead | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);

  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_PREF_KEY);
      return saved === 'CAD' ? 'CAD' : 'INR';
    } catch {
      return 'INR';
    }
  });

  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'err' } | null>(null);

  const notify = (message: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ message, kind });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (nextRoute: CrmRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    setRoute(nextRoute);
  };

  // Live Firestore subscription directly on mount
  useEffect(() => {
    setLeadsLoading(true);
    setFirestoreError(null);

    const unsubscribe = subscribeToLeads(
      (items) => {
        setLeads(items);
        setLeadsLoading(false);
      },
      (err) => {
        setLeadsLoading(false);
        setFirestoreError(err.message);
      },
    );

    return unsubscribe;
  }, []);

  const handleCurrencyChange = (next: CurrencyCode) => {
    setDisplayCurrency(next);
    try {
      localStorage.setItem(CURRENCY_PREF_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  if (firestoreError) {
    throw new Error(firestoreError);
  }

  const today = getTodayIsoDate();
  const dueCount = leads.filter(
    (l) =>
      l.stage !== 'Won' &&
      l.stage !== 'Lost' &&
      Boolean(l.nextFollowUpDate) &&
      l.nextFollowUpDate <= today,
  ).length;

  const selectedLead = selectedLeadId
    ? leads.find((l) => l.id === selectedLeadId) ?? null
    : null;

  const handleCreateLead = async (values: Partial<LeadFormValues>) => {
    await createLead(values);
    notify(`Added ${values.clinicName || 'clinic'} to CRM`);
  };

  const handleSaveLead = async (leadId: string, values: Partial<LeadFormValues>) => {
    await updateLead(leadId, values);
    notify('Saved clinic updates');
  };

  const handleMoveStage = async (leadId: string, newStage: LeadStage) => {
    await updateLeadStage(leadId, newStage);
    notify(`Moved lead to ${newStage}`);
  };

  const handleMarkDone = async (lead: Lead) => {
    await updateLeadFollowUp(
      lead.id,
      '',
      lead.notes,
      `Follow-up completed (${today})`,
      'call',
    );
    notify(`Marked ${lead.clinicName} follow-up done`);
  };

  const handleReschedule = async (lead: Lead, newDate: string) => {
    await updateLeadFollowUp(
      lead.id,
      newDate,
      lead.notes,
      `Follow-up rescheduled to ${newDate}`,
      'note',
    );
    notify(`Rescheduled ${lead.clinicName} to ${newDate}`);
  };

  const handleAddNote = async (lead: Lead, text: string, type: NoteType) => {
    await addLeadNote(lead.id, lead.notes, text, type);
    notify('Activity note logged');
  };

  const handleDeleteLead = async (leadId: string) => {
    await deleteLead(leadId);
    setSelectedLeadId(null);
    notify('Clinic lead deleted');
  };

  const handleExportCsv = (rowsToExport: Lead[]) => {
    const csv = exportLeadsToCsv(rowsToExport);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `healthveta-leads-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Exported ${rowsToExport.length} leads to CSV`);
  };

  const handleImportCsv = async (items: LeadFormValues[]) => {
    const count = await batchImportLeads(items);
    notify(`Imported ${count} clinic leads`);
  };

  return (
    <>
      <div className="print:hidden">
        <SidebarLayout
          route={route}
          onNavigate={navigate}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
          onLock={onLock}
          dueCount={dueCount}
          displayCurrency={displayCurrency}
          onCurrencyChange={handleCurrencyChange}
        >
          {route === '/' && (
            <DashboardView
              leads={leads}
              loading={leadsLoading}
              displayCurrency={displayCurrency}
              onSelectLead={(l) => setSelectedLeadId(l.id)}
              onMarkDone={handleMarkDone}
              onReschedule={handleReschedule}
              onOpenQuickAdd={() => setQuickAddOpen(true)}
              onOpenCsvImport={() => setCsvImportOpen(true)}
              onNavigate={navigate}
            />
          )}

          {route === '/pipeline' && (
            <PipelineView
              leads={leads}
              loading={leadsLoading}
              displayCurrency={displayCurrency}
              onSelectLead={(l) => setSelectedLeadId(l.id)}
              onMoveStage={handleMoveStage}
              onOpenQuickAdd={() => setQuickAddOpen(true)}
            />
          )}

          {route === '/leads' && (
            <LeadsTableView
              leads={leads}
              loading={leadsLoading}
              onSelectLead={(l) => setSelectedLeadId(l.id)}
              onExportCsv={handleExportCsv}
              onOpenCsvImport={() => setCsvImportOpen(true)}
              onOpenQuickAdd={() => setQuickAddOpen(true)}
            />
          )}
        </SidebarLayout>

        <LeadDetailDrawer
          lead={selectedLead}
          allLeads={leads}
          onClose={() => setSelectedLeadId(null)}
          onSave={handleSaveLead}
          onAddNote={handleAddNote}
          onDelete={handleDeleteLead}
          onSelectLead={(l) => setSelectedLeadId(l.id)}
          onOpenProposal={(leadSnapshot) => setProposalLead(leadSnapshot)}
        />

        <QuickAddModal
          open={quickAddOpen}
          allLeads={leads}
          defaultCurrency={displayCurrency}
          onClose={() => setQuickAddOpen(false)}
          onCreate={handleCreateLead}
          onOpenExistingLead={(l) => setSelectedLeadId(l.id)}
        />

        <CsvImportModal
          open={csvImportOpen}
          existingLeads={leads}
          onClose={() => setCsvImportOpen(false)}
          onImport={handleImportCsv}
        />

        {toast && (
          <div
            role="status"
            className={`fixed bottom-20 left-4 md:bottom-6 md:left-[272px] z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg shadow-lg border text-xs font-semibold ${
              toast.kind === 'err'
                ? 'bg-red-50 border-red-200 text-[#DC2626]'
                : 'bg-[#0B2545] border-[#0B2545] text-white'
            }`}
          >
            {toast.kind === 'err' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#3B82F6] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>

      <ProposalModal
        lead={proposalLead}
        onClose={() => setProposalLead(null)}
      />
    </>
  );
}

export default function App() {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCK_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleUnlock = () => {
    try {
      localStorage.setItem(LOCK_PREF_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setUnlocked(true);
  };

  const handleLock = () => {
    try {
      localStorage.removeItem(LOCK_PREF_KEY);
    } catch {
      // ignore storage errors
    }
    setUnlocked(false);
  };

  return (
    <ErrorBoundary>
      {unlocked ? (
        <CrmWorkspace onLock={handleLock} />
      ) : (
        <PinLockScreen onUnlock={handleUnlock} />
      )}
    </ErrorBoundary>
  );
}
