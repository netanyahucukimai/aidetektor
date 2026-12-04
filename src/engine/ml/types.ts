import type { DetectedLanguage } from '../../types/analysis';

/**
 * Kontrak modular untuk integrasi model klasifikasi teks lokal di masa depan
 * (ONNX Runtime Web atau Transformers.js).
 *
 * Kebijakan Aktivasi (Section 16):
 * Model klasifikasi TIDAK boleh diaktifkan sebelum:
 * 1. Tersedia bobot model open-source dengan lisensi yang kompatibel (MIT/Apache-2.0).
 * 2. Telah melalui evaluasi & kalibrasi ilmiah yang memadai khusus untuk korpus akademik
 *    Bahasa Indonesia dan Bahasa Inggris (false positive rate rendah pada teks non-native).
 * 3. Ukuran model dan pemakaian memori aman dijalankan 100% lokal di browser (WebGPU/WASM).
 */

export type LocalMLRuntime = 'onnxruntime-web' | 'transformers.js';

export interface LocalModelManifest {
  id: string;
  name: string;
  runtime: LocalMLRuntime;
  license: string;
  supportedLanguages: DetectedLanguage[];
  sizeMB: number;
  validatedForIndonesian: boolean;
  validationReportUrl?: string;
  enabled: boolean;
}

export interface LocalMLPrediction {
  modelId: string;
  label: string;
  calibratedScore: number;
  confidenceInterval: [number, number];
  latencyMs: number;
}

export interface LocalMLClassifierAdapter {
  readonly manifest: LocalModelManifest;
  isReady(): boolean;
  load(): Promise<void>;
  classify(text: string, language: DetectedLanguage): Promise<LocalMLPrediction>;
  dispose(): Promise<void>;
}
