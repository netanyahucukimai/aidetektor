import type { DetectedLanguage } from '../types/analysis';
import {
  COMMON_ABBREVIATIONS,
  ENGLISH_STOPWORDS,
  INDONESIAN_STOPWORDS,
} from './lexicons';

export interface ParsedSentence {
  id: number;
  paragraphIndex: number;
  text: string;
  words: string[];
  normalizedWords: string[];
}

export interface ParsedDocument {
  normalizedText: string;
  paragraphs: string[];
  sentences: ParsedSentence[];
  allWords: string[];
  allNormalizedWords: string[];
  characterCount: number;
  characterCountNoSpaces: number;
}

/**
 * Normalisasi newline dan whitespace berlebihan tanpa merusak struktur paragraf.
 */
export function normalizeRawText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
}

/**
 * Memecah teks menjadi paragraf bermakna.
 */
export function splitParagraphs(text: string): string[] {
  const normalized = normalizeRawText(text);
  if (!normalized) return [];

  // Jika ada jeda baris kosong, pecah berdasarkan baris kosong; jika tidak, pecah per newline non-kosong.
  const hasDoubleNewline = /\n\s*\n/.test(normalized);
  const rawBlocks = hasDoubleNewline
    ? normalized.split(/\n\s*\n+/)
    : normalized.split(/\n+/);

  return rawBlocks
    .map((block) => block.replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').trim())
    .filter((block) => block.length > 0);
}

/**
 * Ekstrak token kata Unicode (mendukung huruf latin, tanda hubung tengah kata, dan angka).
 */
export function tokenizeWords(text: string): string[] {
  const matches = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
  return matches ? matches : [];
}

/**
 * Ekstrak hanya token kata alfabet (untuk metrik leksikal, entropi, keterbacaan).
 */
export function tokenizeAlphaWords(text: string): string[] {
  const matches = text.match(/[\p{L}]+(?:['’-][\p{L}]+)*/gu);
  return matches ? matches.map((w) => w.toLowerCase()) : [];
}

function endsWithAbbreviation(segment: string): boolean {
  const trimmed = segment.trim();
  const match = trimmed.match(/([A-Za-zÀ-ÿ.]+)\.$/);
  if (!match) return false;
  const candidate = match[1].toLowerCase().replace(/^\.+|\.+$/g, '');
  if (candidate.length === 1) {
    // Inisial nama seperti "A." atau "J."
    return true;
  }
  if (COMMON_ABBREVIATIONS.has(candidate)) {
    return true;
  }
  // Pola gelar akademik seperti S.Pd., M.Pd., Ph.D.
  if (/^(?:[a-z]{1,3}\.)+[a-z]{1,3}$/i.test(candidate)) {
    return true;
  }
  return false;
}

/**
 * Pemecah kalimat sadar konteks akademik (menjaga singkatan, gelar, angka desimal, URL, DOI).
 */
export function splitSentencesInParagraph(paragraph: string): string[] {
  const trimmed = paragraph.trim();
  if (!trimmed) return [];

  // Proteksi sementara terhadap URL, DOI, dan angka desimal agar titik di dalamnya tidak memotong kalimat.
  const placeholders: string[] = [];
  const protect = (match: string) => {
    const idx = placeholders.push(match) - 1;
    return `__PH${idx}__`;
  };

  let safe = trimmed
    .replace(/https?:\/\/[^\s)]+/gi, protect)
    .replace(/\b10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/gi, protect)
    .replace(/\b\d+\.\d+(?:\.\d+)*\b/g, protect)
    .replace(/\b(?:[A-Z]\.){2,}/g, protect);

  const rawSentences: string[] = [];
  let buffer = '';

  for (let i = 0; i < safe.length; i++) {
    const ch = safe[i];
    buffer += ch;

    if (ch === '.' || ch === '!' || ch === '?') {
      // Kumpulkan tanda kutip / kurung penutup yang langsung mengikuti tanda baca akhir
      while (i + 1 < safe.length && /["”’)\]]/.test(safe[i + 1])) {
        i++;
        buffer += safe[i];
      }

      const nextChar = i + 1 < safe.length ? safe[i + 1] : '';
      const isEnd = i + 1 >= safe.length;

      if (isEnd || /\s/.test(nextChar)) {
        if (ch === '.' && !isEnd && endsWithAbbreviation(buffer)) {
          continue;
        }
        const cleaned = buffer.trim();
        if (cleaned.length > 0) {
          rawSentences.push(cleaned);
        }
        buffer = '';
      }
    }
  }

  if (buffer.trim().length > 0) {
    rawSentences.push(buffer.trim());
  }

  // Kembalikan placeholder
  return rawSentences
    .map((s) =>
      s.replace(/__PH(\d+)__/g, (_, idxStr) => placeholders[Number(idxStr)] ?? '')
    )
    .filter((s) => tokenizeWords(s).length > 0);
}

/**
 * Parsing penuh dokumen menjadi struktur paragraf, kalimat, dan kata.
 */
export function parseDocument(rawText: string): ParsedDocument {
  const normalizedText = normalizeRawText(rawText);
  const paragraphs = splitParagraphs(normalizedText);
  const sentences: ParsedSentence[] = [];
  const allWords: string[] = [];
  const allNormalizedWords: string[] = [];

  let sentenceId = 0;
  paragraphs.forEach((paragraph, pIndex) => {
    const pSentences = splitSentencesInParagraph(paragraph);
    for (const sText of pSentences) {
      const words = tokenizeWords(sText);
      const normalizedWords = tokenizeAlphaWords(sText);
      if (words.length === 0) continue;
      sentences.push({
        id: sentenceId++,
        paragraphIndex: pIndex,
        text: sText,
        words,
        normalizedWords,
      });
      allWords.push(...words);
      allNormalizedWords.push(...normalizedWords);
    }
  });

  return {
    normalizedText,
    paragraphs,
    sentences,
    allWords,
    allNormalizedWords,
    characterCount: normalizedText.length,
    characterCountNoSpaces: normalizedText.replace(/\s+/g, '').length,
  };
}

/**
 * Deteksi bahasa dokumen lokal (Bahasa Indonesia / Bahasa Inggris / Campuran)
 * berdasarkan kepadatan stopword dan penanda morfologis.
 */
export function detectLanguage(normalizedWords: string[]): {
  language: DetectedLanguage;
  label: string;
  confidence: number;
  idScore: number;
  enScore: number;
} {
  if (normalizedWords.length === 0) {
    return {
      language: 'unknown',
      label: 'Tidak Terdeteksi',
      confidence: 0,
      idScore: 0,
      enScore: 0,
    };
  }

  let idHits = 0;
  let enHits = 0;

  for (const w of normalizedWords) {
    if (INDONESIAN_STOPWORDS.has(w)) {
      idHits += 2;
    } else if (
      w.length >= 5 &&
      (w.endsWith('nya') ||
        w.endsWith('kan') ||
        w.startsWith('meng') ||
        w.startsWith('peng') ||
        w.startsWith('ber') ||
        w.startsWith('ter'))
    ) {
      idHits += 0.6;
    }

    if (ENGLISH_STOPWORDS.has(w)) {
      enHits += 2;
    } else if (
      w.length >= 5 &&
      (w.endsWith('tion') ||
        w.endsWith('ment') ||
        w.endsWith('ness') ||
        w.endsWith('ing') ||
        w.endsWith('able') ||
        w.endsWith('ities'))
    ) {
      enHits += 0.6;
    }
  }

  const totalSignal = idHits + enHits;
  if (totalSignal < 1) {
    return {
      language: 'unknown',
      label: 'Tidak Teridentifikasi',
      confidence: 0,
      idScore: 0,
      enScore: 0,
    };
  }

  const idRatio = idHits / totalSignal;
  const enRatio = enHits / totalSignal;

  if (idRatio >= 0.72) {
    return {
      language: 'id',
      label: 'Bahasa Indonesia',
      confidence: Math.round(idRatio * 100),
      idScore: idRatio,
      enScore: enRatio,
    };
  }

  if (enRatio >= 0.72) {
    return {
      language: 'en',
      label: 'Bahasa Inggris',
      confidence: Math.round(enRatio * 100),
      idScore: idRatio,
      enScore: enRatio,
    };
  }

  return {
    language: 'mixed',
    label: 'Campuran (Indonesia & Inggris)',
    confidence: Math.round(Math.max(idRatio, enRatio) * 100),
    idScore: idRatio,
    enScore: enRatio,
  };
}

/**
 * Menghitung suku kata untuk Bahasa Indonesia.
 */
export function countSyllablesIndonesian(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 1;
  // Ganti diftong baku Indonesia menjadi satu unit vokal tunggal
  const normalized = clean.replace(/ai|au|oi|ei/g, 'a');
  const vowelMatches = normalized.match(/[aeiou]+/g);
  return Math.max(1, vowelMatches ? vowelMatches.length : 1);
}

/**
 * Menghitung suku kata untuk Bahasa Inggris (heuristik standar Flesch).
 */
export function countSyllablesEnglish(word: string): number {
  let clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 1;
  if (clean.length <= 3) return 1;

  clean = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  clean = clean.replace(/^y/, '');
  const matches = clean.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}
