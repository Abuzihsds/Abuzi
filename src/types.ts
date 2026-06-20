/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface FacialAreas {
  dahi: string;
  alis: string;
  mata: string;
  area_sekitar_mata: string;
  pipi: string;
  bibir: string;
  rahang: string;
}

export interface EmotionScore {
  emotion: string;
  percentage: number;
}

export interface FacialScanResult {
  facial_areas: FacialAreas;
  emotion_scores: EmotionScore[];
  tension_level: 'Rendah' | 'Sedang' | 'Tinggi';
  professional_summary: string;
}

export interface AssessmentData {
  keluhanUtama: string;
  palingMengganggu: string;
  inginBerubah: string;
  emosiDominan: string[];
  intensitas: number;
  durasi: '<1 bulan' | '1–6 bulan' | '>6 bulan' | 'Bertahun-tahun';
}

export interface EmotionalInsight {
  ringkasanKondisi: string;
  konflikInternal: string[];
  kebutuhanEmosional: string[];
  mentalBlock: string[];
}

export interface TechniqueRecommendation {
  nama: string;
  alasan: string;
}

export interface HypnotherapyRecommendation {
  teknik: TechniqueRecommendation[];
  pertanyaanEksplorasi: string[];
  tujuanTerapi: string;
  fokusIntervensi: string;
}

export interface ScriptRecommendation {
  tujuanSesi: string;
  hipnotalkAwal: string;
  pertanyaanEksplorasiScript: string[];
  sugestiTerapeutikAwal: string;
  futurePacingSederhana: string;
  tugasRumahKlien: string;
}

export interface FullAnalysisReport {
  scanResult?: FacialScanResult;
  assessment?: AssessmentData;
  insight?: EmotionalInsight;
  hypnotherapy?: HypnotherapyRecommendation;
  script?: ScriptRecommendation;
  analyzedAt: string;
  clientName: string;
}
