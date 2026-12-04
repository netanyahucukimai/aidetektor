export type DocumentSourceType = 'paste' | 'docx' | 'pdf' | 'txt';
export type DetectedLanguage = 'id' | 'en' | 'mixed' | 'unknown';
export type HighlightLevel = 'red' | 'yellow' | 'green';
export type IndexCategory = 'variasi_baik' | 'tinjau_moderat' | 'perhatian_lebih';
export type NavMenuKey =
  | 'dashboard'
  | 'detector'
  | 'writing'
  | 'references'
  | 'history'
  | 'settings'
  | 'guide';

export interface DocumentMetadata {
  documentName: string;
  sourceType: DocumentSourceType;
  fileSizeBytes: number;
  pageCount?: number;
  analyzedAt: string;
  durationMs: number;
  language: DetectedLanguage;
  languageLabel: string;
  languageConfidence: number;
  wordCount: number;
  characterCount: number;
  characterCountNoSpaces: number;
  sentenceCount: number;
  paragraphCount: number;
}

export interface SentenceLengthMetrics {
  lengths: number[];
  mean: number;
  median: number;
  min: number;
  max: number;
  stdDev: number;
  coefficientOfVariation: number;
  distribution: { range: string; count: number; percentage: number }[];
  perSentenceChart: { index: number; words: number; level: HighlightLevel }[];
}

export interface LexicalDiversityMetrics {
  uniqueWords: number;
  totalWords: number;
  ttr: number;
  mattr: number;
  mtld: number;
  rootTtr: number;
  hapaxRatio: number;
}

export interface RepetitionMetrics {
  repeatedContentWords: { word: string; count: number; percentage: number }[];
  repeatedPhrases: { phrase: string; count: number; ngramSize: number }[];
  repeatedStarters: { starter: string; count: number }[];
  wordRepetitionRate: number;
  phraseRepetitionRate: number;
  starterRepetitionRate: number;
}

export interface BurstinessMetrics {
  gohBarabasi: number;
  cv: number;
  adjacentDeltaMean: number;
  adjacentDeltaNormalized: number;
  uniformRunsCount: number;
  longestUniformRun: number;
  interpretation: string;
}

export interface TransitionWordMetrics {
  totalCount: number;
  per100Words: number;
  perParagraph: number;
  sentenceInitialCount: number;
  sentenceInitialRatio: number;
  items: { phrase: string; count: number; language: 'id' | 'en' }[];
  note: string;
}

export interface NGramItem {
  gram: string;
  count: number;
  share: number;
}

export interface NGramMetrics {
  unigrams: NGramItem[];
  bigrams: NGramItem[];
  trigrams: NGramItem[];
  bigramRepetitionRatio: number;
  trigramRepetitionRatio: number;
}

export interface ParagraphConsistencyMetrics {
  wordCounts: number[];
  sentenceCounts: number[];
  meanWords: number;
  stdDevWords: number;
  cvWords: number;
  transitionOpeningRatio: number;
  uniformityLevel: 'rendah' | 'sedang' | 'tinggi';
}

export interface ReadabilityMetrics {
  methodName: string;
  score: number;
  rawScore: number;
  gradeLevel: string;
  category: string;
  avgSentenceLength: number;
  avgSyllablesPerWord: number;
  note: string;
}

export interface SimilarityPair {
  paragraphA: number;
  paragraphB: number;
  similarity: number;
  sharedTerms: string[];
  excerptA: string;
  excerptB: string;
}

export interface SimilarityMetrics {
  comparedParagraphs: number;
  meanSimilarity: number;
  maxSimilarity: number;
  highSimilarityPairs: SimilarityPair[];
}

export interface EntropyMetrics {
  shannonWordEntropy: number;
  maxPossibleEntropy: number;
  normalizedEntropy: number;
  characterEntropy: number;
  note: string;
}

export interface FormulaComponent {
  id: string;
  name: string;
  weight: number;
  rawComponentScore: number;
  weightedContribution: number;
  basis: string;
}

export interface ScoreSummary {
  uniformityScore: number;
  phraseRepetitionScore: number;
  sentenceVariationScore: number;
  lexicalDiversityScore: number;
  readabilityScore: number;
  writingPatternIndex: number;
  indexCategory: IndexCategory;
  indexLabel: string;
  formulaBreakdown: FormulaComponent[];
}

export interface SentenceAnalysis {
  id: number;
  paragraphIndex: number;
  text: string;
  wordCount: number;
  level: HighlightLevel;
  patternScore: number;
  findingType: string;
  reasons: string[];
  indicatorsUsed: string[];
  recommendation: string;
}

export interface FindingSummary {
  id: string;
  severity: 'high' | 'medium' | 'info';
  title: string;
  indicator: string;
  description: string;
  recommendation: string;
}

