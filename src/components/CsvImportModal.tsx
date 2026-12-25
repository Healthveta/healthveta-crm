import React, { useMemo, useState } from 'react';
import { X, Upload, CheckCircle2, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import type { Lead, LeadFormValues } from '../types/lead';
import { mapCsvToLeadForms } from '../lib/csv';
import { findDuplicateLeads } from '../lib/validation';

interface CsvImportModalProps {
  open: boolean;
  existingLeads: Lead[];
  onClose: () => void;
  onImport: (items: LeadFormValues[]) => Promise<void>;
}

export function CsvImportModal({
  open,
  existingLeads,
  onClose,
  onImport,
}: CsvImportModalProps) {
  const [parsedRows, setParsedRows] = useState<LeadFormValues[]>([]);
  const [fileName, setFileName] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const analyzed = useMemo(() => {
    const unique: LeadFormValues[] = [];
    const duplicates: LeadFormValues[] = [];

    for (const row of parsedRows) {
      const matches = findDuplicateLeads(existingLeads, {
        phone: row.phone,
        whatsapp: row.whatsapp,
        website: row.website,
      });
      if (matches.length > 0) {
        duplicates.push(row);
      } else {
        unique.push(row);
      }
    }
    return { unique, duplicates };
  }, [existingLeads, parsedRows]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setParseError(null);

    try {
      const text = await file.text();
      const mapped = mapCsvToLeadForms(text);
      if (mapped.length === 0) {
        setParseError(
          'No valid clinic rows found. Ensure your CSV has a header row with at least a Clinic Name or Name column.',
        );
      }
      setParsedRows(mapped);
    } catch {
      setParseError('Could not read the selected CSV file.');
      setParsedRows([]);
    }
  };

  const toImport = skipDuplicates ? analyzed.unique : parsedRows;

  const handleConfirmImport = async () => {
    if (toImport.length === 0) return;
    setImporting(true);
    try {
      await onImport(toImport);
      setParsedRows([]);
      setFileName('');
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#0B2545]/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="csv-import-title"
        className="relative z-10 w-full max-w-xl bg-white border border-[#E2E8F0] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#1D6FD6]" />
            <div>
              <h2 id="csv-import-title" className="font-display text-base font-bold text-[#0B2545]">
                Import Clinic Leads CSV
              </h2>
              <p className="text-xs text-[#475569]">
                Supports scraped Google Maps lists and HealthVeta CSV exports
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#0B2545] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto crm-scroll">
          <label className="block border border-dashed border-[#3B82F6] bg-[#EFF6FF]/60 hover:bg-[#EFF6FF] rounded-xl p-6 text-center cursor-pointer transition-colors">
            <Upload className="w-6 h-6 text-[#1D6FD6] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#0B2545]">
              {fileName ? fileName : 'Choose a .csv file to upload'}
            </p>
            <p className="text-xs text-[#475569] mt-1">
              Recognizes columns like Clinic Name / Name, Specialty / Category, Area / Address, Phone, Website, Google Maps URL
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {parseError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]">
              {parseError}
            </div>
          )}

          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="font-mono-num text-lg font-bold text-[#0B2545]">
                    {parsedRows.length}
                  </p>
                  <p className="text-[11px] text-[#475569]">Rows Parsed</p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <p className="font-mono-num text-lg font-bold text-[#16A34A]">
                    {analyzed.unique.length}
                  </p>
                  <p className="text-[11px] text-emerald-800">New Clinics</p>
                </div>
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <p className="font-mono-num text-lg font-bold text-[#D97706]">
                    {analyzed.duplicates.length}
                  </p>
                  <p className="text-[11px] text-amber-800">Duplicates</p>
                </div>
              </div>

              {analyzed.duplicates.length > 0 && (
                <label className="flex items-center gap-2.5 p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-[#0B2545] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="rounded border-slate-300 text-[#1D6FD6]"
                  />
                  <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>
                    Skip {analyzed.duplicates.length} duplicate clinics matching existing phone or website
                  </span>
                </label>
              )}

              <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#475569]">
                  Preview (first {Math.min(5, toImport.length)} of {toImport.length} to import)
                </div>
                <div className="divide-y divide-[#E2E8F0]">
                  {toImport.slice(0, 5).map((item, idx) => (
                    <div key={idx} className="px-3 py-2 flex items-center justify-between text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0B2545] truncate">{item.clinicName}</p>
                        <p className="text-[#475569] truncate">
                          {item.specialty} · {item.area || item.market}
                        </p>
                      </div>
                      <span className="font-mono-num text-[#475569] shrink-0 ml-2">
                        {item.phone || 'No phone'}
                      </span>
                    </div>
                  ))}
                  {toImport.length === 0 && (
                    <div className="p-4 text-center text-xs text-[#475569]">
                      All rows in this CSV already exist in your CRM.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0B2545] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || toImport.length === 0}
            onClick={handleConfirmImport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {importing ? 'Importing...' : `Import ${toImport.length} Clinics`}
          </button>
        </div>
      </div>
    </div>
  );
}
