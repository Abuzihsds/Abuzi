/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ClipboardList, Sparkles, AlertCircle, RefreshCw, Chrome, ExternalLink, LogOut, CheckCircle2, FileEdit, Database, HelpCircle } from "lucide-react";
import { AssessmentData } from "../types";
import { initAuth, googleSignIn, logout } from "../utils/firebaseAuth";
import { createIntakeGoogleForm, getLatestFormSubmission, CreatedFormInfo } from "../utils/googleWorkspace";
import { User as FirebaseUser } from "firebase/auth";

interface AssessmentTabProps {
  onSubmit: (data: AssessmentData) => void;
  savedAssessment?: AssessmentData;
  isLoading: boolean;
  clientName: string;
  setClientName: (name: string) => void;
  onUpdateAssessmentDirect?: (data: AssessmentData) => void;
}

const EMOTION_OPTIONS = [
  "Cemas",
  "Takut",
  "Marah",
  "Sedih",
  "Kecewa",
  "Bersalah",
  "Malu",
  "Bingung",
  "Kehilangan motivasi",
  "Overthinking"
];

const DURATION_OPTIONS = [
  "<1 bulan",
  "1–6 bulan",
  ">6 bulan",
  "Bertahun-tahun"
] as const;

export default function AssessmentTab({ 
  onSubmit, 
  savedAssessment, 
  isLoading,
  clientName,
  setClientName,
  onUpdateAssessmentDirect
}: AssessmentTabProps) {
  const [keluhanUtama, setKeluhanUtama] = useState(savedAssessment?.keluhanUtama || "");
  const [palingMengganggu, setPalingMengganggu] = useState(savedAssessment?.palingMengganggu || "");
  const [inginBerubah, setInginBerubah] = useState(savedAssessment?.inginBerubah || "");
  const [emosiDominan, setEmosiDominan] = useState<string[]>(savedAssessment?.emosiDominan || []);
  const [intensitas, setIntensitas] = useState<number>(savedAssessment?.intensitas || 5);
  const [durasi, setDurasi] = useState<AssessmentData["durasi"]>(savedAssessment?.durasi || "1–6 bulan");
  const [validationError, setValidationError] = useState<string | null>(null);

  // Google Integration states
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Google Forms states
  const [isCreatingForm, setIsCreatingForm] = useState(false);
  const [createdForm, setCreatedForm] = useState<CreatedFormInfo | null>(() => {
    try {
      const stored = localStorage.getItem("abuzi_created_google_form");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [formIdInput, setFormIdInput] = useState("");
  const [isPulling, setIsPulling] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Sync state if changed externally
  useEffect(() => {
    if (savedAssessment) {
      setKeluhanUtama(savedAssessment.keluhanUtama);
      setPalingMengganggu(savedAssessment.palingMengganggu);
      setInginBerubah(savedAssessment.inginBerubah);
      setEmosiDominan(savedAssessment.emosiDominan);
      setIntensitas(savedAssessment.intensitas);
      setDurasi(savedAssessment.durasi);
    }
  }, [savedAssessment]);

  // Sync Google Auth session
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

  // Sync Form ID Input with created forms
  useEffect(() => {
    if (createdForm) {
      setFormIdInput(createdForm.formId);
    }
  }, [createdForm]);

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
      setErrorMessage(err.message || "Gagal menghubungkan ke Google Docs/Forms. Pastikan popup diperbolehkan.");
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
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal memutuskan sambungan dari Google.");
    }
  };

  const handleCreateGoogleForm = async () => {
    try {
      setErrorMessage(null);
      setSuccessMessage(null);
      setIsCreatingForm(true);

      const info = await createIntakeGoogleForm();
      setCreatedForm(info);
      setFormIdInput(info.formId);
      localStorage.setItem("abuzi_created_google_form", JSON.stringify(info));
      setSuccessMessage("Berhasil membuat lembar intake digital baru di Google Forms!");
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyusun Google Form baru.");
    } finally {
      setIsCreatingForm(false);
    }
  };

  const handlePullSubmission = async () => {
    const targetFormId = formIdInput.trim();
    if (!targetFormId) {
      setErrorMessage("Sila isi ID Google Form klien terlebih dahulu.");
      return;
    }

    try {
      setErrorMessage(null);
      setSuccessMessage(null);
      setIsPulling(true);

      const sub = await getLatestFormSubmission(targetFormId);
      if (!sub) {
        setErrorMessage("Tidak ditemukan jawaban/submisi di Google Form ini. Pastikan klien sudah mengirimkan form.");
        return;
      }

      setClientName(sub.clientName);
      if (onUpdateAssessmentDirect) {
        onUpdateAssessmentDirect({
          keluhanUtama: sub.keluhanUtama,
          palingMengganggu: sub.palingMengganggu,
          inginBerubah: sub.inginBerubah,
          emosiDominan: sub.emosiDominan,
          intensitas: sub.intensitas,
          durasi: sub.durasi
        });
      }

      setSuccessMessage(`Berhasil menarik data anamnese klien "${sub.clientName}" dari Google Forms terupdate secara langsung!`);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal mengambil lembar jawaban dari Google Forms.");
    } finally {
      setIsPulling(false);
    }
  };

  const toggleEmotion = (emotion: string) => {
    if (emosiDominan.includes(emotion)) {
      setEmosiDominan(emosiDominan.filter((e) => e !== emotion));
    } else {
      setEmosiDominan([...emosiDominan, emotion]);
    }
  };

  const getIntensityLabel = (val: number): string => {
    if (val <= 3) return `${val} - Ringan (Beban emosional minimal, dapat mengatasinya secara sadar)`;
    if (val <= 6) return `${val} - Sedang (Mulai mengganggu kenyamanan, fokus kerja, atau pola istirahat)`;
    if (val <= 8) return `${val} - Berat (Sangat mengganggu, memicu kecemasan fisik, atau reaktif)`;
    return `${val} - Ekstrem (Mental block kuat, kecemasan kronis, menghalangi fungsi hidup sehari-hari)`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!keluhanUtama.trim()) {
      setValidationError("Formulir belum lengkap: Sila isi keluhan utama klien saat ini.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (emosiDominan.length === 0) {
      setValidationError("Sila pilih minimal 1 emosi dominan klien.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const data: AssessmentData = {
      keluhanUtama,
      palingMengganggu,
      inginBerubah,
      emosiDominan,
      intensitas,
      durasi,
    };

    onSubmit(data);
  };

  return (
    <div className="fade-in space-y-6" id="assessment-container">
      {/* Title block */}
      <div className="border-b border-navy-100 pb-4">
        <h2 className="font-display text-2xl font-bold text-navy-500">Emotional Assessment</h2>
        <p className="text-sm text-gray-600 mt-1">
          Pengisian instrumen anamese / studi keluhan emosi verbal untuk memetakan dinamika mental-emosional klien.
        </p>
      </div>

      {/* Google Forms Integration Card */}
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 text-white p-6 rounded-3xl border border-navy-800 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[9px] font-bold bg-gold-400 text-navy-950 px-2 py-0.5 rounded-full tracking-wider uppercase font-mono">
              PREMIUM DIGITIZATION
            </span>
            <h3 className="text-base font-display font-bold text-gold-300 flex items-center gap-1.5">
              <Chrome className="w-5 h-5 text-gold-400" /> Integrasi & Sinkronisasi Google Forms™
            </h3>
            <p className="text-xs text-gray-300 font-sans max-w-2xl">
              Ciptakan formulir intake klien otomatis di Google Forms. Biarkan klien mengisi dari ponsel mereka, dan Anda dapat menarik datanya dengan 1-klik untuk diisi ke layar penilaian di bawah secara real-time.
            </p>
          </div>

          <div className="flex shrink-0">
            {isAuthLoading ? (
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <RefreshCw className="w-4 h-4 animate-spin text-gold-400" /> Memeriksa Sesi...
              </div>
            ) : !googleUser ? (
              <button
                type="button"
                onClick={handleConnectGoogle}
                className="w-full sm:w-auto px-5 py-3 bg-white hover:bg-gray-100 text-navy-900 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all duration-200"
              >
                <Chrome className="w-4 h-4 text-blue-500" /> Hubungkan Ke Google Forms
              </button>
            ) : (
              <div className="text-right flex flex-col items-end gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <p className="text-xs font-semibold text-gray-100">Terhubung: {googleUser.displayName || googleUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={handleDisconnectGoogle}
                  className="text-[10px] text-gray-400 hover:text-red-400 underline inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3 h-3" /> Putuskan Sambungan
                </button>
              </div>
            )}
          </div>
        </div>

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

        {googleUser && (
          <div className="border-t border-navy-800 pt-4 grid md:grid-cols-2 gap-4">
            {/* Box 1: Create Form */}
            <div className="bg-navy-900/60 p-4.5 rounded-2xl border border-navy-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-gray-100 flex items-center gap-1.5">
                  <FileEdit className="w-4 h-4 text-gold-400" /> 1. Buat Formulir Intake Klien Baru
                </h4>
                <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
                  Sistem akan membuat Google Form di Drive Anda berisi set pertanyaan anamnese lengkap (keluhan, emosi, intensitas, dsb).
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  disabled={isCreatingForm}
                  onClick={handleCreateGoogleForm}
                  className="w-full px-4 py-2.5 bg-gold-400 hover:bg-gold-500 disabled:bg-navy-800 text-navy-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:text-gray-500 transition-colors"
                >
                  {isCreatingForm ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-navy-950" />
                      Membuat Formulir...
                    </>
                  ) : (
                    <>
                      <FileEdit className="w-4 h-4 text-navy-950" />
                      Buat Google Form Otomatis
                    </>
                  )}
                </button>

                {createdForm && (
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10px]">
                    <a
                      href={createdForm.responderUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1.5 bg-white/10 hover:bg-white/15 text-gold-300 font-semibold rounded-lg text-center inline-flex items-center justify-center gap-1"
                    >
                      Buka Tautan Isi <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={`https://docs.google.com/forms/d/${createdForm.formId}/edit`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1.5 bg-white/10 hover:bg-white/15 text-gray-200 font-semibold rounded-lg text-center inline-flex items-center justify-center gap-1"
                    >
                      Edit Formulir <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Box 2: Pull submissions */}
            <div className="bg-navy-900/60 p-4.5 rounded-2xl border border-navy-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-gray-100 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-gold-400" /> 2. Tarik Jawaban Google Form Klien
                </h4>
                <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
                  Sistem akan memindai formulir Anda, mengambil data submisi terbaru, dan menerapkannya langsung ke kolom isian anamnese.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formIdInput}
                    onChange={(e) => setFormIdInput(e.target.value)}
                    placeholder="Masukkan ID Google Form..."
                    className="flex-1 text-xs p-2.5 bg-navy-950 border border-navy-800 rounded-xl text-yellow-350 focus:border-gold-300 focus:outline-none placeholder:text-gray-600 font-mono"
                  />
                  <button
                    type="button"
                    disabled={isPulling}
                    onClick={handlePullSubmission}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    {isPulling ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      "Tarik"
                    )}
                  </button>
                </div>
                {createdForm && (
                  <p className="text-[9px] text-gray-500 font-mono text-right">
                    *ID Formulir Aktif Telah Terisi Otomatis
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {validationError && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-3" id="validation-error">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p className="text-xs font-semibold">{validationError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid md:grid-cols-5 gap-6">
        {/* Main form col */}
        <div className="md:col-span-3 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-6">
          
          {/* Client Name Input added directly to sync correctly */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider font-bold text-navy-400">
              Nama Lengkap Klien <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full text-sm p-4 border border-gray-200 rounded-xl focus:border-navy-400 focus:ring-1 focus:ring-navy-400 focus:outline-none transition-all placeholder:text-gray-400 placeholder:text-xs font-sans font-medium"
              required
            />
          </div>
          
          {/* Question 1 */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider font-bold text-navy-400">
              1. Keluhan Utama Saat Ini <span className="text-red-500">*</span>
            </label>
            <textarea
              value={keluhanUtama}
              onChange={(e) => setKeluhanUtama(e.target.value)}
              placeholder="Contoh: Merasa sangat cemas tanpa sebab yang jelas saat berada di keramaian atau ketika akan melakukan rapat besar di tempat kerja..."
              rows={3}
              className="w-full text-sm p-4 border border-gray-200 rounded-xl focus:border-navy-400 focus:ring-1 focus:ring-navy-400 focus:outline-none transition-all placeholder:text-gray-400 placeholder:text-xs"
              required
            />
          </div>

          {/* Question 2 */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider font-bold text-navy-400">
              2. Apa yang Paling Mengganggu (Akar Kegelisahan)?
            </label>
            <textarea
              value={palingMengganggu}
              onChange={(e) => setPalingMengganggu(e.target.value)}
              placeholder="Contoh: Pikiran melantur (overthinking) tentang kemungkinan gagal atau ditertawakan orang lain, yang membuat sering menunda-nunda tugas..."
              rows={3}
              className="w-full text-sm p-4 border border-gray-200 rounded-xl focus:border-navy-400 focus:ring-1 focus:ring-navy-400 focus:outline-none transition-all placeholder:text-gray-400 placeholder:text-xs"
            />
          </div>

          {/* Question 3 */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider font-bold text-navy-400">
              3. Apa Yang Paling Ingin Diubah (Harapan Sesi)?
            </label>
            <textarea
              value={inginBerubah}
              onChange={(e) => setInginBerubah(e.target.value)}
              placeholder="Contoh: Ingin lebih tenang mendalam, percaya diri berbicara di hadapan publik, dan menghentikan pikiran negatif yang melelahkan..."
              rows={3}
              className="w-full text-sm p-4 border border-gray-200 rounded-xl focus:border-navy-400 focus:ring-1 focus:ring-navy-400 focus:outline-none transition-all placeholder:text-gray-400 placeholder:text-xs"
            />
          </div>

          {/* Question 4 - Emotions array selection */}
          <div className="space-y-3">
            <label className="block text-xs uppercase tracking-wider font-bold text-navy-400">
              4. Emosi Dominan Yang Sering Membuncah <span className="text-red-500">*</span>
            </label>
            <p className="text-[11px] text-gray-500">Pilih satu atau beberapa emosi utama yang dirasakan klien paling mengganggu akhir-akhir ini:</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" id="emotions-grid-selector">
              {EMOTION_OPTIONS.map((emotion) => {
                const isSelected = emosiDominan.includes(emotion);
                return (
                  <button
                    type="button"
                    key={emotion}
                    onClick={() => toggleEmotion(emotion)}
                    className={`p-3 rounded-xl border text-xs font-medium text-left transition-all ${
                      isSelected
                        ? "border-gold-400 bg-gold-50 text-gold-700 font-bold shadow-sm"
                        : "border-gray-200 bg-white hover:bg-gray-50 text-gray-600"
                    }`}
                  >
                    {emotion}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question 5 - Slider */}
          <div className="space-y-3">
            <label className="block text-xs uppercase tracking-wider font-bold text-navy-400">
              5. Tingkat Intensitas Emosi Tersebut (1 - 10)
            </label>
            <div className="bg-navy-50 bg-opacity-40 p-4 rounded-xl border border-navy-100">
              <input
                type="range"
                min="1"
                max="10"
                value={intensitas}
                onChange={(e) => setIntensitas(parseInt(e.target.value))}
                className="w-full h-2 bg-navy-200 rounded-full appearance-none cursor-pointer accent-gold-500"
              />
              <div className="flex justify-between text-[10px] text-navy-400/80 font-semibold px-1 mt-2">
                <span>1 (Sangat Ringan)</span>
                <span>5 (Menengah)</span>
                <span>10 (Ekstrem)</span>
              </div>
              <p className="text-xs font-semibold text-navy-600 mt-2 block border-t border-navy-100/50 pt-2 font-sans">
                Label Tingkat: <span className="text-gold-600 font-bold">{getIntensityLabel(intensitas)}</span>
              </p>
            </div>
          </div>

          {/* Question 6 - Radio */}
          <div className="space-y-3">
            <label className="block text-xs uppercase tracking-wider font-bold text-navy-400">
              6. Durasi Berlangsungnya Dinamika Emosi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" id="duration-radio-list">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => setDurasi(opt)}
                  className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all cursor-pointer ${
                    durasi === opt
                      ? "bg-navy-500 border-navy-500 text-white shadow-sm"
                      : "bg-white border-gray-200 hover:bg-gray-50 text-gray-600"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Submit block */}
          <button
            type="submit"
            disabled={isLoading}
            id="btn-process-analysis"
            className="w-full py-4 px-6 bg-navy-500 hover:bg-navy-600 hover:shadow-lg disabled:bg-gray-300 disabled:shadow-none text-white font-bold text-sm rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer border-t border-white/10"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-gold-300" />
                Mengkalkulasi Analisis Psiko-Emosional AI...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-gold-250 animate-pulse" />
                Dapatkan Laporan Analisis & Rekomendasi Terapi AI
              </>
            )}
          </button>
        </div>

        {/* Informative sidebar */}
        <div className="md:col-span-2 space-y-4 text-sm text-gray-700 bg-navy-50 bg-opacity-50 p-6 rounded-3xl border border-navy-100 flex flex-col justify-between">
          <div className="space-y-4">
            <h4 className="font-semibold text-navy-500 flex items-center gap-1.5 border-b border-navy-100 pb-2">
              <ClipboardList className="w-4 h-4 text-gold-400" /> Tahap Anamnese
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed font-sans">
              Formulir pengkajian emosi (anamnese) adalah data verbal penting. Kombinasi instrumen verbal dengan visual mikroekspresi wajah membantu mendidikasikan area bawah sadar yang tersumbat (mental block).
            </p>
            <div className="p-3 bg-white rounded-xl border border-navy-105 border-opacity-60 space-y-2 text-xs">
              <span className="font-bold text-navy-500">MENGAPA INDIKATOR INI PENTING?</span>
              <p className="text-[11px] text-gray-500 font-sans leading-relaxed">
                Keluhan verbal mewakili kesadaran logis klien. Selisih ekspresi antara keluhan sadar dengan ketegangan visual rahang/alis memberikan hipotesis kesenjangan batin (internal conflict) terdalam.
              </p>
            </div>
          </div>

          <div className="bg-white bg-opacity-70 border border-gold-200 border-opacity-60 rounded-2xl p-4 mt-6">
            <p className="text-[10px] text-gold-700 leading-normal font-sans italic">
              "Ketika kata-kata menutupi rasa sakit batin, ketegangan otot di sekitar mata dan rahang bawah tetap menyimpan catatan emosi yang jujur."
            </p>
            <span className="text-[9px] block text-right mt-1 font-mono text-gold-600">— Abuzi Training & Hipnoterapi</span>
          </div>
        </div>
      </form>
    </div>
  );
}
