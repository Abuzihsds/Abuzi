/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FullAnalysisReport } from "../types";
import { getAccessToken } from "./firebaseAuth";

/**
 * Creates a beautiful text representation of the psychological report.
 */
export function compileReportText(report: FullAnalysisReport): string {
  const { clientName, analyzedAt, scanResult, assessment, insight, hypnotherapy, script } = report;
  const analysisTime = analyzedAt ? new Date(analyzedAt).toLocaleString("id-ID") : new Date().toLocaleString("id-ID");

  let text = `========================================================================
             ABUZI EMOTIONAL INSIGHT AI™ - REPORT OF EXPLORATION
========================================================================

DETAIL KLIEN:
------------------------------------------------------------------------
• Nama Lengkap Klien: ${clientName || "Klien Umum"}
• Waktu Sesi Analisis: ${analysisTime}
• Lembaga Pengkaji  : Abuzi Training & Hipnoterapi

========================================================================
\n`;

  // Section 1: Facial Scan
  if (scanResult) {
    text += `I. HASIL OBSERVASI EKSPRESI WAJAH VISUAL
------------------------------------------------------------------------
✦ Tingkat Ketegangan Wajah: ${scanResult.tension_level}

✦ Hasil Pengamatan Visual Detail Per Area:
  - Dahi             : ${scanResult.facial_areas.dahi}
  - Alis             : ${scanResult.facial_areas.alis}
  - Mata             : ${scanResult.facial_areas.mata}
  - Area Sekitar Mata: ${scanResult.facial_areas.area_sekitar_mata}
  - Pipi             : ${scanResult.facial_areas.pipi}
  - Bibir            : ${scanResult.facial_areas.bibir}
  - Rahang           : ${scanResult.facial_areas.rahang}

✦ Estimasi Indikasi Emosi Visual:
${scanResult.emotion_scores.map(e => `  • ${e.emotion}: ${e.percentage}%`).join("\n")}

✦ Ringkasan Evaluasi Profesional:
  "${scanResult.professional_summary}"

========================================================================
\n`;
  }

  // Section 2: Assessment
  if (assessment) {
    text += `II. PENGKAJIAN EMOSIONAL VERBAL (ANAMNESE)
------------------------------------------------------------------------
✦ Keluhan Utama Saat Ini:
  "${assessment.keluhanUtama}"

✦ Aspek yang Paling Mengganggu (Akar Kegelisahan):
  "${assessment.palingMengganggu || "-"}"

✦ Harapan Perubahan yang Diinginkan (Tujuan Sesi):
  "${assessment.inginBerubah || "-"}"

✦ Indikator Kondisi Parameter Emosi:
  - Emosi Utama Dominan : ${assessment.emosiDominan.join(", ")}
  - Tingkat Intensitas   : ${assessment.intensitas} / 10
  - Rentang Durasi       : ${assessment.durasi}

========================================================================
\n`;
  }

  // Section 3: Insights
  if (insight) {
    text += `III. EMOTIONAL INSIGHTS AI - ANALISIS PIKIRAN BAWAH SADAR
------------------------------------------------------------------------
✦ Sintesis & Diagnosis Kondisi Saat Ini:
  "${insight.ringkasanKondisi}"

✦ Konflik Internal Bawah Sadar:
${insight.konflikInternal.map(item => `  • ${item}`).join("\n")}

✦ Kebutuhan Emosional Dasar (Emotional Core Needs):
${insight.kebutuhanEmosional.map(item => `  • ${item}`).join("\n")}

✦ Peluang Resistensi / Mental Block:
${insight.mentalBlock.map(item => `  • ${item}`).join("\n")}

========================================================================
\n`;
  }

  // Section 4: Hypnotherapy Recommendations
  if (hypnotherapy) {
    text += `IV. REKOMENDASI TEKNIK INTERVENSI HIPNOTERAPI
------------------------------------------------------------------------
✦ Tujuan Utama Terapi:
  "${hypnotherapy.tujuanTerapi}"

✦ Fokus Utama Intervensi:
  "${hypnotherapy.fokusIntervensi}"

✦ Rancangan Teknik Hipnoterapi & Terapi Komplementer:
${hypnotherapy.teknik.map((tech, i) => `  ${i + 1}. [${tech.nama}]
     Justifikasi Terapi: ${tech.alasan}`).join("\n\n")}

✦ 10 Pertanyaan Eksplorasi Coaching Bawah Sadar (Intake & Interview):
${hypnotherapy.pertanyaanEksplorasi.map((q, i) => `  ${i + 1}. ${q}`).join("\n")}

========================================================================
\n`;
  }

  // Section 5: Script Drafts
  if (script) {
    text += `V. SCRIPT ASSISTANT - DRAF SUGESTI HIPNOTIK INDONESIA
------------------------------------------------------------------------
✦ Sasaran Utama Draf Sugesti : ${script.tujuanSesi}

✦ A. Hipnotalk Awal (Rapport & Pre-Induction):
  "${script.hipnotalkAwal}"

✦ B. Eksplorasi Somatik Fisik (Somatic Bridging):
${script.pertanyaanEksplorasiScript.map((q, i) => `  - ${q}`).join("\n")}

✦ C. Naskah Sugesti Terapeutik (Induksi & Sugesti Utama):
${script.sugestiTerapeutikAwal}

✦ D. Naskah Future Pacing (Menanamkan Keyakinan Sukses Masa Depan):
  "${script.futurePacingSederhana}"

✦ E. Tugas Rumah Pemberdayaan Klien (Self-Affirmative Homework):
${script.tugasRumahKlien}

========================================================================
\n`;
  }

  text += `DISCLAIMER PEMAKAIAN INTEGRATIF:
------------------------------------------------------------------------
Hasil analisis di atas bersifat observasional opsional, edukatif, dan reflektif. Bukan merupakan diagnosis medis maupun psikologis klinis formal. Aplikasi TIDAK mengklaim membaca pikiran, mendeteksi kebohongan absolut, atau menebak karakter bawaan permanen klien. Gunakan sebagai instrumen eksplorasi bersama praktisi berwenang.

------------------------------------------------------------------------
Abuzi Emotional Insight AI™ © 2026 - Abuzi Training & Hipnoterapi
========================================================================`;

  return text;
}

