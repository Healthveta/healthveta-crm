import React, { useState } from 'react';
import { Lock, AlertCircle, ArrowRight } from 'lucide-react';

interface PinLockScreenProps {
  onUnlock: () => void;
}

const VALID_USERNAME = 'SRV';
const VALID_PIN = '8642';

export function PinLockScreen({ onUnlock }: PinLockScreenProps) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim().toUpperCase();
    const cleanPin = pin.trim();

    if (cleanUser !== VALID_USERNAME || cleanPin !== VALID_PIN) {
      setError('Incorrect username or 4-digit PIN. Please try again.');
      return;
    }

    setError(null);
    onUnlock();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between p-6 md:p-10">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0B2545] flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-[#0B2545]">
            HealthVeta CRM
          </span>
        </div>
        <span className="text-xs font-medium text-[#475569] flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-[#1D6FD6]" />
          Locked Workspace
        </span>
      </header>

      <main className="max-w-sm w-full mx-auto my-auto py-12">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-7 shadow-sm">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#1D6FD6] flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>

          <h1 className="font-display text-xl font-bold text-[#0B2545] tracking-tight mb-1">
            Unlock HealthVeta CRM
          </h1>
          <p className="text-xs text-[#475569] mb-6">
            Enter your username and 4-digit PIN to access the clinic pipeline.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-[#DC2626]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="crm-username"
                className="block text-xs font-semibold text-[#0B2545] mb-1.5"
              >
                Username
              </label>
              <input
                id="crm-username"
                type="text"
                autoFocus
                autoComplete="username"
                required
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter username"
                className="w-full px-3 py-2.5 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
              />
            </div>

            <div>
              <label
                htmlFor="crm-pin"
                className="block text-xs font-semibold text-[#0B2545] mb-1.5"
              >
                4-Digit PIN
              </label>
              <input
                id="crm-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="current-password"
                required
                value={pin}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setPin(digitsOnly);
                  if (error) setError(null);
                }}
                placeholder="••••"
                className="w-full px-3 py-2.5 text-sm font-mono-num tracking-[0.35em] border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] rounded-lg transition-colors cursor-pointer"
            >
              <span>Unlock Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-[#475569]">
        HealthVeta Healthcare Agency CRM
      </footer>
    </div>
  );
}
