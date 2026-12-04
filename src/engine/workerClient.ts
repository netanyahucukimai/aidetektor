import type { AnalysisResult } from '../types/analysis';
import { analyzeDocument, type AnalyzeRequest } from './analyzer';
import type { WorkerRequestMessage, WorkerResponseMessage } from './analysis.worker';

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pending = new Map<
  number,
  { resolve: (res: AnalysisResult) => void; reject: (err: Error) => void }
>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./analysis.worker.ts', import.meta.url), {
        type: 'module',
      });
      workerInstance.onmessage = (event: MessageEvent<WorkerResponseMessage>) => {
        const { requestId, ok, result, error } = event.data;
        const entry = pending.get(requestId);
        if (!entry) return;
        pending.delete(requestId);
        if (ok && result) {
          entry.resolve(result);
        } else {
          entry.reject(new Error(error ?? 'Analisis gagal dijalankan di Web Worker.'));
        }
      };
      workerInstance.onerror = (err) => {
        // Fallback aman jika worker mengalami error tak terduga
        for (const [, entry] of pending.entries()) {
          entry.reject(new Error(err.message || 'Web Worker error'));
        }
        pending.clear();
        workerInstance?.terminate();
        workerInstance = null;
      };
    } catch {
      return null;
    }
  }
  return workerInstance;
}

/**
 * Menjalankan mesin analisis di dalam Web Worker agar UI tetap responsif saat memproses dokumen panjang.
 * Otomatis fallback ke eksekusi langsung bila lingkungan tidak mendukung Web Worker (mis. Vitest/Node).
 */
export async function runAnalysisInWorker(request: AnalyzeRequest): Promise<AnalysisResult> {
  const worker = getWorker();
  if (!worker) {
    return analyzeDocument(request);
  }

  return new Promise<AnalysisResult>((resolve, reject) => {
    const requestId = nextRequestId++;
    pending.set(requestId, { resolve, reject });
    const msg: WorkerRequestMessage = { requestId, payload: request };
    try {
      worker.postMessage(msg);
    } catch {
      pending.delete(requestId);
      try {
        resolve(analyzeDocument(request));
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Gagal menjalankan analisis lokal.'));
      }
    }
  });
}

export function terminateAnalysisWorker(): void {
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
  pending.clear();
}
