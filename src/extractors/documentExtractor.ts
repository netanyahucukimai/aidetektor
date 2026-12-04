import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { DocumentSourceType, ExtractedDocument } from '../types/analysis';

// Konfigurasi worker PDF.js lokal agar 100% berjalan di browser tanpa CDN eksternal
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const SUPPORTED_EXTENSIONS: Record<string, DocumentSourceType> = {
  docx: 'docx',
  pdf: 'pdf',
  txt: 'txt',
};

export interface ExtractionErrorInfo {
  code: 'unsupported_format' | 'file_too_large' | 'empty_file' | 'parse_failed';
  message: string;
}

export class DocumentExtractionError extends Error {
  readonly code: ExtractionErrorInfo['code'];

  constructor(code: ExtractionErrorInfo['code'], message: string) {
    super(message);
    this.name = 'DocumentExtractionError';
    this.code = code;
  }
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function detectSourceType(file: File): DocumentSourceType | null {
  const ext = getFileExtension(file.name);
  if (ext in SUPPORTED_EXTENSIONS) {
    return SUPPORTED_EXTENSIONS[ext];
  }
  if (file.type === 'application/pdf') return 'pdf';
  if (
    file.type ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (file.type === 'text/plain') return 'txt';
  return null;
}

/**
 * Mengekstrak teks dari file PDF secara lokal halaman demi halaman menggunakan PDF.js.
 * Juga mendeteksi PDF hasil pindaian (scan/gambar) tanpa teks yang dapat diekstrak.
 */
async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<{
  text: string;
  pageCount: number;
  requiresOCR: boolean;
}> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    useWorkerFetch: false,
    isEvalSupported: false,
  });

  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Kumpulkan baris berdasarkan koordinat Y, lalu hitung jarak baris median agar batas paragraf akurat
    const rawLines: { y: number; text: string }[] = [];
    let currentLine = '';
    let currentY: number | null = null;

    for (const rawItem of content.items) {
      if (!('str' in rawItem)) continue;
      const str = rawItem.str;
      const y = Array.isArray(rawItem.transform) ? rawItem.transform[5] : null;
      const height =
        typeof rawItem.height === 'number' && rawItem.height > 0 ? rawItem.height : 11;

      if (currentY !== null && y !== null && Math.abs(y - currentY) > Math.max(3, height * 0.6)) {
        if (currentLine.trim()) {
          rawLines.push({ y: currentY, text: currentLine.trim() });
        }
        currentLine = str;
        currentY = y;
      } else {
        if (
          currentLine.length > 0 &&
          !currentLine.endsWith(' ') &&
          str.length > 0 &&
          !str.startsWith(' ')
        ) {
          currentLine += ' ';
        }
        currentLine += str;
        if (currentY === null && y !== null) currentY = y;
      }

      if (rawItem.hasEOL) {
        if (currentLine.trim()) {
          rawLines.push({ y: currentY ?? 0, text: currentLine.trim() });
        }
        currentLine = '';
        currentY = null;
      }
    }
    if (currentLine.trim()) {
      rawLines.push({ y: currentY ?? 0, text: currentLine.trim() });
    }

    // Hitung jarak vertikal median antarbaris untuk membedakan baris terbungkus vs paragraf baru
    const gaps: number[] = [];
    for (let i = 1; i < rawLines.length; i++) {
      const gap = Math.abs(rawLines[i - 1].y - rawLines[i].y);
      if (gap > 2 && gap < 60) gaps.push(gap);
    }
    gaps.sort((a, b) => a - b);
    const medianGap = gaps.length > 0 ? gaps[Math.floor(gaps.length / 2)] : 14;
    const paragraphGapThreshold = medianGap * 1.45;

    const assembled: string[] = [];
    let paragraphBuf = '';
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      if (i > 0) {
        const gap = Math.abs(rawLines[i - 1].y - line.y);
        if (gap > paragraphGapThreshold) {
          if (paragraphBuf.trim()) assembled.push(paragraphBuf.trim());
          paragraphBuf = line.text;
          continue;
        }
      }
      paragraphBuf = paragraphBuf ? `${paragraphBuf} ${line.text}` : line.text;
    }
    if (paragraphBuf.trim()) assembled.push(paragraphBuf.trim());

    const joinedPage = assembled.join('\n\n').trim();
    if (joinedPage) {
      pageTexts.push(joinedPage);
    }
  }

  const fullText = pageTexts.join('\n\n').trim();
  const alphaChars = fullText.replace(/[^\p{L}\p{N}]/gu, '').length;
  // Jika PDF memiliki halaman tetapi tidak ada teks bermakna (rata-rata < 15 karakter/halaman atau kosong),
  // kemungkinan besar dokumen merupakan PDF hasil scan / gambar dan memerlukan OCR.
  const requiresOCR = pageCount > 0 && (alphaChars === 0 || (alphaChars < 25 && alphaChars / pageCount < 15));

  return {
    text: fullText,
    pageCount,
    requiresOCR,
  };
}

