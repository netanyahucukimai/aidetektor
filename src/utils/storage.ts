import type { AnalysisResult, AppSettings, HistoryRecord } from '../types/analysis';

const SETTINGS_KEY = 'aad_settings_v1';
const HISTORY_KEY = 'aad_history_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  saveHistoryConsent: false,
  maxFileSizeMB: 15,
  longSentenceThreshold: 35,
  shortSentenceThreshold: 5,
};

export function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'light',
      saveHistoryConsent: Boolean(parsed.saveHistoryConsent),
      maxFileSizeMB:
        typeof parsed.maxFileSizeMB === 'number' &&
        parsed.maxFileSizeMB >= 2 &&
        parsed.maxFileSizeMB <= 50
          ? parsed.maxFileSizeMB
          : DEFAULT_SETTINGS.maxFileSizeMB,
      longSentenceThreshold:
        typeof parsed.longSentenceThreshold === 'number' &&
        parsed.longSentenceThreshold >= 20 &&
        parsed.longSentenceThreshold <= 60
          ? parsed.longSentenceThreshold
          : DEFAULT_SETTINGS.longSentenceThreshold,
      shortSentenceThreshold:
        typeof parsed.shortSentenceThreshold === 'number' &&
        parsed.shortSentenceThreshold >= 3 &&
        parsed.shortSentenceThreshold <= 10
          ? parsed.shortSentenceThreshold
          : DEFAULT_SETTINGS.shortSentenceThreshold,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Abaikan jika quota penuh atau mode privat memblokir storage
  }
}

export function loadHistory(): HistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryRecord[]) : [];
  } catch {
    return [];
  }
}

/**
 * Mengonversi AnalysisResult menjadi ringkasan riwayat TANPA menyimpan isi teks dokumen penuh
 * demi menjaga privasi dokumen akademik pengguna.
 */
export function toHistoryRecord(result: AnalysisResult): HistoryRecord {
  return {
    id: result.id,
    documentName: result.metadata.documentName,
    sourceType: result.metadata.sourceType,
    analyzedAt: result.metadata.analyzedAt,
    languageLabel: result.metadata.languageLabel,
    wordCount: result.metadata.wordCount,
    sentenceCount: result.metadata.sentenceCount,
    paragraphCount: result.metadata.paragraphCount,
    status: result.status,
    writingPatternIndex: result.scores.writingPatternIndex,
    indexCategory: result.scores.indexCategory,
    indexLabel: result.scores.indexLabel,
    uniformityScore: result.scores.uniformityScore,
    phraseRepetitionScore: result.scores.phraseRepetitionScore,
    sentenceVariationScore: result.scores.sentenceVariationScore,
    lexicalDiversityScore: result.scores.lexicalDiversityScore,
    readabilityScore: result.scores.readabilityScore,
    highlightCounts: { ...result.highlightCounts },
    writingIssuesCount: result.writingAnalysis.totalIssues,
    referenceEntriesCount: result.referenceAnalysis.totalEntries,
    conclusion: result.conclusion,
  };
}

export function saveHistoryRecord(record: HistoryRecord): HistoryRecord[] {
  const existing = loadHistory().filter((item) => item.id !== record.id);
  const updated = [record, ...existing].slice(0, 50);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Abaikan jika quota LocalStorage penuh
    }
  }
  return updated;
}

export function deleteHistoryRecord(id: string): HistoryRecord[] {
  const updated = loadHistory().filter((item) => item.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // noop
    }
  }
  return updated;
}

export function clearAllHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // noop
  }
}

export function clearAllLocalData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
    window.localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // noop
  }
}
