/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Lightbulb, Info, MoveRight, Flame, Heart, ShieldAlert, Sparkles } from "lucide-react";
import { EmotionalInsight } from "../types";

interface InsightTabProps {
  insight?: EmotionalInsight;
}

export default function InsightTab({ insight }: InsightTabProps) {
  if (!insight) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-navy-100 rounded-3xl min-h-[300px]">
        <div className="w-12 h-12 rounded-2xl bg-navy-50 flex items-center justify-center text-navy-400 mb-4 animate-pulse">
          <Lightbulb className="w-6 h-6" />
        </div>
        <h3 className="font-semibold text-lg text-navy-500">Analisis Belum Diproses</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-sm">
          Sila isi formulir <strong>Emotional Assessment</strong> terlebih dahulu, lalu klik tombol analisis untuk membuka wawasan emosional terdalam klien.
        </p>
      </div>
    );
  }

  return (
    <div className="fade-in space-y-6" id="insights-tab-content">
      {/* Title block */}
      <div className="border-b border-navy-100 pb-4">
        <h2 className="font-display text-2xl font-bold text-navy-500 flex items-center gap-2">
          <Lightbulb className="w-6 h-6 text-gold-400 animate-pulse" />
          Emotional Insight AI™
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Wawasan psikologi hipotesis bawah sadar klien berdasarkan formulir kuesioner dan korelasi ekspresi wajah.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Ringkasan Kondisi - Full width on top block */}
        <div className="md:col-span-3 bg-navy-500 text-white p-6 rounded-3xl border-t border-gold-300 shadow-md relative overflow-hidden" id="summary-panel">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-48 h-48 bg-gold-400 opacity-10 rounded-full blur-2xl pointer-events-none"></div>
          <div className="space-y-3 relative z-10">
            <h3 className="font-bold text-base text-gold-200 flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-gold-300 animate-pulse" />
              Sintesis & Ringkasan Kondisi Saat Ini
            </h3>
            <p className="text-sm leading-relaxed text-gray-100 font-sans tracking-wide">
              {insight.ringkasanKondisi}
            </p>
          </div>
        </div>

        {/* Konflik Internal */}
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-4" id="conflicts-panel">
          <div className="flex items-center gap-2 border-b border-gray-50 pb-3">
            <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-navy-500">Konflik Internal</h4>
              <span className="text-[9px] text-gray-400 uppercase tracking-widest block font-mono">Bawah Sadar</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 italic">Negosiasi dualitas batin yang berbenturan di dalam diri:</p>
          <div className="space-y-3">
            {insight.konflikInternal.map((item, idx) => (
              <div key={idx} className="flex gap-2.5 items-start bg-orange-50 bg-opacity-30 p-3 rounded-xl border border-orange-100/50">
                <MoveRight className="w-3.5 h-3.5 text-orange-450 shrink-0 mt-0.5" />
                <p className="text-xs text-navy-800 font-semibold font-sans leading-relaxed">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Kebutuhan Emosional */}
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-4" id="needs-panel">
          <div className="flex items-center gap-2 border-b border-gray-50 pb-3">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-500">
              <Heart className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-navy-500">Kebutuhan Dasar</h4>
              <span className="text-[9px] text-gray-400 uppercase tracking-widest block font-mono">Primitif Emosi</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 italic">Aspek psikologis primer mendalam yang mendambakan kepuasan:</p>
          <div className="space-y-3">
            {insight.kebutuhanEmosional.map((item, idx) => (
              <div key={idx} className="flex gap-2.5 items-start bg-red-50 bg-opacity-30 p-3 rounded-xl border border-red-100/50">
                <CheckMarkMarker className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                <p className="text-xs text-navy-800 font-semibold font-sans leading-relaxed">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Mental Block */}
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-4" id="blocks-panel">
          <div className="flex items-center gap-2 border-b border-gray-50 pb-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-navy-500">Peluang Mental Block</h4>
              <span className="text-[9px] text-gray-400 uppercase tracking-widest block font-mono">Dinding Resistensi</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 italic">Penjaga mental atau luka yang membatasi tindakan logis:</p>
          <div className="space-y-3">
            {insight.mentalBlock.map((item, idx) => (
              <div key={idx} className="flex gap-2.5 items-start bg-amber-50 bg-opacity-30 p-3 rounded-xl border border-amber-100/50">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-navy-800 font-semibold font-sans leading-relaxed">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-navy-50/50 border border-navy-100 p-4 rounded-xl flex items-start gap-2 text-xs text-navy-600">
        <Info className="w-4 h-4 text-navy-455 shrink-0 mt-0.5" />
        <p className="leading-relaxed font-sans font-medium">
          <strong>Perhatian Profesional:</strong> Hasil pemetaan korelasi batin di atas bersifat dugaan teoritis berbasis AI (educational reference) guna mempercepat proses intervestigasi terapis. Validasilah secara bertahap bersama klien dengan mengajukan pertanyaan coaching di tab berikutnya.
        </p>
      </div>
    </div>
  );
}

// Quick inner components
function CheckMarkMarker(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
