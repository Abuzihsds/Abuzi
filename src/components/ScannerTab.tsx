/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { Camera, Image as ImageIcon, Sparkles, RefreshCw, AlertCircle, CheckCircle } from "lucide-react";
import { FacialScanResult } from "../types";

interface ScannerTabProps {
  onScanComplete: (result: FacialScanResult) => void;
  savedScanResult?: FacialScanResult;
}

/**
 * Resizes and compresses any input image data URL to a maximum width/height of 800px
 * and sets the output format to JPEG with 0.8 quality to keep payload lightweight (<100KB).
 */
const resizeAndCompressImage = (dataUrl: string, maxWidth = 800, maxHeight = 800): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // Handle scaling keeping the aspect ratio
      if (width > maxWidth || height > maxHeight) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      } else {
        resolve(dataUrl);
      }
    };
    img.onerror = () => {
      resolve(dataUrl);
    };
    img.src = dataUrl;
  });
};

export default function ScannerTab({ onScanComplete, savedScanResult }: ScannerTabProps) {
  const [mode, setMode] = useState<"choose" | "upload" | "camera">("choose");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [result, setResult] = useState<FacialScanResult | null>(savedScanResult || null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Sync saved scan if changed externally
  useEffect(() => {
    if (savedScanResult) {
      setResult(savedScanResult);
    }
  }, [savedScanResult]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      setMode("camera");
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setError("Gagal mengakses kamera. Silakan periksa izin kamera perangkat Anda atau gunakan mode Upload Foto.");
      setMode("choose");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");

      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        // Flip horizontal to act as a proper mirror
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Reset scale/translate
        context.setTransform(1, 0, 0, 1, 0, 0);

        const dataUrl = canvas.toDataURL("image/jpeg");
        const compressed = await resizeAndCompressImage(dataUrl);
        setPreviewUrl(compressed);
        stopCamera();
        setMode("upload");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await resizeAndCompressImage(reader.result as string);
          setPreviewUrl(compressed);
        } catch (err) {
          console.error("Gagal melakukan kompresi gambar asli", err);
          setPreviewUrl(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await resizeAndCompressImage(reader.result as string);
          setPreviewUrl(compressed);
        } catch (err) {
          console.error("Gagal melakukan kompresi gambar asli", err);
          setPreviewUrl(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const submitToScan = async () => {
    if (!previewUrl) return;
    setScanning(true);
    setError(null);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: previewUrl }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Gagal mengunggah foto.");
      }

      const scanData: FacialScanResult = await response.json();
      setResult(scanData);
      onScanComplete(scanData);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Gagal memproses analisis wajah. Pastikan gambar memuat wajah yang jelas.");
    } finally {
      setScanning(false);
    }
  };

  const resetScanner = () => {
    stopCamera();
    setPreviewUrl(null);
    setMode("choose");
    setError(null);
  };

  return (
    <div className="fade-in space-y-6" id="fscan-container">
      {/* Title block */}
      <div className="border-b border-navy-100 pb-4">
        <h2 className="font-display text-2xl font-bold text-navy-500">Facial Emotional Scan</h2>
        <p className="text-sm text-gray-600 mt-1">
          Lakukan observasi visual berbasis mikroekspresi mikrootot secara murni menggunakan prinsip analisis isyarat emosional.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-3" id="scan-error">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Terjadi Hambatan</p>
            <p className="text-xs text-red-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Main scanning working area */}
      {!result ? (
        <div className="grid md:grid-cols-5 gap-6">
          <div className="md:col-span-3 flex flex-col items-center justify-center border-2 border-dashed border-navy-100 rounded-3xl bg-gray-50 min-h-[420px] p-6 relative overflow-hidden">
            {/* Choose input mode */}
            {mode === "choose" && (
              <div className="text-center space-y-6 max-w-sm fade-in">
                <div className="mx-auto w-16 h-16 bg-navy-100 rounded-2xl flex items-center justify-center text-navy-500 mb-2">
                  <Sparkles className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-navy-500">Mulai Pindai Wajah Klien</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Gunakan kamera langsung atau unggah potret wajah klien dengan posisi menghadap lurus ke depan dengan pencahayaan yang cukup.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={startCamera}
                    id="btn-open-camera"
                    className="flex items-center justify-center gap-2 bg-navy-500 hover:bg-navy-600 text-white font-medium text-sm px-5 py-3 rounded-xl transition duration-200 cursor-pointer shadow-sm shadow-navy-100"
                  >
                    <Camera className="w-4 h-4" /> Ambil Foto Langsung
                  </button>
                  <button
                    onClick={() => setMode("upload")}
                    id="btn-choose-upload"
                    className="flex items-center justify-center gap-2 border border-navy-200 hover:bg-navy-50 text-navy-500 font-medium text-sm px-5 py-3 rounded-xl transition duration-200 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" /> Upload Foto Wajah
                  </button>
                </div>
              </div>
            )}

            {/* Camera View */}
            {mode === "camera" && (
              <div className="w-full flex flex-col items-center gap-4 fade-in">
                <div className="relative rounded-2xl overflow-hidden bg-black border border-navy-250 aspect-video w-full max-w-md shadow-inner">
                  {/* Mirror view */}
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  <div className="absolute inset-0 border border-gold-300 border-opacity-30 rounded-2xl pointer-events-none flex items-center justify-center">
                    {/* Face boundary overlay */}
                    <div className="w-48 h-64 border-2 border-dashed border-gold-400 border-opacity-50 rounded-[100px] relative">
                      <p className="absolute bottom-4 left-0 right-0 text-center text-white text-[10px] bg-black bg-opacity-60 py-1 rounded-full mx-6 font-medium">Posisikan wajah di dalam oval</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={capturePhoto}
                    id="btn-capture"
                    className="bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition cursor-pointer flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" /> Ambil Gambar
                  </button>
                  <button
                    onClick={resetScanner}
                    id="btn-cancel-cam"
                    className="bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-semibold px-6 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            {/* Upload preview / File chooser */}
            {mode === "upload" && (
              <div className="w-full flex flex-col items-center justify-center p-4 gap-4 fade-in">
                {previewUrl ? (
                  <div className="w-full max-w-sm flex flex-col items-center gap-4 relative">
                    <div className="relative rounded-2xl overflow-hidden border border-navy-100 aspect-square w-64 h-64 shadow-md">
                      <img src={previewUrl} alt="Preview Wajah Klien" className="w-full h-full object-cover" />
                      
                      {scanning && (
                        <>
                          <div className="absolute inset-0 bg-navy-500 bg-opacity-30 flex items-center justify-center">
                            <span className="text-white font-semibold text-xs px-3 py-1 bg-navy-800 bg-opacity-80 rounded-full flex items-center gap-1">
                              <RefreshCw className="w-3 h-3 animate-spin text-gold-300" /> Menganalisis...
                            </span>
                          </div>
                          {/* Animated Scan Line */}
                          <div className="absolute left-0 right-0 h-1 bg-gold-400 shadow-md shadow-gold-300 animate-[bounce_2s_infinite] pointer-events-none"></div>
                        </>
                      )}
                    </div>

                    <div className="flex gap-3">
                      {!scanning && (
                        <>
                          <button
                            onClick={submitToScan}
                            id="btn-start-analysis"
                            className="bg-navy-500 hover:bg-navy-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-md transition cursor-pointer flex items-center gap-1.5"
                          >
                            <Sparkles className="w-4 h-4 text-gold-200" /> Analisis Ekspresi Wajah
                          </button>
                          <button
                            onClick={resetScanner}
                            id="btn-rephoto"
                            className="bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-semibold px-5 py-2.5 rounded-xl transition cursor-pointer flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Ulangi
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className="w-full max-w-md border-2 border-dashed border-navy-200 hover:border-navy-400 bg-white p-8 rounded-2xl text-center cursor-pointer transition flex flex-col items-center gap-4"
                  >
                    <input
                      type="file"
                      id="face-file-input"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <label htmlFor="face-file-input" className="cursor-pointer space-y-4">
                      <div className="mx-auto w-12 h-12 bg-gold-50 rounded-full flex items-center justify-center text-gold-500">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-medium text-sm text-gray-700">Tarik & Lepas Foto di Sini</p>
                        <p className="text-xs text-gray-400 mt-1">atau klik untuk menelusuri folder komputer Anda</p>
                      </div>
                      <span className="inline-block bg-navy-50 hover:bg-navy-100 text-navy-500 text-xs font-semibold px-4 py-2 rounded-lg transition">
                        Pilih Gambar
                      </span>
                    </label>
                  </div>
                )}
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="md:col-span-2 space-y-4 text-sm text-gray-700 bg-navy-50 bg-opacity-50 p-6 rounded-3xl border border-navy-100 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="font-semibold text-navy-500 flex items-center gap-1.5 border-b border-navy-100 pb-2">
                <Sparkles className="w-4 h-4 text-gold-400" /> Cara Kerja Analisis
              </h4>
              <p className="text-xs text-gray-600 leading-relaxed font-sans">
                Aplikasi menggunakan pemrosesan AI tingkat lanjut untuk mendeteksi indikasi ketegangan pada area wajah yang diamati.
              </p>
              <ul className="space-y-2 text-xs text-gray-600 mt-2 list-disc pl-4 font-sans">
                <li>Analisis area kunci meliputi dahi, alis, mata, pipi, bibir, & rahang.</li>
                <li>Mencocokkan konstelasi isyarat visual dengan rentang spektrum emosi manusia.</li>
                <li>Rendah / Sedang / Tinggi melambangkan level ketegangan statis maupun dinamis.</li>
              </ul>
            </div>
            
            <div className="mt-4 p-3 bg-white border border-navy-200 border-opacity-60 rounded-xl">
              <span className="text-[10px] text-navy-400 font-mono tracking-wider block mb-1 uppercase font-semibold">TIPS PENGAMBILAN GAMBAR</span>
              <p className="text-[11px] text-gray-500 leading-normal">
                Pastikan wajah santai, lurus ke depan, mata terbuka normal, dahi tidak terlalu tertutup rambut, dan cahaya menyinari wajah dengan merata dari depan.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Results Section */
        <div className="grid md:grid-cols-5 gap-6 fade-in" id="scan-result-card">
          {/* Summary block */}
          <div className="md:col-span-3 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-600 shadow-inner">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-navy-500">Hasil Observasi Visual Wajah</h3>
                  <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full font-sans">Selesai Dipindai</span>
                </div>
              </div>
              <button
                onClick={resetScanner}
                id="btn-re-scan"
                className="text-xs font-semibold text-gold-600 hover:text-gold-700 flex items-center gap-1 border border-gold-200 hover:bg-gold-50 px-3 py-1.5 rounded-lg cursor-pointer transition"
              >
                <RefreshCw className="w-3 h-3" /> Pindai Wajah Baru
              </button>
            </div>

            {/* Areas Table */}
            <div className="space-y-3">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-navy-400">Observasi Area Isyarat Wajah</h4>
              <div className="grid sm:grid-cols-2 gap-3" id="facial-micro-areas">
                {Object.entries(result.facial_areas).map(([area, desc]) => (
                  <div key={area} className="p-3 bg-gray-50 rounded-xl border border-gray-100/60 transition hover:border-navy-100">
                    <span className="text-xs font-bold text-navy-500 capitalize">{area.replace("_", " ")}</span>
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Narrative text with caution format */}
            <div className="p-4 rounded-xl bg-gold-50/50 border border-gold-100 space-y-2">
              <span className="text-xs font-mono font-bold tracking-widest text-gold-600 uppercase block">Ringkasan Analisis Profesional</span>
              <p className="text-xs leading-relaxed text-gray-700 italic font-sans">
                "{result.professional_summary}"
              </p>
            </div>
          </div>

          {/* Right sidebar scales/metrics */}
          <div className="md:col-span-2 bg-navy-50/60 p-6 rounded-3xl border border-navy-100 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-navy-100 pb-3">
                <h4 className="font-semibold text-sm text-navy-500">Estimasi Konstelasi Emosional</h4>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 font-sans block mb-0.5">Tension Level</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    result.tension_level === 'Tinggi' ? 'bg-red-100 text-red-700' :
                    result.tension_level === 'Sedang' ? 'bg-amber-100 text-amber-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {result.tension_level}
                  </span>
                </div>
              </div>

              {/* Progress bars of emotions */}
              <div className="space-y-3 mt-4" id="emotion-gauges-list">
                {result.emotion_scores?.map((item) => (
                  <div key={item.emotion} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-gray-700">{item.emotion}</span>
                      <span className="font-mono text-navy-500 font-bold">{item.percentage}%</span>
                    </div>
                    {/* Visual Bar */}
                    <div className="h-2 w-full bg-navy-100/50 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold-400 rounded-full transition-all duration-1000"
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-[10px] text-gray-500 leading-normal border-t border-navy-100 pt-3">
              <span className="font-bold text-navy-500 block mb-1">Catatan Eksploratif:</span>
              Persentase di atas melambangkan indikasi pemicuan visual mikro-otot wajah dalam penangkapan foto saat ini. Ini membantu praktisi mendiskusikan apa yang sedang diproses di pikiran klien secara nirkata ketika sesi bimbingan dimulai.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
