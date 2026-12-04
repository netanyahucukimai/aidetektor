import type { LocalMLHookStatus } from '../../types/analysis';
import type { LocalMLClassifierAdapter, LocalModelManifest } from './types';

/**
 * Registry modular untuk adapter klasifikasi lokal masa depan.
 * Saat ini sengaja dikosongkan / nonaktif hingga tersedia model berlisensi terbuka
 * yang telah dievaluasi secara ilmiah untuk dokumen akademik Bahasa Indonesia.
 */
class LocalMLRegistry {
  private adapters = new Map<string, LocalMLClassifierAdapter>();
  private activeModelId: string | null = null;

  register(adapter: LocalMLClassifierAdapter): void {
    if (!adapter.manifest.validatedForIndonesian) {
      // Penjaga kebijakan: model yang belum tervalidasi untuk Bahasa Indonesia tidak boleh diaktifkan.
      adapter.manifest.enabled = false;
    }
    this.adapters.set(adapter.manifest.id, adapter);
  }

  listManifests(): LocalModelManifest[] {
    return Array.from(this.adapters.values()).map((a) => ({ ...a.manifest }));
  }

  getActiveAdapter(): LocalMLClassifierAdapter | null {
    if (!this.activeModelId) return null;
    const adapter = this.adapters.get(this.activeModelId);
    if (!adapter || !adapter.manifest.enabled || !adapter.manifest.validatedForIndonesian) {
      return null;
    }
    return adapter;
  }

  getStatus(): LocalMLHookStatus {
    const active = this.getActiveAdapter();
    return {
      enabled: Boolean(active),
      runtimeTargets: ['onnxruntime-web', 'transformers.js'],
      activeModelId: active ? active.manifest.id : null,
      reasonDisabled: active
        ? 'Aktif'
        : 'Modul ML lokal (ONNX Runtime Web / Transformers.js) siap secara arsitektural namun sengaja dinonaktifkan sampai tersedia model open-source berlisensi sesuai yang telah dievaluasi secara ilmiah untuk Bahasa Indonesia.',
    };
  }
}

export const localMLRegistry = new LocalMLRegistry();

/**
 * Contoh blueprint kerangka adapter (tidak diaktifkan):
 * Pengembang dapat menambahkan implementasi `OnnxWebClassifierAdapter` atau
 * `TransformersJsClassifierAdapter` lalu mendaftarkannya lewat `localMLRegistry.register(...)`
 * setelah persyaratan lisensi dan validasi ilmiah terpenuhi.
 */
export const FUTURE_ML_REQUIREMENTS = [
  'Lisensi open-source kompatibel browser dan komersial/akademik (MIT / Apache-2.0).',
  'Evaluasi empiris pada korpus skripsi, artikel jurnal, dan esai Bahasa Indonesia serta Bahasa Inggris.',
  'Tingkat false-positive terkendali pada penulis akademik non-penutur asli.',
  'Eksekusi 100% lokal (WASM / WebGPU) tanpa transmisi teks ke server eksternal.',
  'Kalibrasi probabilitas yang terdokumentasi secara terbuka.',
];