export type WritingCategoryKey =
  | 'word_repetition'
  | 'long_sentence'
  | 'short_sentence'
  | 'excessive_transition'
  | 'term_consistency'
  | 'paragraph_uniformity'
  | 'sentence_effectiveness'
  | 'idea_repetition'
  | 'spacing_error'
  | 'punctuation_error';

export interface WritingIssue {
  id: string;
  category: WritingCategoryKey;
  categoryLabel: string;
  severity: 'high' | 'medium' | 'low';
  location: string;
  excerpt: string;
  explanation: string;
  recommendation: string;
}

export interface WritingCategorySummary {
  category: WritingCategoryKey;
  label: string;
  count: number;
  status: 'baik' | 'perlu_tinjau' | 'perhatian';
  summary: string;
}

export interface WritingAnalysisResult {
  totalIssues: number;
  categorySummaries: WritingCategorySummary[];
  issues: WritingIssue[];
  generalRecommendations: string[];
}

export type ReferenceStyle =
  | 'APA'
  | 'IEEE'
  | 'Vancouver'
  | 'Chicago/Harvard'
  | 'Tidak Terklasifikasi';

export interface ReferenceEntry {
  id: number;
  rawText: string;
  detectedStyle: ReferenceStyle;
  year: string | null;
  dois: string[];
  urls: string[];
  isDuplicate: boolean;
  duplicateOfId: number | null;
  missingFields: string[];
  completenessStatus: 'lengkap_secara_pola' | 'kurang_lengkap';
}

export interface ReferenceAnalysisResult {
  bibliographyDetected: boolean;
  sectionHeading: string | null;
  totalEntries: number;
  entries: ReferenceEntry[];
  uniqueDois: string[];
  uniqueUrls: string[];
  duplicateCount: number;
  incompleteCount: number;
  dominantStyle: ReferenceStyle;
  styleDistribution: { style: ReferenceStyle; count: number }[];
  consistencyScore: number;
  consistencyNote: string;
  inTextCitationCount: number;
  verificationNotice: string;
}

export interface LocalMLHookStatus {
  enabled: boolean;
  runtimeTargets: ('onnxruntime-web' | 'transformers.js')[];
  activeModelId: string | null;
  reasonDisabled: string;
}

export interface AnalysisResult {
  id: string;
  status: 'ok' | 'insufficient_data';
  insufficientReason?: string;
  metadata: DocumentMetadata;
  paragraphs: string[];
  indicators: {
    sentenceLength: SentenceLengthMetrics;
    lexicalDiversity: LexicalDiversityMetrics;
    repetition: RepetitionMetrics;
    burstiness: BurstinessMetrics;
    transitionWords: TransitionWordMetrics;
    ngrams: NGramMetrics;
    paragraphConsistency: ParagraphConsistencyMetrics;
    readability: ReadabilityMetrics;
    similarity: SimilarityMetrics;
    entropy: EntropyMetrics;
  };
  scores: ScoreSummary;
  sentences: SentenceAnalysis[];
  highlightCounts: {
    red: number;
    yellow: number;
    green: number;
  };
  findings: FindingSummary[];
  conclusion: string;
  writingAnalysis: WritingAnalysisResult;
  referenceAnalysis: ReferenceAnalysisResult;
  mlHookStatus: LocalMLHookStatus;
}

export interface HistoryRecord {
  id: string;
  documentName: string;
  sourceType: DocumentSourceType;
  analyzedAt: string;
  languageLabel: string;
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  status: 'ok' | 'insufficient_data';
  writingPatternIndex: number;
  indexCategory: IndexCategory;
  indexLabel: string;
  uniformityScore: number;
  phraseRepetitionScore: number;
  sentenceVariationScore: number;
  lexicalDiversityScore: number;
  readabilityScore: number;
  highlightCounts: {
    red: number;
    yellow: number;
    green: number;
  };
  writingIssuesCount: number;
  referenceEntriesCount: number;
  conclusion: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  saveHistoryConsent: boolean;
  maxFileSizeMB: number;
  longSentenceThreshold: number;
  shortSentenceThreshold: number;
}

export interface ExtractedDocument {
  text: string;
  documentName: string;
  sourceType: DocumentSourceType;
  fileSizeBytes: number;
  pageCount?: number;
  requiresOCR?: boolean;
  warning?: string;
}

export const OFFICIAL_DISCLAIMER =
  'Website ini menggunakan analisis statistik dan pola bahasa untuk membantu mengevaluasi kualitas serta karakteristik penulisan. Hasil pemeriksaan bukan bukti mutlak penggunaan Artificial Intelligence dan tidak setara dengan hasil resmi Turnitin, GPTZero, atau Copyleaks.';
