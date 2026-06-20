/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from "jspdf";
import { FullAnalysisReport } from "../types";

/**
 * Generates a beautifully formatted, multi-page professional PDF report
 */
export function generatePdfReport(report: FullAnalysisReport): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageHeight = doc.internal.pageSize.height;
  const pageWidth = doc.internal.pageSize.width;
  let currentY = 20;

  // Color Palette Constants
  const navyColor = [27, 58, 96]; // #1b3a60
  const goldColor = [207, 149, 55]; // #cf9537
  const charcoalColor = [51, 51, 51]; // #333333
  const lightBgColor = [240, 244, 248]; // #f0f4f8

  // Helper function to draw a header on subsequent pages
  const drawPageHeaderFooter = (pageNum: number, totalPages: number) => {
    // Top Accent line
    doc.setDrawColor(goldColor[0], goldColor[1], goldColor[2]);
    doc.setLineWidth(1.5);
    doc.line(15, 10, pageWidth - 15, 10);

    // Header Text
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text("ABUZI EMOTIONAL INSIGHT AI™ - LAPORAN EKSPRESI & ASISTEN TERAPI", 15, 15);
    doc.text(`Klien: ${report.clientName}`, pageWidth - 15, 15, { align: "right" });

    // Bottom Accent line
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.line(15, pageHeight - 15, pageWidth - 15, pageHeight - 15);

    // Footer Text
    doc.setFontSize(8);
    doc.text("Abuzi Training & Hipnoterapi", 15, pageHeight - 10);
    doc.text(`Halaman ${pageNum} dari ${totalPages}`, pageWidth - 15, pageHeight - 10, { align: "right" });
  };

  // Helper to safely append text lines with auto-paging
  const printWrappedText = (
    text: string,
    x: number,
    fontSize: number,
    color: number[],
    fontStyle: "normal" | "bold" | "italic" = "normal",
    lineSpacing = 6,
    maxWidth = 180
  ) => {
    doc.setFont("Helvetica", fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);

    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      if (currentY > pageHeight - 25) {
        doc.addPage();
        currentY = 25;
      }
      doc.text(line, x, currentY);
      currentY += lineSpacing;
    }
  };

  // Helper to draw clean sections
  const drawSectionHeader = (title: string) => {
    if (currentY > pageHeight - 40) {
      doc.addPage();
      currentY = 25;
    }

    currentY += 4;
    // Gold Tag
    doc.setFillColor(goldColor[0], goldColor[1], goldColor[2]);
    doc.rect(15, currentY - 4, 3, 6, "F");

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(navyColor[0], navyColor[1], navyColor[2]);
    doc.text(title.toUpperCase(), 22, currentY);

    currentY += 3;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.5);
    doc.line(15, currentY, pageWidth - 15, currentY);
    currentY += 8;
  };

  // ==========================================
  // PAGE 1: COVER PAGE
  // ==========================================
  // Draw Background Elements
  doc.setFillColor(navyColor[0], navyColor[1], navyColor[2]);
  doc.rect(0, 0, pageWidth, pageHeight * 0.45, "F");

  // Gold Divider Stripe
  doc.setFillColor(goldColor[0], goldColor[1], goldColor[2]);
  doc.rect(0, pageHeight * 0.45, pageWidth, 5, "F");

  // Title on Cover (White on Navy)
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  doc.text("ABUZI EMOTIONAL", 20, 50);
  doc.text("INSIGHT AI™", 20, 62);

  // Subtitle/Tagline (Gold on Navy)
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(goldColor[0], goldColor[1], goldColor[2]);
  doc.text("Facial Emotional Analysis  •  Assessment  •  Hypnotherapy Assistant", 20, 75);

  // Sponsor Branding
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text("Abuzi Training & Hipnoterapi", 20, 105);

  // Bottom half info block
  currentY = pageHeight * 0.55;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(navyColor[0], navyColor[1], navyColor[2]);
  doc.text("LAPORAN ANALISIS INTEGRATIF KLIEN", 20, currentY);
  currentY += 12;

  // Metadata Card
  doc.setFillColor(lightBgColor[0], lightBgColor[1], lightBgColor[2]);
  doc.rect(20, currentY, pageWidth - 40, 48, "F");
  doc.setDrawColor(navyColor[0], navyColor[1], navyColor[2]);
  doc.setLineWidth(0.5);
  doc.line(20, currentY, 20, currentY + 48); // Navy left border

  let cardY = currentY + 8;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(navyColor[0], navyColor[1], navyColor[2]);
  doc.text("INFORMASI UTAMA LAPORAN:", 25, cardY);
  cardY += 8;

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(charcoalColor[0], charcoalColor[1], charcoalColor[2]);
  doc.text(`Nama Klien      : ${report.clientName || "Klien Umum"}`, 25, cardY);
  cardY += 6;
  doc.text(`Waktu Analisis  : ${new Date(report.analyzedAt).toLocaleString("id-ID")}`, 25, cardY);
  cardY += 6;
  doc.text(`Tingkat Stres   : ${report.scanResult ? `Visual Tension: ${report.scanResult.tension_level}` : "Berdasarkan Verbal Kuesioner"}`, 25, cardY);
  cardY += 6;
  doc.text(`Status Analisis : Selesai Terintegrasi`, 25, cardY);

  currentY += 65;

  // Disclaimer Block
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.3);
  doc.rect(20, currentY, pageWidth - 40, 28);

  let discY = currentY + 6;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(150, 0, 0); // Warning dark red
  doc.text("DISCLAIMER & PRINSIP MUTLAK:", 25, discY);
  discY += 5;

  doc.setFont("Helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  const disclaimerText = "Hasil analisis bersifat observasional opsional, edukatif, dan reflektif. Bukan merupakan diagnosis medis maupun psikologis klinis formal. Aplikasi TIDAK mengklaim membaca pikiran, mendeteksi kebohongan absolut, atau menebak karakter bawaan permanen klien. Gunakan sebagai instrumen eksplorasi bersama praktisi berwenang.";
  
  const wrappedDisclaimer = doc.splitTextToSize(disclaimerText, pageWidth - 50);
  for (const line of wrappedDisclaimer) {
    doc.text(line, 25, discY);
    discY += 4;
  }

  // Cover Page header/footer is blank by design

  // ==========================================
  // PAGE 2: OBSERVIASI WAJAH & VERBAL ASSESSMENT
  // ==========================================
  doc.addPage();
  currentY = 25;

  // A. FACIAL EMOTIONAL SCAN RESULTS
  if (report.scanResult) {
    drawSectionHeader("1. Hasil Analisis Ekspresi Wajah");

    printWrappedText(
      "Berdasarkan teknologi observasi visual pola ekspresi secara umum, berikut rincian ketegangan otot wajah klien:",
      15, 10, charcoalColor, "normal", 5, 180
    );
    currentY += 4;

    // Table of facial areas
    const areas = report.scanResult.facial_areas;
    const areasList = [
      { key: "Dahi", val: areas.dahi },
      { key: "Alis / Glabella", val: areas.alis },
      { key: "Mata", val: areas.mata },
      { key: "Area Sekitar Mata", val: areas.area_sekitar_mata },
      { key: "Pipi", val: areas.pipi },
      { key: "Bibir & Mulut", val: areas.bibir },
      { key: "Rahang / Mandibula", val: areas.rahang },
    ];

    doc.setFillColor(lightBgColor[0], lightBgColor[1], lightBgColor[2]);
    doc.rect(15, currentY, pageWidth - 30, 48, "F");

    let tableY = currentY + 5;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(navyColor[0], navyColor[1], navyColor[2]);
    doc.text("Area Wajah", 20, tableY);
    doc.text("Hasil Observasi & Indikator Mikro-Ekspresi", 65, tableY);
    tableY += 4;
    doc.setDrawColor(200, 200, 200);
    doc.line(18, tableY, pageWidth - 18, tableY);
    tableY += 5;

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(charcoalColor[0], charcoalColor[1], charcoalColor[2]);

    for (const item of areasList) {
      doc.setFont("Helvetica", "bold");
      doc.text(item.key, 20, tableY);
      doc.setFont("Helvetica", "normal");
      doc.text(item.val, 65, tableY);
      tableY += 5;
    }

    currentY += 55;

    // Tension and Emotion table
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(navyColor[0], navyColor[1], navyColor[2]);
    doc.text(`Tingkat Ketegangan Otot Wajah: ${report.scanResult.tension_level.toUpperCase()}`, 15, currentY);
    currentY += 8;

    // Listed emotions
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Indikator Emosi Yang Mungkin Tampak Berdasarkan Visual:", 15, currentY);
    currentY += 6;

    const emotions = report.scanResult.emotion_scores || [];
    let emsText = emotions.map(e => `${e.emotion}: ${e.percentage}%`).join("  |  ");
    printWrappedText(emsText, 15, 9, goldColor, "bold", 5, 180);
    currentY += 8;

    printWrappedText("Deskripsi Analisis Wajah:", 15, 9.5, navyColor, "bold", 5, 180);
    currentY += 1;
    printWrappedText(report.scanResult.professional_summary, 15, 9, charcoalColor, "normal", 5, 180);
    currentY += 4;
  }

  // B. VERBAL EMOTIONAL ASSESSMENT
  if (report.assessment) {
    drawSectionHeader("2. Data Pengkajian Emosional Verbal");

    const ass = report.assessment;
    const questions = [
      { q: "Keluhan utama saat ini", a: ass.keluhanUtama },
      { q: "Apa yang paling mengganggu?", a: ass.palingMengganggu },
      { q: "Apa yang ingin berubah?", a: ass.inginBerubah },
      { q: "Emosi dominan yang dirasakan", a: ass.emosiDominan.join(", ") },
      { q: "Intensitas Emosi (Skala 1 - 10)", a: `${ass.intensitas} / 10` },
      { q: "Durasi Keluhan", a: ass.durasi },
    ];

    for (const qa of questions) {
      if (currentY > pageHeight - 30) {
        doc.addPage();
        currentY = 25;
      }
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(navyColor[0], navyColor[1], navyColor[2]);
      doc.text(`- ${qa.q}:`, 15, currentY);
      currentY += 4.5;

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(charcoalColor[0], charcoalColor[1], charcoalColor[2]);
      
      const wrappedA = doc.splitTextToSize(qa.a, pageWidth - 35);
      for (const line of wrappedA) {
        doc.text(line, 20, currentY);
        currentY += 4.5;
      }
      currentY += 2;
    }
  }

  // ==========================================
  // PAGE 3: EMOTIONAL INSIGHTS & HYPNOTHERAPY WORK
  // ==========================================
  if (report.insight || report.hypnotherapy) {
    doc.addPage();
    currentY = 25;

    if (report.insight) {
      drawSectionHeader("3. Pendalaman & Emotional Insight AI™");

      printWrappedText("A. Ringkasan Kondisi Saat Ini (Integratif)", 15, 10, navyColor, "bold", 5, 180);
      currentY += 1;
      printWrappedText(report.insight.ringkasanKondisi, 15, 9, charcoalColor, "normal", 5, 180);
      currentY += 6;

      printWrappedText("B. Kemungkinan Konflik Internal Bawah Sadar", 15, 10, navyColor, "bold", 5, 180);
      currentY += 1;
      for (const item of report.insight.konflikInternal) {
        printWrappedText(`•  ${item}`, 18, 9, charcoalColor, "normal", 5, 175);
      }
      currentY += 5;

      printWrappedText("C. Kemungkinan Kebutuhan Emosional Dasar Terpendam", 15, 10, navyColor, "bold", 5, 180);
      currentY += 1;
      for (const item of report.insight.kebutuhanEmosional) {
        printWrappedText(`•  ${item}`, 18, 9, charcoalColor, "normal", 5, 175);
      }
      currentY += 5;

      printWrappedText("D. Kemungkinan Mental Block (Mental Barrier)", 15, 10, navyColor, "bold", 5, 180);
      currentY += 1;
      for (const item of report.insight.mentalBlock) {
        printWrappedText(`•  ${item}`, 18, 9, charcoalColor, "normal", 5, 175);
      }
      currentY += 6;
    }

    if (report.hypnotherapy) {
      drawSectionHeader("4. Rekomendasi Asisten Hipnoterapi");

      printWrappedText(`Tujuan Terapeutik:`, 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 1;
      printWrappedText(report.hypnotherapy.tujuanTerapi, 15, 9, charcoalColor, "normal", 5, 180);
      currentY += 5;

      printWrappedText(`Rekomendasi Teknik Intervensi Utama:`, 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 2;
      for (const tech of report.hypnotherapy.teknik) {
        if (currentY > pageHeight - 25) {
          doc.addPage();
          currentY = 25;
        }
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(goldColor[0], goldColor[1], goldColor[2]);
        doc.text(`▸  Teknik: ${tech.nama}`, 18, currentY);
        currentY += 4.5;

        printWrappedText(`Justifikasi: ${tech.alasan}`, 22, 8.5, charcoalColor, "normal", 4.5, 170);
        currentY += 2;
      }
    }
  }

  // ==========================================
  // PAGE 4: INTERVENSION SCRIPT DRAFT & COACHING QUESTIONS
  // ==========================================
  if (report.hypnotherapy?.pertanyaanEksplorasi || report.script) {
    doc.addPage();
    currentY = 25;

    if (report.hypnotherapy?.pertanyaanEksplorasi) {
      drawSectionHeader("5. Panduan 10 Pertanyaan Eksplorasi (Coaching)");
      
      printWrappedText(
        "Gunakan pertanyaan ini saat wawancara mendalam (intake interview) untuk memicu refleksi diri di kondisi sadar:",
        15, 9.5, charcoalColor, "normal", 5, 180
      );
      currentY += 2;

      let idx = 1;
      for (const q of report.hypnotherapy.pertanyaanEksplorasi) {
        printWrappedText(`${idx}. ${q}`, 18, 9, charcoalColor, "normal", 5, 175);
        idx++;
      }
      currentY += 6;
    }

    if (report.script) {
      drawSectionHeader("6. Draft Naskah/Skenario Intervensi Awal");

      printWrappedText(`Tujuan Sesi: ${report.script.tujuanSesi}`, 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 4;

      printWrappedText("A. Hipnotalk Awal & Rapport Building:", 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 1;
      printWrappedText(report.script.hipnotalkAwal, 15, 9, charcoalColor, "italic", 5, 180);
      currentY += 5;

      printWrappedText("B. Eksplorasi Tubuh (Letak Emosi & Bentuk):", 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 2;
      for (const q of report.script.pertanyaanEksplorasiScript || []) {
        printWrappedText(`-  ${q}`, 18, 9, charcoalColor, "normal", 5, 175);
      }
      currentY += 5;

      printWrappedText("C. Sugesti Terapeutik Inti:", 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 1;
      printWrappedText(report.script.sugestiTerapeutikAwal, 15, 8.5, charcoalColor, "normal", 4.5, 180);
      currentY += 5;

      printWrappedText("D. Sesi Future Pacing:", 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 1;
      printWrappedText(report.script.futurePacingSederhana, 15, 8.5, charcoalColor, "normal", 4.5, 180);
      currentY += 5;

      printWrappedText("E. Tugas Rumah Memberdayakan Klien (Self-Coaching):", 15, 9.5, navyColor, "bold", 5, 180);
      currentY += 1;
      printWrappedText(report.script.tugasRumahKlien, 15, 8.5, charcoalColor, "normal", 4.5, 180);
    }
  }

  // Draw headers/footers on all pages except the cover page
  const totalPages = doc.getNumberOfPages();
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);
    drawPageHeaderFooter(i, totalPages);
  }

  // Save the report with proper formatting
  const sanitizedClientName = (report.clientName || "Klien").toLowerCase().replace(/\s+/g, "_");
  const filename = `abuzi_report_${sanitizedClientName}_${Date.now()}.pdf`;
  doc.save(filename);
}