/**
 * Creates a brand new Google Doc in the user's account and writes the report text inside.
 * Returns the created document ID.
 */
export async function createGoogleDoc(report: FullAnalysisReport): Promise<string> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sesi Google Anda belum terhubung. Silakan hubungkan akun Google Docs terlebih dahulu.");
  }

  const docTitle = `Laporan Abuzi AI - ${report.clientName || "Klien Umum"}`;

  // 1. Create a blank document
  const createRes = await fetch("https://docs.googleapis.com/v1/documents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: docTitle,
    }),
  });

  if (!createRes.ok) {
    const errData = await createRes.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Gagal membuat dokumen baru di Google Docs.");
  }

  const { documentId } = await createRes.json();
  const textContent = compileReportText(report);

  // 2. Insert the report text into the created document
  const updateRes = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: [
        {
          insertText: {
            text: textContent,
            location: {
              index: 1,
            },
          },
        },
      ],
    }),
  });

  if (!updateRes.ok) {
    const errData = await updateRes.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Gagal mengisi naskah laporan ke Google Docs.");
  }

  return documentId;
}

/**
 * Downloads a Google Doc formatted as PDF or DOCX using the Google Drive Export API.
 */
export async function exportGoogleDoc(documentId: string, mimeType: string, filename: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sesi Google Anda belum terhubung. Silakan hubungkan kembali.");
  }

  const url = `https://www.googleapis.com/drive/v3/files/${documentId}/export?mimeType=${encodeURIComponent(mimeType)}`;
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "Unknown error");
    console.error("Export failure:", errText);
    throw new Error("Gagal mengunduh file hasil export dari Google Drive. Pastikan scope disetujui.");
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(downloadUrl);
  a.remove();
}

export interface CreatedFormInfo {
  formId: string;
  responderUri: string;
}

/**
 * Dynamically creates a customized Client Intake Form on Google Forms.
 */
