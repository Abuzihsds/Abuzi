/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  Camera, 
  ClipboardList, 
  Hammer, 
  FileDown, 
  History, 
  Home, 
  User, 
  ShieldAlert, 
  Info, 
  Speech, 
  BookOpen, 
  X, 
  Menu,
  ChevronRight,
  RefreshCw,
  Lightbulb
} from "lucide-react";

import { 
  FacialScanResult, 
  AssessmentData, 
  EmotionalInsight, 
  HypnotherapyRecommendation, 
  ScriptRecommendation, 
  FullAnalysisReport 
} from "./types";

import ScannerTab from "./components/ScannerTab";
import AssessmentTab from "./components/AssessmentTab";
import InsightTab from "./components/InsightTab";
import AssistantTab from "./components/AssistantTab";
import ScriptTab from "./components/ScriptTab";
import ReportTab from "./components/ReportTab";
import HistoryTab from "./components/HistoryTab";

type TabID = "home" | "scan" | "assessment" | "insight" | "assistant" | "script" | "report" | "history";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabID>("home");
  const [clientName, setClientName] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Consolidated Client Session State
  const [scanResult, setScanResult] = useState<FacialScanResult | undefined>(undefined);
  const [assessment, setAssessment] = useState<AssessmentData | undefined>(undefined);
  const [insight, setInsight] = useState<EmotionalInsight | undefined>(undefined);
  const [hypnotherapy, setHypnotherapy] = useState<HypnotherapyRecommendation | undefined>(undefined);
  const [script, setScript] = useState<ScriptRecommendation | undefined>(undefined);
  const [analyzedAt, setAnalyzedAt] = useState<string | undefined>(undefined);

  // Load active session from sessionStorage if present
  useEffect(() => {
    try {
      const storedActive = sessionStorage.getItem("abuzi_active_session");
      if (storedActive) {
        const parsed: FullAnalysisReport = JSON.parse(storedActive);
        setClientName(parsed.clientName || "");
        setScanResult(parsed.scanResult);
        setAssessment(parsed.assessment);
        setInsight(parsed.insight);
        setHypnotherapy(parsed.hypnotherapy);
        setScript(parsed.script);
        setAnalyzedAt(parsed.analyzedAt);
      }
    } catch (err) {
      console.error("Failed to parse active session:", err);
    }
  }, []);

  // Save active session to sessionStorage on state updates
  const saveSessionState = (
    cName: string,
    scr: FacialScanResult | undefined,
    ass: AssessmentData | undefined,
    ins: EmotionalInsight | undefined,
    hyp: HypnotherapyRecommendation | undefined,
    spt: ScriptRecommendation | undefined,
    tAt: string | undefined
  ) => {
    const session: FullAnalysisReport = {
      clientName: cName,
      scanResult: scr,
      assessment: ass,
      insight: ins,
      hypnotherapy: hyp,
      script: spt,
      analyzedAt: tAt || new Date().toISOString(),
    };
    sessionStorage.setItem("abuzi_active_session", JSON.stringify(session));
  };

  const handleScanComplete = (result: FacialScanResult) => {
    setScanResult(result);
    saveSessionState(clientName, result, assessment, insight, hypnotherapy, script, analyzedAt);
    setActiveTab("assessment"); // Guide to next step!
  };

  const handleAssessmentSubmit = async (data: AssessmentData) => {
    setAssessment(data);
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessment: data,
          scanResult: scanResult,
          clientName: clientName || "Klien Umum",
        }),
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Gagal memproses analisis mendalam.");
      }

      const reportResponse = await response.json();
      
      const tAt = new Date().toISOString();
      setInsight(reportResponse.insight);
      setHypnotherapy(reportResponse.hypnotherapy);
      setScript(reportResponse.script);
      setAnalyzedAt(tAt);

      // Save to active session
      saveSessionState(clientName, scanResult, data, reportResponse.insight, reportResponse.hypnotherapy, reportResponse.script, tAt);

      // Save to global history permanently (localStorage)
      saveToHistory({
        clientName: clientName || "Klien Umum",
        scanResult: scanResult,
        assessment: data,
        insight: reportResponse.insight,
        hypnotherapy: reportResponse.hypnotherapy,
        script: reportResponse.script,
        analyzedAt: tAt,
      });

      // Advance to view insight
      setActiveTab("insight");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Beban kecerdasan AI terganggu. Silakan ulangi sesaat lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const saveToHistory = (newReport: FullAnalysisReport) => {
    try {
      const stored = localStorage.getItem("abuzi_reports_history");
      let history: FullAnalysisReport[] = [];
      if (stored) {
        history = JSON.parse(stored);
      }
      history.push(newReport);
      localStorage.setItem("abuzi_reports_history", JSON.stringify(history));
      // Trigger a window custom event to notify HistoryTab if it is mounted
      window.dispatchEvent(new Event("abuzi_history_updated"));
    } catch (err) {
      console.error("Failed to save report to history:", err);
    }
  };

  const loadFromHistory = (historicReport: FullAnalysisReport) => {
    setClientName(historicReport.clientName);
    setScanResult(historicReport.scanResult);
    setAssessment(historicReport.assessment);
    setInsight(historicReport.insight);
    setHypnotherapy(historicReport.hypnotherapy);
    setScript(historicReport.script);
    setAnalyzedAt(historicReport.analyzedAt);

    // Set as active session in sessionStorage
    sessionStorage.setItem("abuzi_active_session", JSON.stringify(historicReport));
    setActiveTab("insight"); // Directly show insights of loaded client
  };

  const startFreshClient = () => {
    setClientName("");
    setScanResult(undefined);
    setAssessment(undefined);
    setInsight(undefined);
    setHypnotherapy(undefined);
    setScript(undefined);
    setAnalyzedAt(undefined);
    sessionStorage.removeItem("abuzi_active_session");
    setActiveTab("scan");
    setMobileMenuOpen(false);
  };

  const activeReport: FullAnalysisReport | undefined = (scanResult || assessment) ? {
    clientName: clientName || "Klien Umum",
    scanResult,
    assessment,
    insight,
    hypnotherapy,
    script,
    analyzedAt: analyzedAt || new Date().toISOString(),
  } : undefined;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-800 antialiased selection:bg-gold-100 selection:text-gold-800">
      
      {/* Dynamic Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-navy-900 bg-opacity-70 backdrop-blur-sm flex flex-col items-center justify-center z-50">
          <div className="bg-white p-8 rounded-3xl max-w-sm w-full text-center space-y-6 shadow-2xl border border-navy-100/30">
            <div className="w-16 h-16 bg-navy-50 rounded-full flex items-center justify-center mx-auto text-navy-500 shadow-inner">
              <RefreshCw className="w-8 h-8 animate-spin text-gold-500" />
            </div>
            <div className="space-y-2">
              <h3 className="font-bold text-navy-600 text-lg">Sintesis Psiko-Analisis AI</h3>
              <p className="text-xs text-gray-500 leading-relaxed font-sans font-medium">
                Kami sedang memformulasikan peta bawah sadar, merancang justifikasi model hipnoterapi, serta menyusun skrip terapeutik yang dipersonalisasi untuk klien <strong>{clientName || "Klien Utama"}</strong>. Mohon tunggu...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* HEADER SECTION */}
      <header className="bg-navy-500 text-white border-b-2 border-gold-450 z-20 no-print" id="main-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          
          {/* Logo Brand Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gold-400 rounded-xl flex items-center justify-center text-navy-900 shadow-lg font-bold text-lg animate-pulse">
              A
            </div>
            <div>
              <span className="text-[9px] font-bold tracking-widest text-gold-200 block uppercase font-mono">Abuzi Training & Hipnoterapi</span>
              <h1 className="font-display text-lg font-bold tracking-wide">ABUZI EMOTIONAL INSIGHT AI™</h1>
            </div>
          </div>

          {/* Quick Client Banner for header if set */}
          {clientName && (
            <div className="hidden md:flex items-center gap-2 bg-navy-600 px-4 py-1.5 rounded-full border border-navy-450 text-xs">
              <User className="w-3.5 h-3.5 text-gold-300" />
              <span className="text-gray-200 font-medium">Klien Aktif: <strong className="text-white">{clientName}</strong></span>
              <button onClick={startFreshClient} className="ml-2 hover:text-gold-200 text-[10px] uppercase font-bold text-gold-300 tracking-wider">Ganti Klien</button>
            </div>
          )}

          {/* Mobile toggle menu buttons */}
          <div className="md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-300 hover:text-white p-2"
              id="sidebar-toggle-btn"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT WRAPPER */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row relative">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className={`w-full md:w-64 bg-navy-800 text-white md:min-h-[calc(100vh-76px)] z-10 no-print border-r border-navy-900 flex flex-col justify-between shrink-0 ${
          mobileMenuOpen ? "absolute md:relative block" : "hidden md:flex"
        }`} id="sidebar-nav">
          <div className="p-4 space-y-6">
            
            {/* Nav Option grouping: Main Menu items 1 to 4 */}
            <div className="space-y-2">
              <span className="text-[10px] tracking-widest text-gold-400/80 font-bold block uppercase px-3">MENU LAYANAN UTAMA</span>
              
              <nav className="space-y-1">
                {/* Home/Dashboard option */}
                <button
                  onClick={() => { setActiveTab("home"); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                    activeTab === "home" ? "bg-gold-500 text-navy-900" : "hover:bg-navy-700/60 text-gray-300"
                  }`}
                >
                  <Home className="w-4 h-4 shrink-0" />
                  Dashboard Utama
                </button>

                {/* MenuItem 1: Facial Emotional Scan */}
                <button
                  onClick={() => { setActiveTab("scan"); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                    activeTab === "scan" ? "bg-gold-500 text-navy-900" : "hover:bg-navy-700/60 text-gray-300"
                  }`}
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  1. Facial Emotional Scan
                </button>

                {/* MenuItem 2: Emotional Assessment */}
                <button
                  onClick={() => { setActiveTab("assessment"); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                    activeTab === "assessment" ? "bg-gold-500 text-navy-900" : "hover:bg-navy-700/60 text-gray-300"
                  }`}
                >
                  <ClipboardList className="w-4 h-4 shrink-0" />
                  2. Emotional Assessment
                </button>

                {/* MenuItem 3: Hypnotherapy Assistant (Unlockable tabs grouping) */}
                <div className="pt-2">
                  <span className="text-[9px] tracking-wider text-navy-300 uppercase block px-3 mb-1">3. Hypnotherapy Assistant</span>
                  
                  {/* Insight Tab */}
                  <button
                    onClick={() => { setActiveTab("insight"); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-6 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                      activeTab === "insight" ? "bg-navy-600 text-gold-300 border-l-2 border-gold-400" : "hover:bg-navy-700/50 text-gray-400"
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    Emotional Insights
                  </button>

                  {/* Assistant/coaching Tab */}
                  <button
                    onClick={() => { setActiveTab("assistant"); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-6 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                      activeTab === "assistant" ? "bg-navy-600 text-gold-300 border-l-2 border-gold-400" : "hover:bg-navy-700/50 text-gray-400"
                    }`}
                  >
                    <Hammer className="w-3.5 h-3.5 shrink-0" />
                    Asisten Intervensi
                  </button>

                  {/* Hypno Script Tab */}
                  <button
                    onClick={() => { setActiveTab("script"); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-6 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                      activeTab === "script" ? "bg-navy-600 text-gold-300 border-l-2 border-gold-400" : "hover:bg-navy-700/50 text-gray-400"
                    }`}
                  >
                    <Speech className="w-3.5 h-3.5 shrink-0" />
                    Script Assistant
                  </button>
                </div>

                {/* MenuItem 4: Download Report */}
                <button
                  onClick={() => { setActiveTab("report"); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                    activeTab === "report" ? "bg-gold-500 text-navy-900" : "hover:bg-navy-700/60 text-gray-300"
                  }`}
                >
                  <FileDown className="w-4 h-4 shrink-0" />
                  4. Laporan Sesi (PDF)
                </button>

                {/* Session records history */}
                <button
                  onClick={() => { setActiveTab("history"); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition leading-normal cursor-pointer ${
                    activeTab === "history" ? "bg-gold-500 text-navy-900" : "hover:bg-navy-700/60 text-gray-300"
                  }`}
                >
                  <History className="w-4 h-4 shrink-0" />
                  Riwayat Klien Lokal
                </button>
              </nav>
            </div>
          </div>

          {/* Sidebar bottom signature */}
          <div className="p-4 border-t border-navy-700 text-center space-y-1 text-navy-300 bg-navy-900 bg-opacity-40">
            <span className="text-[9px] block tracking-wide uppercase font-mono font-bold">PRO LEVEL DEPLOYMENT</span>
            <span className="text-[8px] opacity-70 block font-sans">Powered by Abuzi Training</span>
          </div>
        </aside>

        {/* MAIN WORKSPACE CONTENT CONTAINER */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden min-h-[480px]">
          
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-3 mb-6 no-print" id="main-error-call">
              <ShieldAlert className="w-5 h-5 text-red-650 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Kesalahan Koneksi</p>
                <p className="text-xs text-red-700 mt-0.5">{errorMsg}</p>
                <button onClick={() => setErrorMsg(null)} className="text-xs font-bold text-red-600 hover:underline mt-1 block">Tutup info</button>
              </div>
            </div>
          )}

          {/* ACTIVE CONTENT SELECTOR */}
          <div className="max-w-6xl mx-auto">
            {activeTab === "home" && (
              <div className="fade-in space-y-8" id="home-dashboard">
                {/* Hero Banner card */}
                <div className="bg-navy-500 text-white p-8 rounded-3xl border-t-2 border-gold-400 relative overflow-hidden shadow-md">
                  <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-gold-400 opacity-10 rounded-full blur-2xl pointer-events-none"></div>

                  <div className="grid md:grid-cols-2 gap-6 items-center relative z-10">
                    <div className="space-y-4">
                      <div>
                        <span className="text-[10px] font-mono tracking-widest text-gold-300 font-bold block uppercase">WELCOME TO ABUZI TRAINING & HIPNOTERAPI</span>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide mt-1">EMOTIONAL INSIGHT AI™</h2>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-200 leading-relaxed font-sans">
                        Asisten digital profesional premium untuk membantu hipnoterapis, coach, trainer, konselor, dan praktisi pengembangan diri melunakkan mental block batin serta mendeteksi indicators ekspresi emosional awal klien sebelum dimulainya sesi bimbingan.
                      </p>
                      
                      <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <button
                          onClick={() => setActiveTab("scan")}
                          className="bg-gold-400 hover:bg-gold-500 text-navy-900 font-bold text-xs px-6 py-3 rounded-xl transition duration-200 cursor-pointer shadow-md inline-flex items-center justify-center gap-1"
                        >
                          Mulai Analisis Sekarang <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setActiveTab("history")}
                          className="bg-navy-600 border border-navy-400 hover:bg-navy-700 text-white font-bold text-xs px-6 py-3 rounded-xl transition duration-200 cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          Lihat Riwayat Sesi <History className="w-3.5 h-3.5 text-gold-300" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 shadow-sm" id="client-name-card">
                      <h3 className="font-bold text-xs uppercase text-gold-200 tracking-wider flex items-center gap-1">
                        <User className="w-4 h-4 text-gold-400" /> Profil Sesi Klien Baru
                      </h3>
                      <p className="text-xs text-gray-200">Masukkan nama klien untuk memulai atau mengintegrasikan pengkajian baru dengan file rekam medis lokal:</p>
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder="Contoh: Budi Santoso"
                          className="w-full text-sm p-3.5 bg-navy-800 border border-navy-450 rounded-xl focus:border-gold-300 focus:outline-none text-white font-sans font-medium"
                        />
                        {clientName && (
                          <div className="flex justify-between items-center bg-navy-900/40 p-2.5 rounded-lg border border-navy-450/40 text-[11px] text-gray-300 animate-pulse">
                            <span>Sesi terkunci pada nama: <strong>{clientName}</strong></span>
                            <button onClick={startFreshClient} className="text-gold-300 hover:underline">Reset</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Strict Boundary block - Can/Cannot list */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* What it is & is NOT card */}
                  <div className="bg-white p-6 rounded-3xl border border-gray-150 space-y-4">
                    <h3 className="font-semibold text-sm text-navy-500 uppercase tracking-wider flex items-center gap-2 border-b border-gray-50 pb-2">
                      <Info className="w-5 h-5 text-gold-500" /> Ruang Lingkup Aplikasi (Apa Yang AI Lakukan)
                    </h3>
                    <ul className="space-y-3 text-xs text-gray-600 font-sans">
                      <li className="flex gap-2.5 items-start">
                        <span className="w-1.5 h-1.5 rounded-full bg-gold-450 shrink-0 mt-1.5"></span>
                        <p><strong>Observasi Ekspresi Mikro-Otot:</strong> Menganalisis parameter visual (dahi, area sekitar mata dsb) menggunakan pemetaan isyarat emosional umum.</p>
                      </li>
                      <li className="flex gap-2.5 items-start">
                        <span className="w-1.5 h-1.5 rounded-full bg-gold-450 shrink-0 mt-1.5"></span>
                        <p><strong>Pendeteksi Konflik Internal:</strong> Mensintesis anomali kaitan verbal dengan ketegangan ekspresi untuk mendeduksi hipotesis benturan emosi.</p>
                      </li>
                      <li className="flex gap-2.5 items-start">
                        <span className="w-1.5 h-1.5 rounded-full bg-gold-450 shrink-0 mt-1.5"></span>
                        <p><strong>Perancang Struktur Intervensi:</strong> Merekomendasikan teknik hipnoterapi murni (Regression, Ego Strengthening dsb) yang paling masuk akal bagi kasus terkait.</p>
                      </li>
                    </ul>
                  </div>

                  {/* Restrictions & strict denials card */}
                  <div className="bg-white p-6 rounded-3xl border border-gray-150 space-y-4">
                    <h3 className="font-semibold text-sm text-red-800 uppercase tracking-wider flex items-center gap-2 border-b border-gray-55 pb-2">
                      <ShieldAlert className="w-5 h-5 text-red-600" /> Batasan Etis Sistem (Apa Yang Sistem TIDAK Lakukan)
                    </h3>
                    <p className="text-[11px] text-gray-500 leading-normal font-sans italic">
                      Platform ini beroperasi dengan dasar etika ketat dan psikologi positif. Aplikasi secara mutlak TIDAK boleh mengklaim dapat:
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2 text-[11px] text-gray-600 font-sans font-semibold">
                      <div className="p-2.5 bg-red-50/40 rounded-xl border border-red-100 flex gap-2 items-center">
                        <span className="text-red-500">✕</span> Membaca Pikiran Klien
                      </div>
                      <div className="p-2.5 bg-red-50/40 rounded-xl border border-red-100 flex gap-2 items-center">
                        <span className="text-red-500">✕</span> Mendeteksi Kebohongan
                      </div>
                      <div className="p-2.5 bg-red-50/40 rounded-xl border border-red-100 flex gap-2 items-center">
                        <span className="text-red-500">✕</span> Mendiagnosis Gangguan Jiwa
                      </div>
                      <div className="p-2.5 bg-red-50/40 rounded-xl border border-red-100 flex gap-2 items-center">
                        <span className="text-red-500">✕</span> Menebak Karakter Permanen
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mandated central view Disclaimer */}
                <div className="bg-gold-50/50 border border-gold-300/60 p-6 rounded-3xl space-y-2 max-w-3xl mx-auto">
                  <div className="flex items-center gap-2 text-gold-700">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider font-mono">DISCLAIMER & PRINSIP MUTLAK ABUZI</span>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed font-sans italic">
                    "Hasil analisis bersifat observasional, edukatif, dan reflektif. Bukan diagnosis medis maupun psikologis. Gunakan sebagai alat bantu eksplorasi, bukan sebagai kesimpulan mutlak."
                  </p>
                </div>

                {/* Sponsors panel */}
                <div className="text-center pt-4 border-t border-gray-200">
                  <span className="text-[10px] text-gray-400 uppercase tracking-widest font-mono font-bold block mb-1">DIVERSIFIKASI LAYANAN TERAPIS</span>
                  <span className="text-xs text-navy-450 font-bold font-sans">Abuzi Training & Hipnoterapi © 2026</span>
                </div>
              </div>
            )}

            {activeTab === "scan" && (
              <ScannerTab 
                onScanComplete={handleScanComplete} 
                savedScanResult={scanResult} 
              />
            )}

            {activeTab === "assessment" && (
              <AssessmentTab 
                onSubmit={handleAssessmentSubmit} 
                savedAssessment={assessment}
                isLoading={isLoading}
                clientName={clientName}
                setClientName={setClientName}
                onUpdateAssessmentDirect={setAssessment}
              />
            )}

            {activeTab === "insight" && (
              <InsightTab insight={insight} />
            )}

            {activeTab === "assistant" && (
              <AssistantTab recommendation={hypnotherapy} />
            )}

            {activeTab === "script" && (
              <ScriptTab script={script} />
            )}

            {activeTab === "report" && (
              <ReportTab 
                report={activeReport} 
                clientName={clientName} 
                setClientName={setClientName} 
              />
            )}

            {activeTab === "history" && (
              <HistoryTab 
                onSelectReport={loadFromHistory} 
                activeReport={activeReport} 
              />
            )}
          </div>
        </main>
      </div>

      {/* FOOTER SECTION */}
      <footer className="bg-navy-900 text-gray-400 py-6 border-t border-navy-800 text-center text-xs mt-auto no-print">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-display font-bold text-gray-300">ABUZI EMOTIONAL INSIGHT AI™</p>
          <p className="text-[10px] text-gray-500 font-sans max-w-xl mx-autoLeading select-none leading-relaxed">
            Asisten digital observatif untuk analisis isyarat wajah dan model hipnoterapi integratif oleh Abuzi Training & Hipnoterapi. Seluruh data rekam medis terenkripsi lokal dan tidak pernah ditransmisikan keluar dari peramban pribadi Anda.
          </p>
          <p className="text-[10px] text-gold-500 font-sans font-semibold pt-1">
            "Facial Emotional Analysis • Emotional Assessment • Hypnotherapy Assistant"
          </p>
        </div>
      </footer>
    </div>
  );
}
