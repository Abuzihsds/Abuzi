import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up JSON body limits to handle uploaded base64 photos easily
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

let aiClient: GoogleGenAI | null = null;

/**
 * Lazy initialize Google GenAI SDK
 */
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is not set. Please add it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

/**
 * Endpoint 1: Healthcheck
 */
app.get("/api/health", (_req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

/**
 * Helper function for retrying Gemini API calls to mitigate high demand/busy errors
 * Implements exponential backoff: 3s, 6s, 12s, 24s, 48s (max 5 retries)
 */
const callGeminiWithRetry = async <T>(fn: () => Promise<T>, maxAttempts = 6): Promise<T> => {
  let lastError: any = null;
  const baseDelay = 3000;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const startTime = Date.now();
      const res = await fn();
      const endTime = Date.now();
      console.log(`[API Log] Gemini call success on attempt ${i + 1}/${maxAttempts} (Took ${endTime - startTime}ms)`);
      return res;
    } catch (err: any) {
      lastError = err;
      const status = err.status || err.statusCode;
      const errorMessage = err.message || err.toString();
      console.warn(`[API Log] Gemini API call failed (attempt ${i + 1}/${maxAttempts}) | Status: ${status} | Error: ${errorMessage}`);
      
      // Do not retry on permanent bad request errors, except if they explicitly mention high demand
      const isRetryableStatus = [429, 500, 502, 503, 504].includes(status) || errorMessage.includes("503") || errorMessage.includes("High Demand");
      
      if (!isRetryableStatus && status === 400 && !errorMessage.includes("429") && !errorMessage.includes("503")) {
          throw err;
      }
      
      if (i < maxAttempts - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.log(`[API Log] Retrying in ${delay / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
};

/**
 * Endpoint 2: Facial Emotional Scan
 */
app.post("/api/scan", async (req: Request, res: Response): Promise<void> => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      res.status(400).json({ error: "Missing imageBase64 data in request body." });
      return;
    }

    // Extract mime type and clean base64 data using a highly robust split-based method
    let mimeType = "image/jpeg";
    let cleanedData = imageBase64;

    if (imageBase64.includes(";base64,")) {
      const parts = imageBase64.split(";base64,");
      const mimePart = parts[0];
      cleanedData = parts[1];

      const mimeMatch = mimePart.match(/data:(image\/[a-zA-Z0-9-.+]+)/);
      if (mimeMatch) {
        mimeType = mimeMatch[1];
      }
    }

    // Strip whitespaces, newlines, and carriage returns which throw off the Gemini inlineData decoder
    cleanedData = cleanedData.replace(/\s+/g, "");

    const ai = getGeminiClient();

    const systemInstruction = `Anda adalah seorang AI Facial Analysis Expert profesional untuk observasi visual wajah, yang bermitra sebagai asisten eksplorasi di Abuzi Training & Hipnoterapi.

Misi Anda adalah melakukan observasi visual area wajah klien dari foto yang diberikan untuk membantu sesi refleksi diri dan coaching (bukan diagnosis medis maupun psikologis).
SANGAT PENTING: Ikuti panduan etika dan keamanan berikut:
1. JANGAN PERNAH mengklaim dapat membaca pikiran, mendeteksi kebohongan, mendiagnosis gangguan secara klinis, atau menebak sifat bawaan/karakter permanen.
2. Gunakan bahasa yang objektif, netral, observasional, dan aman.
3. Selalu gunakan penolakan halus seperti: "terlihat adanya indikasi", "tampak kemungkinan", "berdasarkan observasi visual", "perlu dikonfirmasi melalui komunikasi langsung".
4. Fokuskan observasi untuk coaching, relaksasi, dan edukasi emosional.
5. Bahasa output harus Bahasa Indonesia yang etis, taktis, elegan, dan profesional.`;

    const promptText = `Lakukan observasi wajah di bawah ini dengan berfokus pada isyarat visual yang tampak.
Analisis dengan mengobservasi ketegangan pada area: dahi, alis, mata, area sekitar mata, pipi, bibir, dan rahang.
Berikan estimasi persentase indikasi emosional yang terlihat secara visual (Tenang, Tegang, Senang, Sedih, Khawatir, Marah, Netral). Total tidak harus 100%, ini melambangkan tingkat kemunculan tiap indikasi secara visual (skala 0-100).
Kembalikan respons murni dalam JSON terstruktur.`;

    const requestStartTime = Date.now();
    console.log(`[API Log] Starting Facial Emotional Scan using model: gemini-2.5-flash | Payload Size: ${Math.round(cleanedData.length * 0.75 / 1024)} KB`);

    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: mimeType,
            data: cleanedData,
          },
        },
        { text: promptText },
      ],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            facial_areas: {
              type: Type.OBJECT,
              properties: {
                dahi: { type: Type.STRING, description: "Observasi area dahi secara visual (misal: tampak rileks, terlihat kerutan)" },
                alis: { type: Type.STRING, description: "Observasi alis (misal: tampak simetris, posisi alis)" },
                mata: { type: Type.STRING, description: "Observasi mata (misal: arah pandangan, intensitas tatapan)" },
                area_sekitar_mata: { type: Type.STRING, description: "Observasi area sekitar mata (misal: tampak tegang, tampak rileks)" },
                pipi: { type: Type.STRING, description: "Observasi pipi (misal: tampak datar, terlihat tertarik)" },
                bibir: { type: Type.STRING, description: "Observasi bibir (misal: posisi sudut bibir, tampak mengatup)" },
                rahang: { type: Type.STRING, description: "Observasi rahang (misal: tampak rileks, terlihat indikasi ketegangan)" },
              },
              required: ["dahi", "alis", "mata", "area_sekitar_mata", "pipi", "bibir", "rahang"],
            },
            emotion_scores: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  emotion: { type: Type.STRING, description: "Tenang | Tegang | Senang | Sedih | Khawatir | Marah | Netral" },
                  percentage: { type: Type.INTEGER, description: "Skor indikasi visual emosi (0-100)" },
                },
                required: ["emotion", "percentage"],
              },
            },
            tension_level: { type: Type.STRING, description: "Tingkat ketegangan wajah: Rendah | Sedang | Tinggi" },
            professional_summary: {
              type: Type.STRING,
              description: "Ringkasan profesional naratif dalam bahasa Indonesia dengan bahasa yang terapeutik, hati-hati (misal menggunakan 'terlihat adanya indikasi', dsb), santun, dan menaruh empati besar.",
            },
          },
          required: ["facial_areas", "emotion_scores", "tension_level", "professional_summary"],
        },
      },
    }));

    const outputText = response.text;
    if (!outputText) {
      throw new Error("Failed to receive structured response from Gemini API.");
    }

    const endTime = Date.now();
    console.log(`[API Log] Scan Completed in ${endTime - requestStartTime}ms`);

    const parsedJson = JSON.parse(outputText);
    res.json(parsedJson);

  } catch (err: any) {
    console.error(`[API Log] Final Error during facial emotional scan:`, err.message || err);
    res.status(500).json({ error: "Server AI sedang sibuk atau analisis diproses lebih lama dari biasanya. Silakan coba beberapa saat lagi." });
  }
});

/**
 * Endpoint 3: Emotional Assessment & Insights & Hypnotherapy Recommendations & Script Helper
 */
app.post("/api/analyze", async (req: Request, res: Response): Promise<void> => {
  try {
    const { assessment, scanResult, clientName } = req.body;

    if (!assessment) {
      res.status(400).json({ error: "Missing assessment data in request body." });
      return;
    }

    const ai = getGeminiClient();

    const requestStartTime = Date.now();
    console.log(`[API Log] Starting Analysis using model: gemini-1.5-flash for client: ${clientName || "Klien"}`);

    const systemInstruction = `Anda adalah seorang Konselor, Psikolog Klinis, Hipnoterapis Senior, dan Coach Profesional yang bertindak sebagai AI Core Assistant untuk Abuzi Training & Hipnoterapi.

Fokus Anda adalah memproses pengkajian awal klien secara utuh untuk membantu terapis merancang intervensi hipnoterapi yang presisi.

ATURAN REVISI KEDISIPLINAN:
1. JANGAN PERNAH membuat diagnosis medis atau gangguan psikologis klinis formal. Susun output secara eksploratif berdasarkan observasi.
2. Selalu gunakan perspektif eksploratif. JANGAN PERNAH mengklaim dapat mendeteksi kebohongan atau menebak karakter permanen seseorang. Gunakan frasa "terlihat adanya indikasi", dsb.
3. Selalu munculkan diksi psikologis yang memberdayakan, ramah, aman, dan tidak diskriminatif.
4. Gunakan bahasa Indonesia yang profesional, ramah, penuh empati, dan memberdayakan klien bagi ranah refleksi diri.`;

    const promptText = `Lakukan analisis psiko-emosional untuk kepentingan asisten hipnoterapi dan coach berdasarkan input data klien berikut:
    
- Nama Klien: ${clientName || "Klien Umum"}
- Keluhan Utama: "${assessment.keluhanUtama}"
- Hal yang Paling Mengganggu: "${assessment.palingMengganggu}"
- Harapan / Keinginan Berubah: "${assessment.inginBerubah}"
- Emosi Dominan Saat Ini: ${Array.isArray(assessment.emosiDominan) ? assessment.emosiDominan.join(", ") : "Tidak ditentukan"}
- Intensitas Gangguan (1-10): ${assessment.intensitas}
- Durasi Gejala: ${assessment.durasi}

${
  scanResult
    ? `Analisislah data ini juga dikorelasikan secara ilmiah dengan Hasil Facial Emotional Scan Wajah klien sebelumnya:
- Tingkat Ketegangan Wajah: ${scanResult.tension_level}
- Ringkasan Observasi Visual Wajah: "${scanResult.professional_summary}"
- Skor Emosi Berbasis Wajah: ${
        Array.isArray(scanResult.emotion_scores)
          ? scanResult.emotion_scores.map((e: any) => `${e.emotion} (${e.percentage}%)`).join(", ")
          : "N/A"
      }`
    : "Catatan: Klien tidak melakukan Facial Scan, analisis murni didasarkan pada formulir kuesioner verbal."
}

Harap berikan respons berstruktur JSON lengkap mengikuti detail berikut:
1. Insight:
   - ringkasanKondisi: Ringkasan mendetail kondisi psiko-emosional saat ini secara verbal-visual (120-180 kata).
   - konfliktInternal: Daftar kemungkinan konflik internal bawah sadar klien (misal: "ingin maju tetapi takut gagal" atau "ingin dihargai tetapi merasa tidak layak"). Berikan minimal 3 poin.
   - kebutuhanEmosional: Daftar kebutuhan emosional dasar yang masih mendambakan pemenuhan (misal: rasa aman, cinta tanpa syarat, pengakuan, kendali diri, dsb). Berikan minimal 3 poin.
   - mentalBlock: Hambatan mental sadar/bawah sadar yang terbentuk di dalam diri (misal: fear of failure, unresolved emotional pain, perfectionism, dsb). Berikan minimal 3 poin.

2. Hypnotherapy Assistant:
   - teknik: Rekomendasikan teknik hipnoterapi yang sangat relevan untuk kasus ini. Pilih teknik-teknik ASLI dari daftar berikut saja:
     * Affect Bridge
     * Regression
     * Parts Therapy
     * Reframing
     * Forgiveness Therapy
     * Inner Child Therapy
     * Ego Strengthening
     * Future Pacing
     * Anchoring
     * NLP Swish Pattern
     * EFT (Emotional Freedom Techniques)
     (Berikan minimal 3-4 teknik, lengkap dengan alasan pemilihannya secara profesional psikologis).
   - pertanyaanEksplorasi: Minimal 10 pertanyaan coaching psikologis mendalam untuk dieksplorasi oleh terapis guna melacak akar masalah.
   - tujuanTerapi: Deskripsi tujuan utama yang ingin dicapai melalui intervensi hipnoterapi.
   - fokusIntervensi: Fokus intervensi yang krusial yang harus ditekankan selama penanganan.

3. Script Assistant:
   - tujuanSesi: Tujuan dari naskah hipnoterapi ini.
   - hipnotalkAwal: Paragraf induksi ringan / hypnotalk awal untuk membangun kenyamanan & rasa saling percaya dengan klien (100-150 kata).
   - pertanyaanEksplorasiScript: 5 pertanyaan penuntun terapeutik saat klien dalam kedalaman relaksasi ringan untuk mengenali letak emosi di tubuh fisik.
   - sugestiTerapeutikAwal: Naskah sugesti terapeutik awal yang sangat menenangkan, memotivasi, dan menanamkan sugesti positif di alam bawah sadar klien (150-250 kata).
   - futurePacingSederhana: Paragraf penajaman masa depan sukses di mana klien membayangkan kembali kehidupan barunya (80-120 kata).
   - tugasRumahKlien: Tugas sederhana yang memberdayakan klien di rumah (seperti latihan pernapasan, self-hypnosis, dsb).

Kembalikan isi JSON murni tanpa hiasan markdown lain di luarnya.`;

    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insight: {
              type: Type.OBJECT,
              properties: {
                ringkasanKondisi: { type: Type.STRING },
                konflikInternal: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                kebutuhanEmosional: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                mentalBlock: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["ringkasanKondisi", "konflikInternal", "kebutuhanEmosional", "mentalBlock"],
            },
            hypnotherapy: {
              type: Type.OBJECT,
              properties: {
                teknik: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      nama: { type: Type.STRING },
                      alasan: { type: Type.STRING },
                    },
                    required: ["nama", "alasan"],
                  },
                },
                pertanyaanEksplorasi: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                tujuanTerapi: { type: Type.STRING },
                fokusIntervensi: { type: Type.STRING },
              },
              required: ["teknik", "pertanyaanEksplorasi", "tujuanTerapi", "fokusIntervensi"],
            },
            script: {
              type: Type.OBJECT,
              properties: {
                tujuanSesi: { type: Type.STRING },
                hipnotalkAwal: { type: Type.STRING },
                pertanyaanEksplorasiScript: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                sugestiTerapeutikAwal: { type: Type.STRING },
                futurePacingSederhana: { type: Type.STRING },
                tugasRumahKlien: { type: Type.STRING },
              },
              required: [
                "tujuanSesi",
                "hipnotalkAwal",
                "pertanyaanEksplorasiScript",
                "sugestiTerapeutikAwal",
                "futurePacingSederhana",
                "tugasRumahKlien",
              ],
            },
          },
          required: ["insight", "hypnotherapy", "script"],
        },
      },
    }));

    const outputText = response.text;
    if (!outputText) {
      throw new Error("Failed to receive structured deep analytical response from Gemini.");
    }

    const endTime = Date.now();
    console.log(`[API Log] Full Analysis Completed in ${endTime - requestStartTime}ms`);

    const parsedJson = JSON.parse(outputText);
    res.json(parsedJson);

  } catch (err: any) {
    console.error(`[API Log] Final Error during emotional assessment analysis:`, err.message || err);
    res.status(500).json({ error: "Analisis sedang diproses lebih lama dari biasanya. Mohon coba beberapa saat lagi." });
  }
});

/**
 * Handle Vite Development and Production static assets
 */
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Abuzi Emotional Insight AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