export async function createIntakeGoogleForm(): Promise<CreatedFormInfo> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sesi Google Anda belum terhubung. Silakan hubungkan akun Google terlebih dahulu.");
  }

  // 1. Create a blank form
  const createFormRes = await fetch("https://forms.googleapis.com/v1/forms", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      info: {
        title: "Abuzi AI - Formulir Konsultasi & Intake Klien",
        documentTitle: "Abuzi Client Intake Form (" + new Date().toLocaleDateString("id-ID") + ")",
        description: "Selamat datang di lembar pengkajian emosional verbal Abuzi Training & Hipnoterapi. Sila isi dengan jujur apa yang Anda rasakan agar kami dapat menganalisis dan mendesain rekomendasi hipnoterapi terbaik untuk Anda."
      }
    }),
  });

  if (!createFormRes.ok) {
    const errData = await createFormRes.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Gagal membuat Google Form baru.");
  }

  const { formId, responderUri } = await createFormRes.json();

  // 2. Populate questions inside form using batchUpdate
  const populateRes = await fetch(`https://forms.googleapis.com/v1/forms/${formId}:batchUpdate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: [
        {
          createItem: {
            item: {
              title: "Nama Lengkap Anda",
              description: "Masukkan nama lengkap sesuai identitas untuk pencatatan riwayat sesi klinis.",
              questionItem: {
                question: {
                  required: true,
                  textQuestion: {}
                }
              }
            },
            location: { index: 0 }
          }
        },
        {
          createItem: {
            item: {
              title: "1. Apa Keluhan Utama Anda Saat Ini?",
              description: "Ceritakan kendala, hambatan, kecemasan atau gelombang emosi tidak nyaman yang Anda rasakan.",
              questionItem: {
                question: {
                  required: true,
                  textQuestion: { paragraph: true }
                }
              }
            },
            location: { index: 1 }
          }
        },
        {
          createItem: {
            item: {
              title: "2. Apa Aspek yang Paling Mengganggu (Akar Kegelisahan)?",
              description: "Pikiran terburuk apa, situasi kapan, atau imajinasi apa yang paling mengusik kenyamanan batin Anda?",
              questionItem: {
                question: {
                  required: false,
                  textQuestion: { paragraph: true }
                }
              }
            },
            location: { index: 2 }
          }
        },
        {
          createItem: {
            item: {
              title: "3. Harapan Perubahan Apa Yang Diinginkan (Tujuan Sesi)?",
              description: "Setelah sesi terapi selesai, kondisi emosi, ketenangan, atau keberdayaan diri seperti apa yang paling Anda impikan?",
              questionItem: {
                question: {
                  required: false,
                  textQuestion: { paragraph: true }
                }
              }
            },
            location: { index: 3 }
          }
        },
        {
          createItem: {
            item: {
              title: "4. Manakah Pilihan Emosi Dominan Yang Sering Membuncah?",
              description: "Pilih satu atau beberapa emosi yang Anda rasakan paling mengganggu akhir-akhir ini.",
              questionItem: {
                question: {
                  required: true,
                  choiceQuestion: {
                    type: "CHECKBOX",
                    options: [
                      { value: "Cemas" },
                      { value: "Takut" },
                      { value: "Marah" },
                      { value: "Sedih" },
                      { value: "Kecewa" },
                      { value: "Bersalah" },
                      { value: "Malu" },
                      { value: "Bingung" },
                      { value: "Kehilangan motivasi" },
                      { value: "Overthinking" }
                    ]
                  }
                }
              }
            },
            location: { index: 4 }
          }
        },
        {
          createItem: {
            item: {
              title: "5. Seberapa Tingkat Intensitas Emosi Tersebut (Skala 1 - 10)?",
              description: "Pilih angka yang mewakili beban emosi Anda: 1 (Ringan sekali) sampai 10 (Sangat ekstrem / Sumpah mengganggu).",
              questionItem: {
                question: {
                  required: true,
                  choiceQuestion: {
                    type: "RADIO",
                    options: [
                      { value: "1" },
                      { value: "2" },
                      { value: "3" },
                      { value: "4" },
                      { value: "5" },
                      { value: "6" },
                      { value: "7" },
                      { value: "8" },
                      { value: "9" },
                      { value: "10" }
                    ]
                  }
                }
              }
            },
            location: { index: 5 }
          }
        },
        {
          createItem: {
            item: {
              title: "6. Berapa Lama Hambatan Emosi Ini Sudah Berlangsung?",
              description: "Kira-kira jangka waktu Anda memikul beban emosi belakangan ini.",
              questionItem: {
                question: {
                  required: true,
                  choiceQuestion: {
                    type: "RADIO",
                    options: [
                      { value: "<1 bulan" },
                      { value: "1–6 bulan" },
                      { value: ">6 bulan" },
                      { value: "Bertahun-tahun" }
                    ]
                  }
                }
              }
            },
            location: { index: 6 }
          }
        }
      ]
    }),
  });

  if (!populateRes.ok) {
    const errData = await populateRes.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Gagal menyisipkan butir pertanyaan di Google Form.");
  }

  return { formId, responderUri };
}

export interface ParsedFormSubmission {
  clientName: string;
  keluhanUtama: string;
  palingMengganggu: string;
  inginBerubah: string;
  emosiDominan: string[];
  intensitas: number;
  durasi: "<1 bulan" | "1–6 bulan" | ">6 bulan" | "Bertahun-tahun";
  submittedAt: string;
}

/**
 * Retrieves the latest responses/submissions from a specific Google Form by its ID.
 */
export async function getLatestFormSubmission(formId: string): Promise<ParsedFormSubmission | null> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sesi Google Anda belum terhubung. Silakan hubungkan kembali.");
  }

  // 1. Fetch form metadata to map item IDs to positions / question titles
  const metaRes = await fetch(`https://forms.googleapis.com/v1/forms/${formId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!metaRes.ok) {
    const errData = await metaRes.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Gagal memuat metadata formulir dari ID yang diberikan.");
  }

  const formMeta = await metaRes.json();
  const items = formMeta.items || [];
  
  // Create a map of questionId to index or target key
  const questionMap: Record<string, string> = {};
  items.forEach((item: any, idx: number) => {
    const qId = item.questionItem?.question?.questionId;
    if (qId) {
      const title = (item.title || "").toLowerCase();
      if (title.includes("nama") || idx === 0) {
        questionMap[qId] = "clientName";
      } else if (title.includes("keluhan") || title.includes("1.") || idx === 1) {
        questionMap[qId] = "keluhanUtama";
      } else if (title.includes("mengganggu") || title.includes("2.") || idx === 2) {
        questionMap[qId] = "palingMengganggu";
      } else if (title.includes("harapan") || title.includes("ubah") || title.includes("3.") || idx === 3) {
        questionMap[qId] = "inginBerubah";
      } else if (title.includes("emosi dominan") || title.includes("4.") || idx === 4) {
        questionMap[qId] = "emosiDominan";
      } else if (title.includes("intensitas") || title.includes("5.") || idx === 5) {
        questionMap[qId] = "intensitas";
      } else if (title.includes("durasi") || title.includes("6.") || idx === 6) {
        questionMap[qId] = "durasi";
      }
    }
  });

  // 2. Fetch responses
  const respRes = await fetch(`https://forms.googleapis.com/v1/forms/${formId}/responses`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!respRes.ok) {
    const errData = await respRes.json().catch(() => ({}));
    // Google Forms responses API throws fine-grained errors if there are no responses yet
    if (respRes.status === 404 || errData.error?.message?.includes("no responses")) {
      return null;
    }
    throw new Error(errData.error?.message || "Gagal mengambil daftar jawaban instrumen Google Form.");
  }

  const respData = await respRes.json();
  const responsesList = respData.responses || [];
  if (responsesList.length === 0) {
    return null;
  }

  // Sort responses by lastSubmittedTime descending
  responsesList.sort((a: any, b: any) => {
    return new Date(b.lastSubmittedTime).getTime() - new Date(a.lastSubmittedTime).getTime();
  });

  const latest = responsesList[0];
  const answersObj = latest.answers || {};

  // Setup placeholders
  const result: ParsedFormSubmission = {
    clientName: "Nama Klien Umum",
    keluhanUtama: "",
    palingMengganggu: "",
    inginBerubah: "",
    emosiDominan: ["Cemas"],
    intensitas: 5,
    durasi: "1–6 bulan",
    submittedAt: latest.lastSubmittedTime,
  };

  // Populate actual answers
  Object.keys(answersObj).forEach((qId) => {
    const targetKey = questionMap[qId];
    if (targetKey) {
      const textAnswers = answersObj[qId].textAnswers?.answers || [];
      const values = textAnswers.map((ans: any) => ans.value);
      if (values.length > 0) {
        if (targetKey === "emosiDominan") {
          result.emosiDominan = values;
        } else if (targetKey === "intensitas") {
          const numVal = parseInt(values[0]);
          result.intensitas = isNaN(numVal) ? 5 : Math.max(1, Math.min(10, numVal));
        } else if (targetKey === "durasi") {
          const durStr = values[0];
          if (["<1 bulan", "1–6 bulan", ">6 bulan", "Bertahun-tahun"].includes(durStr)) {
            result.durasi = durStr as ParsedFormSubmission["durasi"];
          } else {
            result.durasi = "1–6 bulan";
          }
        } else {
          // Plain strings
          (result as any)[targetKey] = values.join(", ");
        }
      }
    }
  });

  return result;
}
