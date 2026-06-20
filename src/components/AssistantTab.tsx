/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Hammer, Copy, Check, Target, ChevronRight, HelpCircle, Eye, ClipboardCheck } from "lucide-react";
import { HypnotherapyRecommendation } from "../types";

interface AssistantTabProps {
  recommendation?: HypnotherapyRecommendation;
}

export default function AssistantTab({ recommendation }: AssistantTabProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({});

  if (!recommendation) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-navy-100 rounded-3xl min-h-[300px]">
        <div className="w-12 h-12 rounded-2xl bg-navy-50 flex items-center justify-center text-navy-400 mb-4 animate-pulse">
          <Hammer className="w-6 h-6" />
        </div>
        <h3 className="font-semibold text-lg text-navy-500">Rekomendasi Belum Diproses</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-sm">
          Sila isi formulir <strong>Emotional Assessment</strong> terlebih dahulu, lalu klik tombol analisis untuk membuka rancangan rekomendasi teknik hipnoterapi ini.
        </p>
      </div>
    );
  }

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const toggleQuestion = (idx: number) => {
    setCheckedQuestions((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  return (
    <div className="fade-in space-y-6" id="hypno-assistant-content">
      {/* Title block */}
      <div className="border-b border-navy-100 pb-4">
        <h2 className="font-display text-2xl font-bold text-navy-500 flex items-center gap-2">
          <Hammer className="w-6 h-6 text-gold-400" />
          Hypnotherapy Assistant
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Rencana rancangan dan alur strategi terapi bawah sadar yang dibuat presisi untuk mendobrak akar permasalahan klien.
        </p>
      </div>

      <div className="grid md:grid-cols-5 gap-6">
        {/* Core Strategy Plans - 3 cols */}
        <div className="md:col-span-3 space-y-6">
          
          {/* Section: Tujuan & Fokus */}
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4" id="goals-focus-card">
            <h3 className="font-bold text-base text-navy-500 flex items-center gap-2 border-b border-gray-50 pb-3">
              <Target className="w-5 h-5 text-gold-500" />
              Tujuan & Fokus Intervensi
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-navy-50 bg-opacity-40 border border-navy-100/60 space-y-1">
                <span className="text-[10px] uppercase tracking-wider font-bold text-navy-450 block">Tujuan Utama Sesi</span>
                <p className="text-xs text-gray-700 leading-relaxed font-sans">{recommendation.tujuanTerapi}</p>
              </div>
              <div className="p-4 rounded-xl bg-gold-50 bg-opacity-40 border border-gold-200/50 space-y-1">
                <span className="text-[10px] uppercase tracking-wider font-bold text-gold-650 block">Pemberatan / Fokus Fokus</span>
                <p className="text-xs text-gray-700 leading-relaxed font-sans">{recommendation.fokusIntervensi}</p>
              </div>
            </div>
          </div>

          {/* Section: Recommended Techniques */}
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4" id="techniques-list-card">
            <h3 className="font-bold text-base text-navy-500 flex items-center gap-2 border-b border-gray-50 pb-3">
              <ClipboardCheck className="w-5 h-5 text-gold-500" />
              Rekomendasi Teknik Hipnoterapi & EFT
            </h3>
            <div className="space-y-4">
              {recommendation.teknik.map((tech, idx) => (
                <div key={idx} className="flex gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-white hover:border-navy-100 hover:shadow-sm transition duration-200">
                  <div className="w-7 h-7 rounded-lg bg-navy-100 text-navy-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-bold text-sm text-navy-550 flex items-center gap-1.5">
                      {tech.nama}
                    </h4>
                    <p className="text-[12px] text-gray-600 leading-relaxed font-sans">{tech.alasan}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 10 Coaching Questions - 2 cols */}
        <div className="md:col-span-2 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4" id="coaching-questions-card">
          <div className="border-b border-gray-50 pb-3 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-base text-navy-500 flex items-center gap-1.5">
                <HelpCircle className="w-5 h-5 text-gold-500" />
                10 Pertanyaan Eksplorasi
              </h3>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider block font-mono">Coaching & Intake interview</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 italic">Gunakan selama konsultasi praniskala untuk melunakkan resistensi berpikir logis klien:</p>
          
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1" id="coaching-checks">
            {recommendation.pertanyaanEksplorasi.map((q, idx) => {
              const isChecked = !!checkedQuestions[idx];
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border text-xs leading-relaxed transition flex gap-2.5 items-start ${
                    isChecked
                      ? "border-green-200 bg-green-50/30 text-gray-400 line-through decoration-gray-300"
                      : "border-gray-100 bg-gray-50/40 text-gray-700 hover:border-gray-200"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleQuestion(idx)}
                    className="w-4 h-4 rounded text-gold-500 focus:ring-gold-400 border-gray-300 mt-0.5 cursor-pointer accent-gold-500"
                  />
                  <div className="flex-1 font-medium font-sans">
                    {q}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(q, idx)}
                    className="text-gray-400 hover:text-navy-500 mt-0.5"
                    title="Salin Pertanyaan"
                  >
                    {copiedIndex === idx ? (
                      <Check className="w-3.5 h-3.5 text-green-600 animate-pulse" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
