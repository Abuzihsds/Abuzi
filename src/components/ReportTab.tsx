/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Download, Printer, ShieldAlert, CheckCircle, FileText, Calendar, User, UserCheck, Chrome, ExternalLink, LogOut, RefreshCw, FileEdit, CheckCircle2 } from "lucide-react";
import { FullAnalysisReport } from "../types";
import { generatePdfReport } from "../utils/pdfGenerator";
import { initAuth, googleSignIn, logout } from "../utils/firebaseAuth";
import { createGoogleDoc, exportGoogleDoc } from "../utils/googleWorkspace";
import { User as FirebaseUser } from "firebase/auth";

interface ReportTabProps {
  report?: FullAnalysisReport;
  clientName: string;
  setClientName: (name: string) => void;
}

export default function ReportTab({ report, clientName, setClientName }: ReportTabProps) {
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [isCreatingDoc, setIsCreatingDoc] = useState(false);
  const [createdDocId, setCreatedDocId] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState<"pdf" | "docx" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Initialize auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
        setIsAuthLoading(false);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
        setIsAuthLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  if (!report || (!report.scanResult && !report.assessment)) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-navy-100 rounded-3xl min-h-[300px]">
        <div className="w-12 h-12 rounded-2xl bg-navy-50 flex items-center justify-center text-navy-400 mb-4 animate-pulse">
          <FileText className="w-6 h-6" />
        </div>
        <h3 className="font-semibold text-lg text-navy-500">Laporan Belum Terintegrasi</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-sm">
          Untuk mendapatkan laporan integratif premium, pastikan Anda telah melakukan minimal salah satu aktivitas: <strong>Facial Emotional Scan</strong> atau mengisi formulir <strong>Emotional Assessment</strong>.
        </p>
        <div className="mt-4 max-w-xs w-full">
          <label className="block text-[10px] uppercase font-bold text-navy-450 mb-1.5 text-left">Nama Lengkap Klien:</label>
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Masukkan Nama Klien..."
            className="w-full text-xs p-3 border border-gray-200 rounded-xl focus:border-navy-400 focus:outline-none bg-white font-sans text-gray-700"
          />
        </div>
      </div>
    );
  }

  const handleDownloadPdf = () => {
    generatePdfReport(report);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleConnectGoogle = async () => {
    try {
      setErrorMessage(null);
      setIsAuthLoading(true);
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setGoogleToken(res.accessToken);
        setSuccessMessage("Berhasil terhubung dengan Google Workspace Anda!");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menghubungkan ke Google Docs. Pastikan popup diperbolehkan.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    try {
      setErrorMessage(null);
      setSuccessMessage(null);
      await logout();
      setGoogleUser(null);
      setGoogleToken(null);
      setCreatedDocId(null);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal memutuskan sambungan dari Google.");
    }
  };

  const handleCreateGoogleDocs = async () => {
    try {
      setErrorMessage(null);
      setSuccessMessage(null);
      setIsCreatingDoc(true);

      const docId = await createGoogleDoc(report);
      setCreatedDocId(docId);
      setSuccessMessage("Berhasil menyinkronkan laporan ini ke Google Docs baru!");
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyalin laporan ke Google Docs.");
    } finally {
      setIsCreatingDoc(false);
    }
  };

  const handleExportViaDrive = async (format: "pdf" | "docx") => {
    if (!createdDocId) return;
    try {
      setErrorMessage(null);
      setExportLoading(format);

      const mimeType = format === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

      const ext = format === "pdf" ? ".pdf" : ".docx";
      const filename = `Laporan_Abuzi_${report.clientName || "Klien Umum"}${ext}`;

      await exportGoogleDoc(createdDocId, mimeType, filename);
      setSuccessMessage(`Berhasil mengunduh dokumen ${format.toUpperCase()} hasil render dari Google Drive!`);
    } catch (err: any) {
      setErrorMessage(err.message || `Gagal mengunduh file format ${format.toUpperCase()}`);
    } finally {
      setExportLoading(null);
    }
  };

  return (
    <div className="fade-in space-y-6" id="report-tab-view">
      {/* Action panel */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4 no-print">
        <div>
          <h3 className="font-bold text-sm text-navy-500">Laporan Sesi Siap Diunduh</h3>
          <p className="text-xs text-gray-500 font-sans">Unduh PDF premium atau cetak laporan fisik untuk portofolio klien.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDownloadPdf}
            id="btn-download-pdf"
            className="px-5 py-2.5 bg-navy-500 hover:bg-navy-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm shadow-navy-100 animate-pulse"
          >
            <Download className="w-4 h-4 text-gold-300 pointer-events-none" /> Unduh Laporan PDF (Lokal)
          </button>
          <button
            onClick={handlePrint}
            id="btn-print-report"
            className="px-5 py-2.5 border border-navy-200 hover:bg-navy-50 text-navy-500 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Cetak / Print
          </button>
        </div>
      </div>

      {/* Google Workspace Premium Integration box */}
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 text-white p-6 rounded-3xl border border-navy-800 shadow-xl space-y-4 no-print relative overflow-hidden">
        <div className="absolute right-0 top-0 -translate-x-4 translate-y-2 w-48 h-48 bg-gold-400 opacity-5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 z-10">
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold bg-gold-500 hover:bg-gold-600 text-navy-950 px-2 py-0.5 rounded-full tracking-widest uppercase font-mono">
                GOOGLE WORKSPACE INTEGRATION
              </span>
            </div>
            <h3 className="text-base font-display font-bold text-gold-300 flex items-center gap-1.5">
              <Chrome className="w-5 h-5 text-gold-400" /> Ekspor & Kolaborasi Dokumen Google Docs™
            </h3>
            <p className="text-xs text-gray-300 font-sans max-w-2xl">
              Hubungkan akun Google Anda untuk mentransfer laporan klinis digital ini langsung menjadi naskah Google Docs baru. Anda dapat merevisi secara kolaboratif serta mengunduhnya kembali dalam format <strong>PDF kualitas tinggi</strong> atau <strong>Microsoft Word (.docx)</strong> resmi.
            </p>
          </div>

          <div className="flex shrink-0">
            {isAuthLoading ? (
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <RefreshCw className="w-4 h-4 animate-spin text-gold-400" /> Memeriksa Sesi...
              </div>
            ) : !googleUser ? (
              <button
                onClick={handleConnectGoogle}
                className="w-full sm:w-auto px-5 py-3 bg-white hover:bg-gray-100 text-navy-900 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all duration-200"
              >
                <Chrome className="w-4 h-4 text-blue-500" /> Hubungkan Ke Google Docs
              </button>
            ) : (
              <div className="text-right flex flex-col items-end gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <p className="text-xs font-semibold text-gray-100 font-sans">Terhubung: {googleUser.displayName || googleUser.email}</p>
                </div>
                <button
                  onClick={handleDisconnectGoogle}
                  className="text-[10px] text-gray-400 hover:text-red-400 underline inline-flex items-center gap-1 cursor-pointer transition-colors duration-150"
                >
                  <LogOut className="w-3 h-3" /> Putuskan Sambungan Google
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Feedback states */}
        {errorMessage && (
          <div className="bg-red-500/15 border border-red-500/30 text-red-200 text-xs p-3.5 rounded-xl flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
            <p className="font-sans font-medium">{errorMessage}</p>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs p-3.5 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <p className="font-sans font-medium">{successMessage}</p>
          </div>
        )}

        {/* Workspace Active Working Panel */}
        {googleUser && (
          <div className="border-t border-navy-800 pt-4 mt-2 grid gap-4 transition-all duration-300">
            {!createdDocId ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-navy-900/60 p-4 rounded-2xl border border-navy-800">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-gray-100 flex items-center gap-1.5">
                    <FileEdit className="w-4 h-4 text-gold-400" /> Siap Menulis Dokumen Laporan
                  </p>
                  <p className="text-[11px] text-gray-400 font-sans">
                    Sistem akan menyusun naskah observasi isyarat visual dan draf hipnosis klien ke akun Google Docs Anda.
                  </p>
                </div>
                <button
                  disabled={isCreatingDoc}
                  onClick={handleCreateGoogleDocs}
                  className="w-full sm:w-auto px-5 py-2.5 bg-gold-400 hover:bg-gold-500 disabled:bg-navy-800 text-navy-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer font-sans disabled:text-gray-500 transition-colors shadow-lg shadow-gold-400/10"
                >
                  {isCreatingDoc ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-navy-950" />
                      Membuat Dokumen...
                    </>
                  ) : (
                    <>
                      <FileEdit className="w-4 h-4 text-navy-950" />
                      Buat Laporan Google Docs
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-4 bg-navy-900/80 p-4 rounded-2xl border border-gold-400/20">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-0.5 text-left">
                    <p className="text-xs font-bold text-gold-300 flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-400" /> Laporan Google Docs Berhasil Dibuat
                    </p>
                    <p className="text-[11px] text-gray-400 font-sans">
                      Laporan "{report.clientName || "Klien"}" sekarang tersimpan di Google Drive Anda. Buka untuk meluncurkan pengeditan real-time.
                    </p>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto shrink-0">
                    <a
                      href={`https://docs.google.com/document/d/${createdDocId}/edit`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-blue-900/30"
                    >
                      Buka Google Docs <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => setCreatedDocId(null)}
                      className="px-3 py-2 border border-navy-750 hover:bg-navy-800 text-gray-300 text-xs rounded-xl"
                      title="Buat ulang dokumen baru"
                    >
                      Buat Ulang
                    </button>
                  </div>
                </div>

                {/* Additional file downloads through Drive */}
                <div className="border-t border-navy-800/80 pt-3.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                  <span className="text-[11px] font-sans text-gray-300 font-medium">
                    Unduh file langsung hasil render dari server Google Drive Anda:
                  </span>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button
                      disabled={exportLoading !== null}
                      onClick={() => handleExportViaDrive("docx")}
                      className="flex-1 sm:flex-none px-4 py-2 bg-navy-800 hover:bg-navy-750 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer border border-navy-700 disabled:opacity-50 font-sans"
                    >
                      {exportLoading === "docx" ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-gold-400" />
                          Mengekspor...
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5 text-blue-400" />
                          Unduh DOCX (.docx)
                        </>
                      )}
                    </button>
                    
                    <button
                      disabled={exportLoading !== null}
                      onClick={() => handleExportViaDrive("pdf")}
                      className="flex-1 sm:flex-none px-4 py-2 bg-navy-800 hover:bg-navy-750 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer border border-navy-700 disabled:opacity-50 font-sans"
                    >
                      {exportLoading === "pdf" ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-gold-400" />
                          Mengekspor...
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5 text-red-400" />
                          Unduh PDF Utama (.pdf)
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Styled visual virtual paper */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-200/60 p-8 max-w-4xl mx-auto space-y-8 print-card relative" id="virtual-paper-report">

        
        {/* Cover visual representation */}
        <div className="border-2 border-navy-600 p-8 rounded-2xl space-y-8 relative overflow-hidden bg-white">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-48 h-48 bg-gold-400 opacity-5 rounded-full blur-2xl pointer-events-none"></div>

          {/* Cover Header */}
          <div className="flex justify-between items-start border-b-2 border-gold-300 pb-4">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono tracking-widest text-gold-600 font-bold block">CASE FILE INTELLIGENCE ANALYSIS</span>
              <h1 className="font-display text-xl font-bold text-navy-500">ABUZI EMOTIONAL INSIGHT AI™</h1>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-bold text-navy-450 block uppercase">Abuzi Training & Hipnoterapi</span>
              <span className="text-[10px] text-gray-500 font-mono">EST. 2026</span>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-navy-600">LAPORAN EKSPLORASI EMOSIONAL KLIEN</h2>
            <p className="text-xs text-gray-600 leading-relaxed font-sans max-w-lg">
              Analisis terpadu mengintegrasikan pengamatan visual serta anamnese verbal terstruktur untuk penentuan target hipnoterapi.
            </p>
          </div>

          {/* Client summary badge block */}
          <div className="grid sm:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-150">
            <div className="space-y-0.5">
              <span className="text-[9px] text-gray-400 font-bold uppercase block">Nama Klien</span>
              <p className="text-xs font-bold text-navy-500 inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> {report.clientName || "Klien Umum"}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[9px] text-gray-400 font-bold uppercase block">Waktu Pengkajian</span>
              <p className="text-xs font-bold text-navy-500 inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {new Date(report.analyzedAt).toLocaleString("id-ID")}
              </p>
            </div>
            <div className="space-y-0.5">
              <span className="text-[9px] text-gray-400 font-bold uppercase block">Tingkat Ketegangan</span>
              <p className="text-xs font-bold text-navy-500 inline-flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5" /> {report.scanResult ? `Visual: ${report.scanResult.tension_level}` : "Verbal Alami"}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 1: FACIAL EMOTIONAL SCAN */}
        {report.scanResult && (
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-navy-500 border-b border-gray-150 pb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-4 bg-gold-400 inline-block rounded-sm"></span>
              I. Hasil Facial Emotional Scan Wajah
            </h3>
            
            {/* Areas mini table */}
            <div className="grid sm:grid-cols-2 gap-2 text-xs">
              {Object.entries(report.scanResult.facial_areas).map(([area, val]) => (
                <div key={area} className="p-2.5 bg-gray-50 rounded-lg border border-gray-100 flex justify-between items-start">
                  <span className="font-bold text-navy-550 capitalize">{area.replace("_", " ")}</span>
                  <span className="text-gray-650 text-right w-2/3">{val}</span>
                </div>
              ))}
            </div>

            <div className="p-3 bg-gold-50 bg-opacity-40 border border-gold-200/50 rounded-xl">
              <span className="text-[10px] font-mono tracking-wider font-bold text-gold-600 block mb-1">EVALUASI EKSPRESI INTELLIGENCE:</span>
              <p className="text-xs font-sans font-medium text-gray-700 italic leading-relaxed">
                "{report.scanResult.professional_summary}"
              </p>
            </div>

            <div className="flex gap-2 items-center flex-wrap">
              <span className="text-[10px] font-bold text-navy-500">Estimasi Emosi Terpicul:</span>
              {report.scanResult.emotion_scores?.map(item => (
                <span key={item.emotion} className="text-[10px] font-semibold bg-navy-50 px-2 py-0.5 rounded text-navy-600 border border-navy-100/30">
                  {item.emotion}: {item.percentage}%
                </span>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 2: VERBAL SURVEY */}
        {report.assessment && (
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-navy-500 border-b border-gray-150 pb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-4 bg-gold-400 inline-block rounded-sm"></span>
              II. Pengkajian Emosional Verbal (Anamnese)
            </h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs font-sans">
              <div className="p-3 rounded-lg bg-gray-50/50 border border-gray-100 space-y-1">
                <span className="font-bold text-navy-500 block">Keluhan Utama:</span>
                <p className="text-gray-600 leading-normal">{report.assessment.keluhanUtama}</p>
              </div>
              <div className="p-3 rounded-lg bg-gray-50/50 border border-gray-100 space-y-1">
                <span className="font-bold text-navy-500 block">Hal Paling Mengganggu:</span>
                <p className="text-gray-600 leading-normal">{report.assessment.palingMengganggu}</p>
              </div>
              <div className="p-3 rounded-lg bg-gray-50/50 border border-gray-100 space-y-1">
                <span className="font-bold text-navy-500 block">Keinginan Berubah:</span>
                <p className="text-gray-600 leading-normal">{report.assessment.inginBerubah}</p>
              </div>
              <div className="p-3 rounded-lg bg-white border border-navy-100/40 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-navy-500 block">Kondisi Parameter Keluhan:</span>
                </div>
                <div className="text-[11px] space-y-0.5 text-gray-600 leading-normal">
                  <p>• Emosi Terpilih: <span className="font-bold text-gold-600">{report.assessment.emosiDominan.join(", ")}</span></p>
                  <p>• Tinggi Gangguan: <span className="font-bold font-mono text-navy-600">{report.assessment.intensitas} / 10</span></p>
                  <p>• Lama Durasi: <span className="font-bold">{report.assessment.durasi}</span></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 3: EMOTIONAL INSIGHTS */}
        {report.insight && (
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-navy-500 border-b border-gray-150 pb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-4 bg-gold-400 inline-block rounded-sm"></span>
              III. Emotional Insight & Kemungkinan Hambatan Batin
            </h3>
            <div className="p-3 bg-navy-50/40 rounded-xl text-xs text-gray-700 leading-relaxed font-sans">
              <span className="font-bold text-navy-500 block mb-1">Sintesis Psikologis:</span>
              {report.insight.ringkasanKondisi}
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs" id="report-insights-list">
              <div className="p-3 bg-gray-50/75 rounded-lg border border-gray-100 space-y-1.5">
                <span className="font-bold text-gold-600">Konflik Internal</span>
                <ul className="space-y-1 text-gray-600 pl-3 list-disc">
                  {report.insight.konflikInternal.map((item, id) => (
                    <li key={id} className="leading-relaxed">{item}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 bg-gray-50/75 rounded-lg border border-gray-100 space-y-1.5">
                <span className="font-bold text-navy-500">Kebutuhan Emosional</span>
                <ul className="space-y-1 text-gray-600 pl-3 list-disc">
                  {report.insight.kebutuhanEmosional.map((item, id) => (
                    <li key={id} className="leading-relaxed">{item}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 bg-gray-50/75 rounded-lg border border-gray-100 space-y-1.5">
                <span className="font-bold text-orange-650">Kecenderungan Mental Block</span>
                <ul className="space-y-1 text-gray-600 pl-3 list-disc">
                  {report.insight.mentalBlock.map((item, id) => (
                    <li key={id} className="leading-relaxed">{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 4: HYPNOTHERAPY WORK */}
        {report.hypnotherapy && (
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-navy-500 border-b border-gray-150 pb-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-4 bg-gold-400 inline-block rounded-sm"></span>
              IV. Hasil Rekomendasi Teknik Hipnoterapi & Tujuan Terapi
            </h3>

            <div className="bg-gray-50 p-3 rounded-lg text-xs text-gray-700 leading-relaxed font-sans">
              <p className="mb-1"><strong className="text-navy-500">Tujuan Terapeutik:</strong> {report.hypnotherapy.tujuanTerapi}</p>
              <p><strong className="text-navy-500">Fokus Intervensi:</strong> {report.hypnotherapy.fokusIntervensi}</p>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-bold text-navy-500 block">Rancangan Teknik Rekomendasi:</span>
              {report.hypnotherapy.teknik.map((tech, id) => (
                <div key={id} className="p-2.5 bg-white border border-gray-100 rounded-lg flex justify-between gap-4 font-sans leading-normal">
                  <span className="font-bold text-gold-600 w-1/4">▸ {tech.nama}</span>
                  <span className="text-gray-650 w-3/4 text-left">{tech.alasan}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Disclaimer */}
        <div className="border-t border-gray-200/65 pt-4 text-center mt-8 space-y-3">
          <div className="bg-red-50/50 border border-red-100 p-4 rounded-xl flex items-start gap-2.5 max-w-2xl mx-auto text-left text-[10px] text-gray-500 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <p>
              <strong>INFORMASI PENTING / DISCLAIMER PEMAKAIAN:</strong> Hasil analisis di atas bersifat observasional opsional, edukatif, dan reflektif. Bukan merupakan diagnosis medis maupun psikologis klinis formal. Aplikasi TIDAK mengklaim membaca pikiran, mendeteksi kebohongan absolut, atau menebak karakter bawaan permanen klien. Gunakan sebagai instrumen eksplorasi bersama praktisi berwenang.
            </p>
          </div>
          
          <div className="flex justify-between items-center text-[10px] text-gray-400 border-t border-gray-100 pt-2 font-mono">
            <span>Abuzi Emotional Insight AI™ © 2026</span>
            <span>Abuzi Training & Hipnoterapi</span>
          </div>
        </div>

      </div>
    </div>
  );
}
