import type {
  AnalysisResult,
  AppSettings,
  DocumentSourceType,
} from '../types/analysis';
import {
  computeBurstinessMetrics,
  computeEntropyMetrics,
  computeLexicalDiversityMetrics,
  computeNGramMetrics,
  computeParagraphConsistencyMetrics,
  computeReadabilityMetrics,
  computeRepetitionMetrics,
  computeSentenceLengthMetrics,
  computeSimilarityMetrics,
  computeTransitionWordMetrics,
} from './indicators';
import { localMLRegistry } from './ml/registry';
import { analyzeReferences } from './referenceAnalyzer';
import {
  analyzeSentencesForHighlight,
  buildFindingsAndConclusion,
  computeTransparentScores,
} from './scorer';
import { detectLanguage, parseDocument } from './tokenizer';
import { analyzeAcademicWriting } from './writingAnalyzer';

export interface AnalyzeRequest {
  text: string;
  documentName: string;
  sourceType: DocumentSourceType;
  fileSizeBytes: number;
  pageCount?: number;
  settings?: Partial<AppSettings>;
}

const MIN_WORDS_FOR_ANALYSIS = 50;
const MIN_SENTENCES_FOR_ANALYSIS = 3;

function generateDeterministicId(docName: string, wordCount: number, timestamp: string): string {
  // Hash ringan deterministik tanpa Math.random
  let hash = 2166136261;
  const input = `${docName}|${wordCount}|${timestamp}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `doc-${(hash >>> 0).toString(36)}-${Date.now().toString(36)}`;
}

/**
 * Pipeline analisis lengkap lokal (deterministik, tanpa Math.random, tanpa panggilan jaringan).
 */
export function analyzeDocument(request: AnalyzeRequest): AnalysisResult {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const parsed = parseDocument(request.text);
  const langInfo = detectLanguage(parsed.allNormalizedWords);
  const analyzedAt = new Date().toISOString();

  const wordCount = parsed.allWords.length;
  const sentenceCount = parsed.sentences.length;
  const paragraphCount = parsed.paragraphs.length;

  const sentenceLength = computeSentenceLengthMetrics(parsed);
  const lexicalDiversity = computeLexicalDiversityMetrics(parsed);
  const ngrams = computeNGramMetrics(parsed, langInfo.language);
  const repetition = computeRepetitionMetrics(parsed, langInfo.language, ngrams);
  const burstiness = computeBurstinessMetrics(sentenceLength);
  const transitionWords = computeTransitionWordMetrics(parsed);
  const paragraphConsistency = computeParagraphConsistencyMetrics(parsed);
  const readability = computeReadabilityMetrics(parsed, langInfo.language);
  const similarity = computeSimilarityMetrics(parsed, langInfo.language);
  const entropy = computeEntropyMetrics(parsed);

  const indicators: AnalysisResult['indicators'] = {
    sentenceLength,
    lexicalDiversity,
    repetition,
    burstiness,
    transitionWords,
    ngrams,
    paragraphConsistency,
    readability,
    similarity,
    entropy,
  };

  const writingAnalysis = analyzeAcademicWriting(
    parsed,
    request.text,
    langInfo.language,
    indicators,
    {
      longSentenceThreshold: request.settings?.longSentenceThreshold ?? 35,
      shortSentenceThreshold: request.settings?.shortSentenceThreshold ?? 5,
    }
  );

  const referenceAnalysis = analyzeReferences(request.text);
  const mlHookStatus = localMLRegistry.getStatus();

  const isInsufficient =
    wordCount < MIN_WORDS_FOR_ANALYSIS || sentenceCount < MIN_SENTENCES_FOR_ANALYSIS;

  if (isInsufficient) {
    const durationMs = Math.max(
      1,
      Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime)
    );

    const reasons: string[] = [];
    if (wordCount < MIN_WORDS_FOR_ANALYSIS) {
      reasons.push(`jumlah kata baru ${wordCount} (minimal ${MIN_WORDS_FOR_ANALYSIS} kata)`);
    }
    if (sentenceCount < MIN_SENTENCES_FOR_ANALYSIS) {
      reasons.push(`jumlah kalimat baru ${sentenceCount} (minimal ${MIN_SENTENCES_FOR_ANALYSIS} kalimat)`);
    }
    const insufficientReason = `Data tidak mencukupi untuk analisis statistik pola penulisan yang layak karena ${reasons.join(' dan ')}. Silakan masukkan minimal ${MIN_WORDS_FOR_ANALYSIS} kata dan ${MIN_SENTENCES_FOR_ANALYSIS} kalimat.`;

    return {
      id: generateDeterministicId(request.documentName, wordCount, analyzedAt),
      status: 'insufficient_data',
      insufficientReason,
      metadata: {
        documentName: request.documentName,
        sourceType: request.sourceType,
        fileSizeBytes: request.fileSizeBytes,
        pageCount: request.pageCount,
        analyzedAt,
        durationMs,
        language: langInfo.language,
        languageLabel: langInfo.label,
        languageConfidence: langInfo.confidence,
        wordCount,
        characterCount: parsed.characterCount,
        characterCountNoSpaces: parsed.characterCountNoSpaces,
        sentenceCount,
        paragraphCount,
      },
      paragraphs: parsed.paragraphs,
      indicators,
      scores: {
        uniformityScore: 0,
        phraseRepetitionScore: 0,
        sentenceVariationScore: 0,
        lexicalDiversityScore: 0,
        readabilityScore: 0,
        writingPatternIndex: 0,
        indexCategory: 'variasi_baik',
        indexLabel: 'Data Tidak Mencukupi',
        formulaBreakdown: [],
      },
      sentences: parsed.sentences.map((s) => ({
        id: s.id,
        paragraphIndex: s.paragraphIndex,
        text: s.text,
        wordCount: s.words.length,
        level: 'green',
        patternScore: 0,
        findingType: 'Data Tidak Mencukupi',
        reasons: [insufficientReason],
        indicatorsUsed: ['Validasi Panjang Minimum'],
        recommendation:
          'Tambahkan paragraf lanjutan agar mesin analisis statistik dapat menghitung distribusi panjang kalimat, MATTR, entropi, dan kemiripan antarparagraf secara akurat.',
      })),
      highlightCounts: { red: 0, yellow: 0, green: parsed.sentences.length },
      findings: [
        {
          id: 'insufficient-data',
          severity: 'info',
          title: 'Data Tidak Mencukupi untuk Evaluasi Statistik',
          indicator: 'Validasi Sampel Minimum',
          description: insufficientReason,
          recommendation:
            'Gunakan teks lengkap (minimal 1–2 paragraf atau ≥ 50 kata dan ≥ 3 kalimat) agar metrik statistik tidak bias.',
        },
      ],
      conclusion: insufficientReason,
      writingAnalysis,
      referenceAnalysis,
      mlHookStatus,
    };
  }

  const scores = computeTransparentScores(indicators, paragraphCount);
  const sentences = analyzeSentencesForHighlight(
    parsed,
    indicators,
    request.settings?.longSentenceThreshold ?? 35
  );

  // Sinkronkan level highlight ke grafik distribusi per kalimat
  indicators.sentenceLength.perSentenceChart = sentences.map((s, idx) => ({
    index: idx + 1,
    words: s.wordCount,
    level: s.level,
  }));

  const highlightCounts = {
    red: sentences.filter((s) => s.level === 'red').length,
    yellow: sentences.filter((s) => s.level === 'yellow').length,
    green: sentences.filter((s) => s.level === 'green').length,
  };

  const { findings, conclusion } = buildFindingsAndConclusion(
    indicators,
    scores,
    highlightCounts,
    sentences.length
  );

  const durationMs = Math.max(
    1,
    Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime)
  );

  return {
    id: generateDeterministicId(request.documentName, wordCount, analyzedAt),
    status: 'ok',
    metadata: {
      documentName: request.documentName,
      sourceType: request.sourceType,
      fileSizeBytes: request.fileSizeBytes,
      pageCount: request.pageCount,
      analyzedAt,
      durationMs,
      language: langInfo.language,
      languageLabel: langInfo.label,
      languageConfidence: langInfo.confidence,
      wordCount,
      characterCount: parsed.characterCount,
      characterCountNoSpaces: parsed.characterCountNoSpaces,
      sentenceCount,
      paragraphCount,
    },
    paragraphs: parsed.paragraphs,
    indicators,
    scores,
    sentences,
    highlightCounts,
    findings,
    conclusion,
    writingAnalysis,
    referenceAnalysis,
    mlHookStatus,
  };
}
