/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { History, Calendar, Trash2, ArrowUpRight, ShieldAlert, Sparkles } from "lucide-react";
import { FullAnalysisReport } from "../types";

interface HistoryTabProps {
  onSelectReport: (report: FullAnalysisReport) => void;
  activeReport?: FullAnalysisReport;
}

export default function HistoryTab({ onSelectReport, activeReport }: HistoryTabProps) {
  const [historyList, setHistoryList] = React.useState<FullAnalysisReport[]>([]);

  // Load history from localStorage
  const loadHistory = () => {
    try {
      const stored = localStorage.getItem("abuzi_reports_history");
      if (stored) {
        const parsed: FullAnalysisReport[] = JSON.parse(stored);
        // Sort newest first
        parsed.sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime());
        setHistoryList(parsed);
      }
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  React.useEffect(() => {
    loadHistory();
    
    // Add window listener to reload if other modules update it
    window.addEventListener("abuzi_history_updated", loadHistory);
    return () => {
      window.removeEventListener("abuzi_history_updated", loadHistory);
    };
  }, []);

  const deleteReport = (analyzedAt: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const stored = localStorage.getItem("abuzi_reports_history");
      if (stored) {
        const parsed: FullAnalysisReport[] = JSON.parse(stored);
        const filtered = parsed.filter(item => item.analyzedAt !== analyzedAt);
        localStorage.setItem("abuzi_reports_history", JSON.stringify(filtered));
        setHistoryList(filtered);
        
        // Dispatch history change window event
        window.dispatchEvent(new Event("abuzi_history_updated"));
      }
    } catch (err) {
      console.error("Failed to delete history item:", err);
    }
  };

  return (
    <div className="fade-in space-y-6" id="history-container">
      {/* Title block */}
      <div className="border-b border-navy-100 pb-4">
        <h2 className="font-display text-2xl font-bold text-navy-500 flex items-center gap-2">
          <History className="w-6 h-6 text-gold-400" />
          Riwayat Analisis Sesi Klien
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Daftar seluruh sejarah scan dan pengkajian klien yang terekam aman secara lokal pada peramban web (browser) ini.
        </p>
      </div>

      {historyList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-navy-100 rounded-3xl min-h-[300px]">
          <div className="w-12 h-12 rounded-2xl bg-navy-50 flex items-center justify-center text-navy-400 mb-4 animate-pulse">
            <History className="w-6 h-6" />
          </div>
          <h3 className="font-semibold text-lg text-navy-500">Belum Ada Riwayat Sesi</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm">
            Riwayat pindaian dan data kuesioner otomatis terekam di sini seketika analisis integratif AI berhasil diselesaikan.
          </p>
        </div>
      ) : (
        <div className="grid gap-4" id="history-list-grid">
          {historyList.map((item) => {
            const isActive = activeReport?.analyzedAt === item.analyzedAt;
            return (
              <div
                key={item.analyzedAt}
                onClick={() => onSelectReport(item)}
                className={`p-5 rounded-3xl border transition duration-200 cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${
                  isActive
                    ? "border-gold-400 bg-gold-50/45 shadow-sm ring-1 ring-gold-200"
                    : "border-gray-150 bg-white hover:bg-gray-50/50 hover:border-navy-100 hover:shadow-xs"
                }`}
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-navy-550">{item.clientName || "Klien Anonim"}</span>
                    {isActive && (
                      <span className="text-[9px] font-bold bg-gold-400 text-white px-2 py-0.5 rounded-full font-mono uppercase">Sesi Aktif</span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500 font-sans">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-navy-300" /> {new Date(item.analyzedAt).toLocaleString("id-ID")}
                    </span>

                    {item.assessment && (
                      <span className="bg-navy-50 text-navy-600 px-2 py-0.5 rounded text-[10px] font-semibold">
                        Intensitas: {item.assessment.intensitas}/10
                      </span>
                    )}

                    {item.scanResult && (
                      <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-[10px] font-semibold">
                        Visual Tension: {item.scanResult.tension_level}
                      </span>
                    )}
                  </div>

                  {item.assessment?.keluhanUtama && (
                    <p className="text-xs text-gray-600 font-sans leading-relaxed line-clamp-1 italic">
                      "{item.assessment.keluhanUtama}"
                    </p>
                  )}
                </div>

                <div className="flex gap-2 self-end sm:self-auto">
                  <button
                    onClick={() => onSelectReport(item)}
                    id={`btn-load-session-${item.analyzedAt.substring(0,8)}`}
                    className="p-2.5 rounded-xl border border-navy-200 hover:bg-navy-50 text-navy-500 hover:text-navy-600 transition flex items-center gap-1 text-xs font-bold cursor-pointer"
                  >
                    Muat Sesi <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => deleteReport(item.analyzedAt, e)}
                    id={`btn-delete-session-${item.analyzedAt.substring(0,8)}`}
                    className="p-2.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-500 hover:text-red-600 transition cursor-pointer"
                    title="Hapus Sesi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
