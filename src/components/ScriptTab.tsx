/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Speech, Copy, Check, Info, FileText, ChevronRight, HelpCircle } from "lucide-react";
import { ScriptRecommendation } from "../types";

interface ScriptTabProps {
  script?: ScriptRecommendation;
}

export default function ScriptTab({ script }: ScriptTabProps) {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  if (!script) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-navy-100 rounded-3xl min-h-[300px]">
        <div className="w-12 h-12 rounded-2xl bg-navy-50 flex items-center justify-center text-navy-400 mb-4 animate-pulse">
          <Speech className="w-6 h-6" />
        </div>
        <h3 className="font-semibold text-lg text-navy-500">Draf Naskah Belum Diproses</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-sm">
          Sila isi formulir <strong>Emotional Assessment</strong> terlebih dahulu, lalu klik tombol analisis untuk menghasilkan naskah sugesti terapeutik kustom untuk klien Anda.
        </p>
      </div>
    );
  }

  const copyToClipboard = (text: string, sectionKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionKey);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  return (
    <div className="fade-in space-y-6" id="script-assistant-content">
      {/* Title block */}
      <div className="border-b border-navy-100 pb-4">
        <h2 className="font-display text-2xl font-bold text-navy-500 flex items-center gap-2">
          <Speech className="w-6 h-6 text-gold-400" />
          Script Assistant (Draf Terapeutik)
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Naskah awal berlandaskan bahasa sugesti hipnotik (Ericksonian / Klasik) dalam Bahasa Indonesia untuk diujicobakan kepada klien.
        </p>
      </div>

      {/* Meta Goal Card */}
      <div className="bg-navy-50 p-4 rounded-xl border border-navy-100 flex justify-between items-center text-xs text-navy-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-gold-500 shrink-0" />
          <p className="font-sans font-semibold">
            Fokus Utama Sesi: <span className="font-normal text-gray-700">{script.tujuanSesi}</span>
          </p>
        </div>
        <button
          onClick={() => copyToClipboard(JSON.stringify(script, null, 2), "all")}
          className="text-xs text-gold-600 hover:text-gold-700 font-bold flex items-center gap-1 transition"
        >
          {copiedSection === "all" ? (
            <>
              <Check className="w-3.5 h-3.5 text-green-600 animate-pulse" /> Terkopas!
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" /> Salin Seluruh Naskah
            </>
          )}
        </button>
      </div>

      <div className="space-y-6">
        {/* Hypnotalk Awal */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3 relative">
          <div className="flex justify-between items-center border-b border-gray-50 pb-2">
            <h3 className="font-bold text-sm text-navy-500 uppercase tracking-wider">A. Hipnotalk Awal (Rapport & Pre-Induction)</h3>
            <button
              onClick={() => copyToClipboard(script.hipnotalkAwal, "hypnotalk")}
              className="text-gray-400 hover:text-navy-500 transition"
              title="Salin Bagian Ini"
            >
              {copiedSection === "hypnotalk" ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <span className="text-[10px] text-gray-400 italic block font-mono">
            * Cues: Bacakan dengan intonasi ramah, santai, dan memberi tempo jeda hangat.
          </span>
          <div className="font-display italic text-base text-gray-800 leading-relaxed bg-gold-50/20 p-5 rounded-2xl border-l-4 border-gold-400">
            "{script.hipnotalkAwal}"
          </div>
        </div>

        {/* Somatic Exploration Questions */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
          <div className="flex justify-between items-center border-b border-gray-50 pb-2">
            <h3 className="font-bold text-sm text-navy-500 uppercase tracking-wider">B. Eksplorasi Letak Emosi di Tubuh (Somatic Bridging)</h3>
            <button
              onClick={() => copyToClipboard(script.pertanyaanEksplorasiScript.join("\n"), "somatic")}
              className="text-gray-400 hover:text-navy-500 transition"
              title="Salin Bagian Ini"
            >
              {copiedSection === "somatic" ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500">Ajukan pertanyaan ini saat klien menutup mata dan bernapas dalam untuk melacak kedudukan fisiologis emosi negatif:</p>
          <div className="space-y-2 pl-2">
            {script.pertanyaanEksplorasiScript.map((q, idx) => (
              <div key={idx} className="flex gap-2 items-center bg-gray-50 p-3 rounded-xl border border-gray-101/60 text-xs text-gray-700 font-medium font-sans">
                <ChevronRight className="w-4 h-4 text-gold-400 shrink-0" />
                <p>{q}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Sugesti Terapeutik Awal */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
          <div className="flex justify-between items-center border-b border-gray-50 pb-2">
            <h3 className="font-bold text-sm text-navy-500 uppercase tracking-wider">C. Naskah Sugesti Terapeutik (Induksi & Sugesti)</h3>
            <button
              onClick={() => copyToClipboard(script.sugestiTerapeutikAwal, "suggestion")}
              className="text-gray-400 hover:text-navy-500 transition"
              title="Salin Bagian Ini"
            >
              {copiedSection === "suggestion" ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <span className="text-[10px] text-gray-400 italic block font-mono">
            * Cues: Bacakan dengan suara perlahan, dalam, berbisik berwibawa, dan serba melambai (Deep hypnotic voice).
          </span>
          <div className="font-display text-sm md:text-base text-gray-800 leading-relaxed bg-navy-50/20 p-5 rounded-2xl border-l-4 border-navy-500 whitespace-pre-wrap">
            {script.sugestiTerapeutikAwal}
          </div>
        </div>

        {/* Future Pacing */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
          <div className="flex justify-between items-center border-b border-gray-50 pb-2">
            <h3 className="font-bold text-sm text-navy-500 uppercase tracking-wider">D. Naskah Future Pacing (Menanamkan Kesuksesan Masa Depan)</h3>
            <button
              onClick={() => copyToClipboard(script.futurePacingSederhana, "future")}
              className="text-gray-400 hover:text-navy-500 transition"
              title="Salin Bagian Ini"
            >
              {copiedSection === "future" ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <span className="text-[10px] text-gray-400 italic block font-mono">
            * Cues: Bacakan dengan nada penuh optimisme, menggerakkan visualisasi visual, membawa senyuman di wajah klien.
          </span>
          <div className="font-display italic text-sm md:text-base text-gray-800 leading-relaxed bg-gold-50/20 p-5 rounded-2xl border-l-4 border-gold-400 whitespace-pre-wrap">
            "{script.futurePacingSederhana}"
          </div>
        </div>

        {/* Tugas Rumah Klien */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
          <div className="flex justify-between items-center border-b border-gray-50 pb-2">
            <h3 className="font-bold text-sm text-navy-500 uppercase tracking-wider">E. Tugas Rumah Yang Memberdayakan (Self-Action)</h3>
            <button
              onClick={() => copyToClipboard(script.tugasRumahKlien, "homework")}
              className="text-gray-400 hover:text-navy-500 transition"
              title="Salin Bagian Ini"
            >
              {copiedSection === "homework" ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500">Berikan instruksi penugasan di rumah untuk melatih otot-otot emosi mandiri klien:</p>
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-xs text-gray-700 leading-relaxed font-sans font-medium whitespace-pre-line">
            {script.tugasRumahKlien}
          </div>
        </div>
      </div>
    </div>
  );
}
