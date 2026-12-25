import React from 'react';
import {
  LayoutDashboard,
  Kanban,
  Table2,
  Plus,
  Building2,
  Lock,
} from 'lucide-react';
import type { CurrencyCode } from '../types/lead';

export type CrmRoute = '/' | '/pipeline' | '/leads';

interface SidebarLayoutProps {
  route: CrmRoute;
  onNavigate: (route: CrmRoute) => void;
  onOpenQuickAdd: () => void;
  onLock: () => void;
  dueCount: number;
  displayCurrency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { path: CrmRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/pipeline', label: 'Pipeline', icon: Kanban },
  { path: '/leads', label: 'All Leads', icon: Table2 },
];

const ROUTE_TITLES: Record<CrmRoute, string> = {
  '/': 'Executive Overview',
  '/pipeline': 'Visual Deal Pipeline',
  '/leads': 'Master Lead Directory',
};

export function SidebarLayout({
  route,
  onNavigate,
  onOpenQuickAdd,
  onLock,
  dueCount,
  displayCurrency,
  onCurrencyChange,
  children,
}: SidebarLayoutProps) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-[248px] md:shrink-0 bg-[#0B2545] text-white md:sticky md:top-0 md:h-screen">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1D6FD6] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap">
            HealthVeta CRM
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D6FD6] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.path === '/' && dueCount > 0 && (
                  <span
                    className={`font-mono-num text-xs px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-[#3B82F6]/30 text-blue-100'
                    }`}
                  >
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-white/10 space-y-4">
          {/* Display Currency Preference */}
          <div>
            <p className="text-[11px] font-medium text-slate-400 mb-1.5">KPI Display Currency</p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white/10">
              {(['INR', 'CAD'] as CurrencyCode[]).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => onCurrencyChange(curr)}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    displayCurrency === curr
                      ? 'bg-[#1D6FD6] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {curr === 'INR' ? 'INR (₹)' : 'CAD ($)'}
                </button>
              ))}
            </div>
          </div>

          {/* Workspace Footer + Lock / Log Out */}
          <div className="pt-2 border-t border-white/10 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#1D6FD6]/30 border border-white/15 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 text-blue-200" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">HealthVeta Agency</p>
                <p className="text-[11px] text-slate-400 truncate">Signed in as SRV</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLock}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 hover:text-white transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock / Log Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
        {/* Top Workspace Header */}
        <header className="bg-white border-b border-[#E2E8F0] px-4 md:px-7 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-7 h-7 rounded-md bg-[#0B2545] flex md:hidden items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#475569] hidden sm:flex">
                <span>HealthVeta</span>
                <span aria-hidden="true">/</span>
                <span>{ROUTE_TITLES[route]}</span>
              </div>
              <h1 className="font-display text-base md:text-lg font-bold text-[#0B2545] truncate">
                {ROUTE_TITLES[route]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Mobile currency toggle */}
            <button
              type="button"
              onClick={() => onCurrencyChange(displayCurrency === 'INR' ? 'CAD' : 'INR')}
              className="md:hidden px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0B2545] whitespace-nowrap cursor-pointer"
            >
              {displayCurrency}
            </button>

            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs md:text-sm font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Add Lead</span>
            </button>

            <button
              type="button"
              onClick={onLock}
              title="Lock / Log Out"
              aria-label="Lock / Log Out"
              className="md:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0B2545] cursor-pointer"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-7 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 bg-[#0B2545] border-t border-white/10 z-30 grid grid-cols-3 h-14"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                active ? 'text-white bg-[#1D6FD6]/30' : 'text-slate-300'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {item.path === '/' && dueCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 bg-[#3B82F6] text-white text-[9px] font-mono-num px-1 rounded">
                    {dueCount}
                  </span>
                )}
              </div>
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Always-accessible Floating Quick-Add Button (mobile only) */}
      <button
        type="button"
        onClick={onOpenQuickAdd}
        aria-label="Quick add clinic lead"
        className="md:hidden fixed bottom-[70px] right-4 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#1D6FD6] hover:bg-[#1557B0] text-white text-sm font-semibold shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