/**
 * Mengekstrak teks dari file Microsoft Word (.docx) secara lokal menggunakan Mammoth.js.
 */
async function extractTextFromDocx(arrayBuffer: ArrayBuffer): Promise<string> {
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Mengekstrak teks dari file unggahan (.docx, .pdf, .txt) sepenuhnya di sisi browser.
 */
export async function extractDocumentFromFile(
  file: File,
  maxFileSizeMB = 15
): Promise<ExtractedDocument> {
  const sourceType = detectSourceType(file);
  if (!sourceType) {
    const ext = getFileExtension(file.name);
    throw new DocumentExtractionError(
      'unsupported_format',
      `Format file "${ext ? `.${ext}` : file.name}" tidak didukung. Silakan unggah dokumen berformat DOCX, PDF, atau TXT.`
    );
  }

  if (file.size === 0) {
    throw new DocumentExtractionError(
      'empty_file',
      'File yang diunggah berukuran 0 byte (kosong). Pastikan dokumen memiliki isi teks.'
    );
  }

  const maxBytes = maxFileSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    throw new DocumentExtractionError(
      'file_too_large',
      `Ukuran file (${sizeMB} MB) melebihi batas aman pemrosesan lokal (${maxFileSizeMB} MB). Anda dapat memperbesar batas di menu Pengaturan atau membagi dokumen menjadi beberapa bagian.`
    );
  }

  const warning =
    file.size > 5 * 1024 * 1024
      ? 'Dokumen berukuran cukup besar (> 5 MB). Proses ekstraksi dan analisis dilakukan lokal melalui Web Worker agar browser tetap responsif.'
      : undefined;

  try {
    if (sourceType === 'txt') {
      const text = (await file.text()).replace(/\r\n/g, '\n').trim();
      return {
        text,
        documentName: file.name,
        sourceType,
        fileSizeBytes: file.size,
        warning,
      };
    }

    const arrayBuffer = await file.arrayBuffer();

    if (sourceType === 'docx') {
      const text = await extractTextFromDocx(arrayBuffer);
      return {
        text,
        documentName: file.name,
        sourceType,
        fileSizeBytes: file.size,
        warning,
      };
    }

    // PDF
    const pdfResult = await extractTextFromPdf(arrayBuffer);
    return {
      text: pdfResult.text,
      documentName: file.name,
      sourceType,
      fileSizeBytes: file.size,
      pageCount: pdfResult.pageCount,
      requiresOCR: pdfResult.requiresOCR,
      warning,
    };
  } catch (err) {
    if (err instanceof DocumentExtractionError) throw err;
    const detail = err instanceof Error ? err.message : 'Kesalahan tidak diketahui';
    throw new DocumentExtractionError(
      'parse_failed',
      `Gagal mengekstrak teks dari file "${file.name}". Pastikan file tidak rusak atau terenkripsi kata sandi. (${detail})`
    );
  }
}
