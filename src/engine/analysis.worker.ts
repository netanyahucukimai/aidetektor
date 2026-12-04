/// <reference lib="webworker" />
import { analyzeDocument, type AnalyzeRequest } from './analyzer';

export interface WorkerRequestMessage {
  requestId: number;
  payload: AnalyzeRequest;
}

export interface WorkerResponseMessage {
  requestId: number;
  ok: boolean;
  result?: ReturnType<typeof analyzeDocument>;
  error?: string;
}

self.onmessage = (event: MessageEvent<WorkerRequestMessage>) => {
  const { requestId, payload } = event.data;
  try {
    const result = analyzeDocument(payload);
    const response: WorkerResponseMessage = {
      requestId,
      ok: true,
      result,
    };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerResponseMessage = {
      requestId,
      ok: false,
      error: err instanceof Error ? err.message : 'Terjadi kesalahan saat menganalisis teks.',
    };
    self.postMessage(response);
  }
};
