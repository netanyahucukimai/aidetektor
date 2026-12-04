import type {
  BurstinessMetrics,
  DetectedLanguage,
  EntropyMetrics,
  LexicalDiversityMetrics,
  NGramMetrics,
  ParagraphConsistencyMetrics,
  ReadabilityMetrics,
  RepetitionMetrics,
  SentenceLengthMetrics,
  SimilarityMetrics,
  SimilarityPair,
  TransitionWordMetrics,
} from '../types/analysis';
import {
  ENGLISH_STOPWORDS,
  ENGLISH_TRANSITIONS,
  INDONESIAN_STOPWORDS,
  INDONESIAN_TRANSITIONS,
} from './lexicons';
import {
  countSyllablesEnglish,
  countSyllablesIndonesian,
  type ParsedDocument,
  tokenizeAlphaWords,
} from './tokenizer';

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getStopwordsForLanguage(lang: DetectedLanguage): Set<string> {
  if (lang === 'id') return INDONESIAN_STOPWORDS;
  if (lang === 'en') return ENGLISH_STOPWORDS;
  return new Set([...INDONESIAN_STOPWORDS, ...ENGLISH_STOPWORDS]);
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function stdDev(values: number[], avg?: number): number {
  if (values.length <= 1) return 0;
  const m = avg ?? mean(values);
  const variance = values.reduce((acc, v) => acc + (v - m) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

// ============================================================================
// A. Sentence Length Analysis
// ============================================================================
export function computeSentenceLengthMetrics(doc: ParsedDocument): SentenceLengthMetrics {
  const lengths = doc.sentences.map((s) => s.words.length);
  const total = lengths.length;
  if (total === 0) {
    return {
      lengths: [],
      mean: 0,
      median: 0,
      min: 0,
      max: 0,
      stdDev: 0,
      coefficientOfVariation: 0,
      distribution: [],
      perSentenceChart: [],
    };
  }

  const avg = mean(lengths);
  const sd = stdDev(lengths, avg);
  const cv = avg > 0 ? sd / avg : 0;

  const buckets = [
    { range: '1–8 kata', min: 1, max: 8, count: 0 },
    { range: '9–15 kata', min: 9, max: 15, count: 0 },
    { range: '16–22 kata', min: 16, max: 22, count: 0 },
    { range: '23–30 kata', min: 23, max: 30, count: 0 },
    { range: '31+ kata', min: 31, max: Infinity, count: 0 },
  ];

  for (const len of lengths) {
    const bucket = buckets.find((b) => len >= b.min && len <= b.max);
    if (bucket) bucket.count++;
  }

  return {
    lengths,
    mean: round2(avg),
    median: round2(median(lengths)),
    min: Math.min(...lengths),
    max: Math.max(...lengths),
    stdDev: round2(sd),
    coefficientOfVariation: round2(cv),
    distribution: buckets.map((b) => ({
      range: b.range,
      count: b.count,
      percentage: round2((b.count / total) * 100),
    })),
    perSentenceChart: lengths.map((words, idx) => ({
      index: idx + 1,
      words,
      level: 'green',
    })),
  };
}

// ============================================================================
// B. Lexical Diversity (TTR, MATTR, MTLD, Guiraud's Root TTR, Hapax Ratio)
// ============================================================================
function computeMTLDPass(words: string[], threshold = 0.72): number {
  if (words.length === 0) return 0;
  let factors = 0;
  let tokenCount = 0;
  const types = new Set<string>();

  for (const word of words) {
    tokenCount++;
    types.add(word);
    const currentTtr = types.size / tokenCount;
    if (currentTtr <= threshold) {
      factors++;
      tokenCount = 0;
      types.clear();
    }
  }

  if (tokenCount > 0) {
    const currentTtr = types.size / tokenCount;
    const partial = (1 - currentTtr) / (1 - threshold);
    factors += clamp(partial, 0, 1);
  }

  return factors > 0 ? words.length / factors : words.length;
}

export function computeLexicalDiversityMetrics(doc: ParsedDocument): LexicalDiversityMetrics {
  const words = doc.allNormalizedWords;
  const totalWords = words.length;
  if (totalWords === 0) {
    return {
      uniqueWords: 0,
      totalWords: 0,
      ttr: 0,
      mattr: 0,
      mtld: 0,
      rootTtr: 0,
      hapaxRatio: 0,
    };
  }

  const freq = new Map<string, number>();
  for (const w of words) {
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }

  const uniqueWords = freq.size;
  const ttr = uniqueWords / totalWords;
  const rootTtr = uniqueWords / Math.sqrt(totalWords);

  let hapaxCount = 0;
  for (const c of freq.values()) {
    if (c === 1) hapaxCount++;
  }
  const hapaxRatio = uniqueWords > 0 ? hapaxCount / uniqueWords : 0;

  // MATTR (Moving-Average Type-Token Ratio, window = 50)
  const windowSize = Math.min(50, totalWords);
  let mattr = ttr;
  if (totalWords > windowSize) {
    const windowFreq = new Map<string, number>();
    for (let i = 0; i < windowSize; i++) {
      const w = words[i];
      windowFreq.set(w, (windowFreq.get(w) ?? 0) + 1);
    }
    let sumTtr = windowFreq.size / windowSize;
    const totalWindows = totalWords - windowSize + 1;

    for (let i = windowSize; i < totalWords; i++) {
      const outWord = words[i - windowSize];
      const outCount = (windowFreq.get(outWord) ?? 1) - 1;
      if (outCount <= 0) {
        windowFreq.delete(outWord);
      } else {
        windowFreq.set(outWord, outCount);
      }
      const inWord = words[i];
      windowFreq.set(inWord, (windowFreq.get(inWord) ?? 0) + 1);
      sumTtr += windowFreq.size / windowSize;
    }
    mattr = sumTtr / totalWindows;
  }

  // MTLD rata-rata maju dan mundur (McCarthy & Jarvis, 2010)
  const mtldForward = computeMTLDPass(words);
  const mtldBackward = computeMTLDPass([...words].reverse());
  const mtld = (mtldForward + mtldBackward) / 2;

  return {
    uniqueWords,
    totalWords,
    ttr: round2(ttr),
    mattr: round2(mattr),
    mtld: round2(mtld),
    rootTtr: round2(rootTtr),
    hapaxRatio: round2(hapaxRatio),
  };
}

// ============================================================================
// F. N-Gram Analysis
// ============================================================================
export function computeNGramMetrics(
  doc: ParsedDocument,
  language: DetectedLanguage
): NGramMetrics {
  const stopwords = getStopwordsForLanguage(language);
  const words = doc.allNormalizedWords;

  const uniMap = new Map<string, number>();
  const biMap = new Map<string, number>();
  const triMap = new Map<string, number>();

  let totalContentUnigrams = 0;
  for (const w of words) {
    if (w.length >= 3 && !stopwords.has(w)) {
      uniMap.set(w, (uniMap.get(w) ?? 0) + 1);
      totalContentUnigrams++;
    }
  }

  let totalBigrams = 0;
  let totalTrigrams = 0;

  // Hitung N-gram dalam batas kalimat agar tidak melintasi batas titik/paragraf
  for (const sentence of doc.sentences) {
    const sw = sentence.normalizedWords;
    for (let i = 0; i < sw.length - 1; i++) {
      const w1 = sw[i];
      const w2 = sw[i + 1];
      totalBigrams++;
      if (!(stopwords.has(w1) && stopwords.has(w2))) {
        const key = `${w1} ${w2}`;
        biMap.set(key, (biMap.get(key) ?? 0) + 1);
      }
    }
    for (let i = 0; i < sw.length - 2; i++) {
      const w1 = sw[i];
      const w2 = sw[i + 1];
      const w3 = sw[i + 2];
      totalTrigrams++;
      if (!(stopwords.has(w1) && stopwords.has(w2) && stopwords.has(w3))) {
        const key = `${w1} ${w2} ${w3}`;
        triMap.set(key, (triMap.get(key) ?? 0) + 1);
      }
    }
  }

  let repeatedBigramInstances = 0;
  for (const count of biMap.values()) {
    if (count >= 2) repeatedBigramInstances += count - 1;
  }

  let repeatedTrigramInstances = 0;
  for (const count of triMap.values()) {
    if (count >= 2) repeatedTrigramInstances += count - 1;
  }

  const toTopList = (map: Map<string, number>, denom: number, minCount: number) =>
    Array.from(map.entries())
      .filter(([, count]) => count >= minCount)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 15)
      .map(([gram, count]) => ({
        gram,
        count,
        share: denom > 0 ? round2((count / denom) * 100) : 0,
      }));

  return {
    unigrams: toTopList(uniMap, totalContentUnigrams, 2),
    bigrams: toTopList(biMap, totalBigrams, 2),
    trigrams: toTopList(triMap, totalTrigrams, 2),
    bigramRepetitionRatio: totalBigrams > 0 ? round2(repeatedBigramInstances / totalBigrams) : 0,
    trigramRepetitionRatio:
      totalTrigrams > 0 ? round2(repeatedTrigramInstances / totalTrigrams) : 0,
  };
}

// ============================================================================
// C. Repetition Analysis
// ============================================================================
export function computeRepetitionMetrics(
  doc: ParsedDocument,
  language: DetectedLanguage,
  ngrams: NGramMetrics
): RepetitionMetrics {
  const stopwords = getStopwordsForLanguage(language);
  const words = doc.allNormalizedWords;
  const totalWords = Math.max(1, words.length);

  const contentFreq = new Map<string, number>();
  let totalContentWords = 0;
  for (const w of words) {
    if (w.length >= 4 && !stopwords.has(w)) {
      contentFreq.set(w, (contentFreq.get(w) ?? 0) + 1);
      totalContentWords++;
    }
  }

  const minWordRepeat = Math.max(3, Math.ceil(totalWords * 0.012));
  const repeatedContentWords = Array.from(contentFreq.entries())
    .filter(([, count]) => count >= minWordRepeat)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 15)
    .map(([word, count]) => ({
      word,
      count,
      percentage: round2((count / totalWords) * 100),
    }));

  // Frasa berulang 3-gram dan 4-gram
  const fourGramMap = new Map<string, number>();
  for (const sentence of doc.sentences) {
    const sw = sentence.normalizedWords;
    for (let i = 0; i < sw.length - 3; i++) {
      const slice = sw.slice(i, i + 4);
      const nonStop = slice.filter((w) => !stopwords.has(w)).length;
      if (nonStop >= 2) {
        const key = slice.join(' ');
        fourGramMap.set(key, (fourGramMap.get(key) ?? 0) + 1);
      }
    }
  }

  const repeatedPhrases: { phrase: string; count: number; ngramSize: number }[] = [];
  for (const [phrase, count] of fourGramMap.entries()) {
    if (count >= 2) {
      repeatedPhrases.push({ phrase, count, ngramSize: 4 });
    }
  }
  for (const item of ngrams.trigrams) {
    if (item.count >= 2) {
      // Hindari menampilkan trigram yang seluruhnya sudah tercakup oleh 4-gram yang lebih panjang dengan count sama
      const subsumed = repeatedPhrases.some(
        (p) => p.ngramSize === 4 && p.phrase.includes(item.gram) && p.count >= item.count
      );
      if (!subsumed) {
        repeatedPhrases.push({ phrase: item.gram, count: item.count, ngramSize: 3 });
      }
    }
  }
  repeatedPhrases.sort((a, b) => b.count - a.count || b.ngramSize - a.ngramSize);

  // Pengulangan pembuka kalimat (2 kata pertama)
  const starterMap = new Map<string, number>();
  for (const sentence of doc.sentences) {
    if (sentence.normalizedWords.length >= 2) {
      const starter = `${sentence.normalizedWords[0]} ${sentence.normalizedWords[1]}`;
      starterMap.set(starter, (starterMap.get(starter) ?? 0) + 1);
    }
  }

  const repeatedStarters = Array.from(starterMap.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([starter, count]) => ({ starter, count }));

  const repeatedWordExcess = repeatedContentWords.reduce(
    (sum, item) => sum + Math.max(0, item.count - 2),
    0
  );
  const wordRepetitionRate =
    totalContentWords > 0 ? round2(repeatedWordExcess / totalContentWords) : 0;

  const phraseRepetitionRate = round2(
    clamp(ngrams.trigramRepetitionRatio * 2.2 + ngrams.bigramRepetitionRatio * 0.6, 0, 1)
  );

  const repeatedStarterSentences = repeatedStarters.reduce((s, item) => s + (item.count - 1), 0);
  const starterRepetitionRate =
    doc.sentences.length > 0 ? round2(repeatedStarterSentences / doc.sentences.length) : 0;

  return {
    repeatedContentWords,
    repeatedPhrases: repeatedPhrases.slice(0, 15),
    repeatedStarters,
    wordRepetitionRate,
    phraseRepetitionRate,
    starterRepetitionRate,
  };
}

// ============================================================================
// D. Burstiness Analysis
// ============================================================================
export function computeBurstinessMetrics(
  sentenceLength: SentenceLengthMetrics
): BurstinessMetrics {
  const { lengths, mean: avg, stdDev: sd, coefficientOfVariation: cv } = sentenceLength;
  if (lengths.length < 2 || avg === 0) {
    return {
      gohBarabasi: 0,
      cv: 0,
      adjacentDeltaMean: 0,
      adjacentDeltaNormalized: 0,
      uniformRunsCount: 0,
      longestUniformRun: 0,
      interpretation: 'Jumlah kalimat belum memadai untuk menilai burstiness.',
    };
  }

  // Parameter Burstiness Goh-Barabási: B = (sigma - mu) / (sigma + mu)
  const gohBarabasi = (sd - avg) / (sd + avg);

  let deltaSum = 0;
  for (let i = 1; i < lengths.length; i++) {
    deltaSum += Math.abs(lengths[i] - lengths[i - 1]);
  }
  const adjacentDeltaMean = deltaSum / (lengths.length - 1);
  const adjacentDeltaNormalized = avg > 0 ? adjacentDeltaMean / avg : 0;

  // Hitung rangkaian kalimat beruntun dengan panjang hampir seragam (selisih <= max(3, 18% rata-rata))
  const tolerance = Math.max(3, Math.round(avg * 0.18));
  let currentRun = 1;
  let uniformRunsCount = 0;
  let longestUniformRun = 1;

  for (let i = 1; i < lengths.length; i++) {
    if (Math.abs(lengths[i] - lengths[i - 1]) <= tolerance) {
      currentRun++;
      if (currentRun > longestUniformRun) longestUniformRun = currentRun;
    } else {
      if (currentRun >= 3) uniformRunsCount++;
      currentRun = 1;
    }
  }
  if (currentRun >= 3) uniformRunsCount++;

  let interpretation =
    'Variasi panjang kalimat cukup alami dengan pergantian ritme pendek dan panjang yang seimbang.';
  if (cv < 0.28 && adjacentDeltaNormalized < 0.3) {
    interpretation =
      'Panjang kalimat sangat seragam antar kalimat berurutan (burstiness rendah), sehingga ritme tulisan cenderung monoton.';
  } else if (cv < 0.4) {
    interpretation =
      'Variasi panjang kalimat tergolong moderat; terdapat beberapa rangkaian kalimat dengan panjang yang berdekatan.';
  }

  return {
    gohBarabasi: round2(gohBarabasi),
    cv: round2(cv),
    adjacentDeltaMean: round2(adjacentDeltaMean),
    adjacentDeltaNormalized: round2(adjacentDeltaNormalized),
    uniformRunsCount,
    longestUniformRun,
    interpretation,
  };
}

// ============================================================================
// E. Transition Word Analysis
// ============================================================================
export function computeTransitionWordMetrics(
  doc: ParsedDocument
): TransitionWordMetrics {
  const lowerText = doc.normalizedText.toLowerCase();
  const totalWords = Math.max(1, doc.allWords.length);
  const totalParagraphs = Math.max(1, doc.paragraphs.length);
  const totalSentences = Math.max(1, doc.sentences.length);

  const counts: { phrase: string; count: number; language: 'id' | 'en' }[] = [];

  const scanList = (phrases: string[], lang: 'id' | 'en') => {
    for (const phrase of phrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'giu');
      const matches = lowerText.match(regex);
      if (matches && matches.length > 0) {
        counts.push({ phrase, count: matches.length, language: lang });
      }
    }
  };

  scanList(INDONESIAN_TRANSITIONS, 'id');
  scanList(ENGLISH_TRANSITIONS, 'en');

  counts.sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase));

  const allTransitionPhrases = [...INDONESIAN_TRANSITIONS, ...ENGLISH_TRANSITIONS];
  let sentenceInitialCount = 0;

  for (const s of doc.sentences) {
    const sLower = s.text.toLowerCase().replace(/^["“‘'(\s]+/, '');
    const startsWithTransition = allTransitionPhrases.some(
      (p) =>
        sLower === p ||
        sLower.startsWith(`${p} `) ||
        sLower.startsWith(`${p},`) ||
        sLower.startsWith(`${p};`)
    );
    if (startsWithTransition) {
      sentenceInitialCount++;
    }
  }

  const totalCount = counts.reduce((acc, item) => acc + item.count, 0);

  return {
    totalCount,
    per100Words: round2((totalCount / totalWords) * 100),
    perParagraph: round2(totalCount / totalParagraphs),
    sentenceInitialCount,
    sentenceInitialRatio: round2(sentenceInitialCount / totalSentences),
    items: counts,
    note: 'Penggunaan kata penghubung akademik adalah elemen kohesi yang sah dalam karya ilmiah dan BUKAN bukti penggunaan AI. Indikator ini hanya memetakan kepadatan atau pola berulang yang mungkin perlu divariasikan.',
  };
}

// ============================================================================
// G. Paragraph Consistency
// ============================================================================
export function computeParagraphConsistencyMetrics(
  doc: ParsedDocument
): ParagraphConsistencyMetrics {
  const wordCounts: number[] = [];
  const sentenceCounts: number[] = [];
  const allTransitions = [...INDONESIAN_TRANSITIONS, ...ENGLISH_TRANSITIONS];
  let transitionOpenings = 0;

  for (let pIdx = 0; pIdx < doc.paragraphs.length; pIdx++) {
    const pText = doc.paragraphs[pIdx];
    const pWords = tokenizeAlphaWords(pText);
    const pSentences = doc.sentences.filter((s) => s.paragraphIndex === pIdx);
    wordCounts.push(pWords.length);
    sentenceCounts.push(pSentences.length);

    const pLower = pText.toLowerCase().trim();
    if (
      allTransitions.some(
        (t) => pLower.startsWith(`${t} `) || pLower.startsWith(`${t},`)
      )
    ) {
      transitionOpenings++;
    }
  }

  const avg = mean(wordCounts);
  const sd = stdDev(wordCounts, avg);
  const cv = avg > 0 ? sd / avg : 0;
  const transitionOpeningRatio =
    doc.paragraphs.length > 0 ? transitionOpenings / doc.paragraphs.length : 0;

  let uniformityLevel: 'rendah' | 'sedang' | 'tinggi' = 'rendah';
  if (doc.paragraphs.length >= 3) {
    if (cv < 0.22 || (cv < 0.3 && transitionOpeningRatio >= 0.5)) {
      uniformityLevel = 'tinggi';
    } else if (cv < 0.38) {
      uniformityLevel = 'sedang';
    }
  }

  return {
    wordCounts,
    sentenceCounts,
    meanWords: round2(avg),
    stdDevWords: round2(sd),
    cvWords: round2(cv),
    transitionOpeningRatio: round2(transitionOpeningRatio),
    uniformityLevel,
  };
}

// ============================================================================
// H. Readability Analysis (Language-Aware)
// ============================================================================
export function computeReadabilityMetrics(
  doc: ParsedDocument,
  language: DetectedLanguage
): ReadabilityMetrics {
  const words = doc.allNormalizedWords;
  const sentenceCount = Math.max(1, doc.sentences.length);
  const wordCount = Math.max(1, words.length);
  const asl = wordCount / sentenceCount;

  let totalSyllables = 0;
  if (language === 'en') {
    for (const w of words) totalSyllables += countSyllablesEnglish(w);
  } else if (language === 'id') {
    for (const w of words) totalSyllables += countSyllablesIndonesian(w);
  } else {
    for (const w of words) {
      const useEn = ENGLISH_STOPWORDS.has(w) || /(?:tion|ment|ing|able)$/.test(w);
      totalSyllables += useEn ? countSyllablesEnglish(w) : countSyllablesIndonesian(w);
    }
  }

  const asw = totalSyllables / wordCount;

  let rawScore = 0;
  let methodName = '';
  let gradeLevel = '';
  let note = '';

  if (language === 'en') {
    rawScore = 206.835 - 1.015 * asl - 84.6 * asw;
    const fkGrade = Math.max(1, 0.39 * asl + 11.8 * asw - 15.59);
    methodName = 'Flesch Reading Ease & Flesch-Kincaid Grade (Bahasa Inggris)';
    gradeLevel = `Tingkat Akademik / Kelas ${round2(fkGrade)}`;
    note =
      'Dihitung langsung menggunakan rumus Flesch Reading Ease standar untuk teks berbahasa Inggris.';
  } else if (language === 'id') {
    // Bahasa Indonesia bersifat aglutinatif dengan rata-rata suku kata per kata ~2,5–2,9 (lebih tinggi dari Inggris ~1,5–1,7).
    // Koefisien suku kata dikalibrasi (52,0) agar teks akademik Indonesia berada pada rentang interpretasi 0–100 yang wajar.
    rawScore = 206.835 - 1.015 * asl - 52.0 * asw;
    methodName = 'Adaptasi Flesch Reading Ease (Kalibrasi Morfologi Bahasa Indonesia)';
    gradeLevel =
      rawScore >= 65
        ? 'Umum / Sekolah Menengah'
        : rawScore >= 45
          ? 'Mahasiswa / Akademik Standar'
          : 'Pascasarjana / Teknis Spesialis';
    note =
      'Menggunakan penghitungan suku kata berbasis pola vokal-diftong Bahasa Indonesia dengan koefisien suku kata terkalibrasi (52,0) karena morfologi berimbuhan Bahasa Indonesia secara alami lebih panjang per kata dibanding Bahasa Inggris.';
  } else {
    rawScore = 206.835 - 1.015 * asl - 65.0 * asw;
    methodName = 'Indeks Keterbacaan Gabungan (Teks Campuran ID/EN)';
    gradeLevel =
      rawScore >= 60 ? 'Menengah / Akademik Umum' : 'Akademik Lanjut / Teknis';
    note =
      'Menggabungkan estimasi suku kata Bahasa Indonesia dan Inggris secara proporsional sesuai bahasa dominan tiap token.';
  }

  const normalizedScore = round2(clamp(rawScore, 0, 100));

  let category = 'Standar Akademik';
  if (normalizedScore >= 75) category = 'Mudah Dibaca';
  else if (normalizedScore >= 60) category = 'Cukup Mudah';
  else if (normalizedScore >= 42) category = 'Standar Akademik';
  else if (normalizedScore >= 25) category = 'Cukup Sulit / Padat';
  else category = 'Sangat Teknis / Kompleks';

  return {
    methodName,
    score: normalizedScore,
    rawScore: round2(rawScore),
    gradeLevel,
    category,
    avgSentenceLength: round2(asl),
    avgSyllablesPerWord: round2(asw),
    note,
  };
}

// ============================================================================
// I. Intra-Document Text Similarity (TF-IDF + Cosine Similarity)
// ============================================================================
export function computeSimilarityMetrics(
  doc: ParsedDocument,
  language: DetectedLanguage
): SimilarityMetrics {
  const stopwords = getStopwordsForLanguage(language);

  // Pilih paragraf substantif (>= 8 kata alfabet) agar judul/subjudul tidak mendistorsi kemiripan
  const substantive: { index: number; text: string; tokens: string[] }[] = [];
  doc.paragraphs.forEach((text, index) => {
    const tokens = tokenizeAlphaWords(text).filter((w) => w.length >= 3 && !stopwords.has(w));
    if (tokens.length >= 6) {
      substantive.push({ index, text, tokens });
    }
  });

  if (substantive.length < 2) {
    return {
      comparedParagraphs: substantive.length,
      meanSimilarity: 0,
      maxSimilarity: 0,
      highSimilarityPairs: [],
    };
  }

  // Batasi secara aman maksimal 120 paragraf agar kompleksitas O(P^2) tetap sangat cepat di browser
  const maxParagraphs = 120;
  const working =
    substantive.length <= maxParagraphs
      ? substantive
      : substantive.filter(
          (_, i) => i % Math.ceil(substantive.length / maxParagraphs) === 0
        );

  const P = working.length;
  const df = new Map<string, number>();
  const tfs: Map<string, number>[] = [];

  for (const item of working) {
    const tf = new Map<string, number>();
    const total = item.tokens.length;
    for (const token of item.tokens) {
      tf.set(token, (tf.get(token) ?? 0) + 1);
    }
    for (const [term, count] of tf.entries()) {
      tf.set(term, count / total);
      df.set(term, (df.get(term) ?? 0) + 1);
    }
    tfs.push(tf);
  }

  // Hitung vektor TF-IDF + norma L2
  const vectors: Map<string, number>[] = [];
  const norms: number[] = [];

  for (let i = 0; i < P; i++) {
    const vec = new Map<string, number>();
    let sumSq = 0;
    for (const [term, tfVal] of tfs[i].entries()) {
      const idf = Math.log((1 + P) / (1 + (df.get(term) ?? 0))) + 1;
      const weight = tfVal * idf;
      vec.set(term, weight);
      sumSq += weight * weight;
    }
    vectors.push(vec);
    norms.push(Math.sqrt(sumSq));
  }

  let simSum = 0;
  let pairCount = 0;
  let maxSim = 0;
  const highPairs: SimilarityPair[] = [];

  for (let i = 0; i < P; i++) {
    for (let j = i + 1; j < P; j++) {
      if (norms[i] === 0 || norms[j] === 0) continue;
      let dot = 0;
      const shared: { term: string; contrib: number }[] = [];

      const [smaller, larger] =
        vectors[i].size <= vectors[j].size
          ? [vectors[i], vectors[j]]
          : [vectors[j], vectors[i]];

      for (const [term, wA] of smaller.entries()) {
        const wB = larger.get(term);
        if (wB !== undefined) {
          const prod = wA * wB;
          dot += prod;
          shared.push({ term, contrib: prod });
        }
      }

      const cos = dot / (norms[i] * norms[j]);
      simSum += cos;
      pairCount++;
      if (cos > maxSim) maxSim = cos;

      if (cos >= 0.35) {
        shared.sort((a, b) => b.contrib - a.contrib);
        highPairs.push({
          paragraphA: working[i].index + 1,
          paragraphB: working[j].index + 1,
          similarity: round2(cos),
          sharedTerms: shared.slice(0, 6).map((s) => s.term),
          excerptA:
            working[i].text.length > 140
              ? `${working[i].text.slice(0, 140)}…`
              : working[i].text,
          excerptB:
            working[j].text.length > 140
              ? `${working[j].text.slice(0, 140)}…`
              : working[j].text,
        });
      }
    }
  }

  highPairs.sort((a, b) => b.similarity - a.similarity);

  return {
    comparedParagraphs: P,
    meanSimilarity: pairCount > 0 ? round2(simSum / pairCount) : 0,
    maxSimilarity: round2(maxSim),
    highSimilarityPairs: highPairs.slice(0, 12),
  };
}

// ============================================================================
// J. Shannon Entropy Analysis (Tanpa Klaim Perplexity Palsu)
// ============================================================================
export function computeEntropyMetrics(doc: ParsedDocument): EntropyMetrics {
  const words = doc.allNormalizedWords;
  const totalWords = words.length;
  if (totalWords === 0) {
    return {
      shannonWordEntropy: 0,
      maxPossibleEntropy: 0,
      normalizedEntropy: 0,
      characterEntropy: 0,
      note: 'Perplexity tidak dihitung karena mesin ini bekerja 100% lokal tanpa model bahasa neural.',
    };
  }

  const wordFreq = new Map<string, number>();
  for (const w of words) {
    wordFreq.set(w, (wordFreq.get(w) ?? 0) + 1);
  }

  let shannonWordEntropy = 0;
  for (const count of wordFreq.values()) {
    const p = count / totalWords;
    shannonWordEntropy -= p * Math.log2(p);
  }

  const vocabSize = wordFreq.size;
  const maxPossibleEntropy = vocabSize > 1 ? Math.log2(vocabSize) : 1;
  const normalizedEntropy =
    maxPossibleEntropy > 0 ? clamp(shannonWordEntropy / maxPossibleEntropy, 0, 1) : 0;

  // Character-level Shannon Entropy (huruf + spasi)
  const chars = doc.normalizedText.toLowerCase();
  const charFreq = new Map<string, number>();
  for (const ch of chars) {
    charFreq.set(ch, (charFreq.get(ch) ?? 0) + 1);
  }
  let characterEntropy = 0;
  const totalChars = Math.max(1, chars.length);
  for (const count of charFreq.values()) {
    const p = count / totalChars;
    characterEntropy -= p * Math.log2(p);
  }

  return {
    shannonWordEntropy: round2(shannonWordEntropy),
    maxPossibleEntropy: round2(maxPossibleEntropy),
    normalizedEntropy: round2(normalizedEntropy),
    characterEntropy: round2(characterEntropy),
    note: 'Shannon Entropy mengukur keberagaman distribusi kosakata secara statistik. Aplikasi ini sengaja TIDAK mengklaim perhitungan perplexity karena tidak menjalankan model bahasa (language model) yang sesuai.',
  };
}
