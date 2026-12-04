import type {
  AnalysisResult,
  FindingSummary,
  FormulaComponent,
  HighlightLevel,
  IndexCategory,
  ScoreSummary,
  SentenceAnalysis,
} from '../types/analysis';
import { ENGLISH_TRANSITIONS, INDONESIAN_TRANSITIONS } from './lexicons';
import { clamp, round2 } from './indicators';
import type { ParsedDocument } from './tokenizer';

/**
 * Sistem Penilaian Transparan (100% Deterministik, Tanpa Math.random, Tanpa Persentase AI Palsu).
 *
 * Seluruh skor dihitung dari metrik indikator NLP & statistik aktual dengan bobot terdokumentasi:
 * 1. Keseragaman Panjang & Ritme Kalimat (25%)
 * 2. Pengulangan Frasa & N-Gram (20%)
 * 3. Kepadatan Pola Kata Penghubung & Pembuka Kalimat (15%)
 * 4. Keseragaman Paragraf & Kemiripan Antarparagraf (15%)
 * 5. Keterbatasan Keragaman Leksikal & Entropi (15%)
 * 6. Struktur Panjang & Keterbacaan Monoton (10%)
 */
export function computeTransparentScores(
  indicators: AnalysisResult['indicators'],
  paragraphCount: number
): ScoreSummary {
  const {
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
  } = indicators;

  // 1. Skor Variasi Kalimat (0-100, semakin tinggi = variasi semakin kaya/baik)
  // CV tipikal teks akademik bervariasi ~0.40 - 0.65; teks sangat seragam ~0.12 - 0.25.
  const cvComponent = clamp(((sentenceLength.coefficientOfVariation - 0.1) / 0.5) * 100, 0, 100);
  const deltaComponent = clamp(
    ((burstiness.adjacentDeltaNormalized - 0.12) / 0.55) * 100,
    0,
    100
  );
  const runPenalty =
    sentenceLength.lengths.length > 0
      ? clamp((burstiness.longestUniformRun / Math.max(6, sentenceLength.lengths.length * 0.45)) * 25, 0, 25)
      : 0;
  const sentenceVariationScore = round2(
    clamp(cvComponent * 0.55 + deltaComponent * 0.45 - runPenalty * 0.4, 0, 100)
  );

  // 2. Skor Keseragaman Tulisan (0-100, semakin tinggi = semakin seragam/monoton)
  const sentenceUniformity = 100 - sentenceVariationScore;
  const paragraphUniformity =
    paragraphCount >= 3
      ? clamp(((0.48 - paragraphConsistency.cvWords) / 0.42) * 100, 0, 100)
      : sentenceUniformity * 0.6;
  const uniformityScore = round2(
    clamp(sentenceUniformity * 0.72 + paragraphUniformity * 0.28, 0, 100)
  );

  // 3. Skor Pengulangan Frasa (0-100, semakin tinggi = semakin banyak pengulangan)
  const trigramSignal = clamp(ngrams.trigramRepetitionRatio * 340, 0, 100);
  const bigramSignal = clamp(ngrams.bigramRepetitionRatio * 200, 0, 100);
  const wordRepSignal = clamp(repetition.wordRepetitionRate * 240, 0, 100);
  const simSignal = clamp(similarity.maxSimilarity * 115, 0, 100);
  const phraseRepetitionScore = round2(
    clamp(
      trigramSignal * 0.4 + bigramSignal * 0.25 + wordRepSignal * 0.2 + simSignal * 0.15,
      0,
      100
    )
  );

  // 4. Skor Keragaman Kosakata (0-100, semakin tinggi = kosakata semakin beragam)
  // MATTR (window 50) tipikal: 0.60 rendah, 0.74 standar, 0.85+ sangat kaya
  const mattrScaled = clamp(((lexicalDiversity.mattr - 0.48) / 0.4) * 100, 0, 100);
  const entropyScaled = clamp(((entropy.normalizedEntropy - 0.72) / 0.24) * 100, 0, 100);
  const hapaxScaled = clamp(((lexicalDiversity.hapaxRatio - 0.25) / 0.5) * 100, 0, 100);
  const lexicalDiversityScore = round2(
    clamp(mattrScaled * 0.55 + entropyScaled * 0.25 + hapaxScaled * 0.2, 0, 100)
  );

  // 5. Skor Keterbacaan (0-100)
  const readabilityScore = round2(clamp(readability.score, 0, 100));

  // Komponen 3: Kepadatan kata penghubung & pengulangan pembuka kalimat (0-100)
  const transitionDensityComponent = clamp(((transitionWords.per100Words - 0.6) / 3.4) * 100, 0, 100);
  const initialTransitionComponent = clamp(
    ((transitionWords.sentenceInitialRatio - 0.12) / 0.48) * 100,
    0,
    100
  );
  const starterRepComponent = clamp(repetition.starterRepetitionRate * 220, 0, 100);
  const transitionPatternComponent = round2(
    clamp(
      transitionDensityComponent * 0.4 +
        initialTransitionComponent * 0.35 +
        starterRepComponent * 0.25,
      0,
      100
    )
  );

  // Komponen 4: Keseragaman struktur paragraf & kemiripan antarparagraf (0-100)
  const paraSimComponent = clamp(
    similarity.meanSimilarity * 140 + similarity.maxSimilarity * 70,
    0,
    100
  );
  const paraOpeningComponent = clamp(paragraphConsistency.transitionOpeningRatio * 100, 0, 100);
  const paragraphPatternComponent = round2(
    clamp(
      paragraphUniformity * 0.45 + paraSimComponent * 0.35 + paraOpeningComponent * 0.2,
      0,
      100
    )
  );

  // Komponen 5: Keterbatasan keragaman leksikal & entropi (kebalikan skor keragaman)
  const lowLexicalComponent = round2(clamp(100 - lexicalDiversityScore, 0, 100));

  // Komponen 6: Deviasi struktur panjang & keterbacaan monoton
  // Kalimat rata-rata ekstrem (terlalu panjang > 28 atau seragam di rentang sempit tanpa variasi)
  const extremeLengthPenalty =
    sentenceLength.mean > 28
      ? clamp((sentenceLength.mean - 28) * 4.5, 0, 75)
      : sentenceLength.mean < 9
        ? clamp((9 - sentenceLength.mean) * 8, 0, 70)
        : 15;
  const readabilityExtremePenalty =
    readabilityScore < 30 ? clamp((30 - readabilityScore) * 2.2, 0, 65) : 10;
  const structureReadabilityComponent = round2(
    clamp(extremeLengthPenalty * 0.6 + readabilityExtremePenalty * 0.4, 0, 100)
  );

  const formulaBreakdown: FormulaComponent[] = [
    {
      id: 'burstiness_uniformity',
      name: 'Keseragaman Panjang & Ritme Kalimat',
      weight: 0.25,
      rawComponentScore: round2(sentenceUniformity),
      weightedContribution: round2(sentenceUniformity * 0.25),
      basis: `CV panjang kalimat ${sentenceLength.coefficientOfVariation}, selisih antarkalimat ternormalisasi ${burstiness.adjacentDeltaNormalized}, rangkaian seragam terpanjang ${burstiness.longestUniformRun} kalimat.`,
    },
    {
      id: 'phrase_ngram_repetition',
      name: 'Pengulangan Frasa & N-Gram',
      weight: 0.2,
      rawComponentScore: phraseRepetitionScore,
      weightedContribution: round2(phraseRepetitionScore * 0.2),
      basis: `Rasio pengulangan trigram ${round2(ngrams.trigramRepetitionRatio * 100)}%, bigram ${round2(ngrams.bigramRepetitionRatio * 100)}%, dan kemiripan maksimum antarparagraf ${round2(similarity.maxSimilarity * 100)}%.`,
    },
    {
      id: 'transition_starter_pattern',
      name: 'Kepadatan Kata Penghubung & Pembuka Kalimat',
      weight: 0.15,
      rawComponentScore: transitionPatternComponent,
      weightedContribution: round2(transitionPatternComponent * 0.15),
      basis: `${transitionWords.per100Words} kata penghubung per 100 kata (${round2(transitionWords.sentenceInitialRatio * 100)}% di awal kalimat); rasio pengulangan pembuka ${round2(repetition.starterRepetitionRate * 100)}%.`,
    },
    {
      id: 'paragraph_similarity',
      name: 'Keseragaman Paragraf & Kemiripan Antarparagraf',
      weight: 0.15,
      rawComponentScore: paragraphPatternComponent,
      weightedContribution: round2(paragraphPatternComponent * 0.15),
      basis: `CV panjang paragraf ${paragraphConsistency.cvWords}, rata-rata Cosine Similarity TF-IDF ${round2(similarity.meanSimilarity * 100)}%.`,
    },
    {
      id: 'lexical_entropy_limit',
      name: 'Keterbatasan Keragaman Leksikal & Entropi',
      weight: 0.15,
      rawComponentScore: lowLexicalComponent,
      weightedContribution: round2(lowLexicalComponent * 0.15),
      basis: `MATTR(50) ${lexicalDiversity.mattr}, Shannon Entropy ${entropy.shannonWordEntropy} bit (ternormalisasi ${entropy.normalizedEntropy}), Hapax ratio ${lexicalDiversity.hapaxRatio}.`,
    },
    {
      id: 'readability_structure',
      name: 'Kepadatan Struktur & Keterbacaan',
      weight: 0.1,
      rawComponentScore: structureReadabilityComponent,
      weightedContribution: round2(structureReadabilityComponent * 0.1),
      basis: `Rata-rata panjang kalimat ${sentenceLength.mean} kata dan skor keterbacaan ${readabilityScore} (${readability.category}).`,
    },
  ];

  const writingPatternIndex = round2(
    clamp(
      formulaBreakdown.reduce((acc, item) => acc + item.weightedContribution, 0),
      0,
      100
    )
  );

  let indexCategory: IndexCategory = 'variasi_baik';
  let indexLabel = 'Variasi Pola Baik';
  if (writingPatternIndex >= 65) {
    indexCategory = 'perhatian_lebih';
    indexLabel = 'Perlu Perhatian Lebih';
  } else if (writingPatternIndex >= 35) {
    indexCategory = 'tinjau_moderat';
    indexLabel = 'Perlu Peninjauan Moderat';
  }

  return {
    uniformityScore,
    phraseRepetitionScore,
    sentenceVariationScore,
    lexicalDiversityScore,
    readabilityScore,
    writingPatternIndex,
    indexCategory,
    indexLabel,
    formulaBreakdown,
  };
}

// ============================================================================
// Highlight Teks Tingkat Kalimat (Berbasis Indikator Aktual)
// ============================================================================
export function analyzeSentencesForHighlight(
  doc: ParsedDocument,
  indicators: AnalysisResult['indicators'],
  longSentenceThreshold = 35
): SentenceAnalysis[] {
  const { sentenceLength, repetition, transitionWords, similarity } = indicators;
  const lengths = sentenceLength.lengths;
  const meanLen = sentenceLength.mean;
  const tolerance = Math.max(3, Math.round(meanLen * 0.18));

  // Identifikasi kalimat yang berada dalam rangkaian panjang seragam (>= 3 kalimat berturut-turut)
  const inUniformRun = new Array<boolean>(lengths.length).fill(false);
  let runStart = 0;
  for (let i = 1; i <= lengths.length; i++) {
    const continues =
      i < lengths.length && Math.abs(lengths[i] - lengths[i - 1]) <= tolerance;
    if (!continues) {
      const runLen = i - runStart;
      if (runLen >= 3) {
        for (let k = runStart; k < i; k++) inUniformRun[k] = true;
      }
      runStart = i;
    }
  }

  // Peta frasa berulang (trigram / 4-gram >= 2x)
  const repeatedPhraseList = repetition.repeatedPhrases.filter((p) => p.count >= 2);
  // Peta pembuka berulang (>= 2x)
  const repeatedStarterMap = new Map<string, number>(
    repetition.repeatedStarters.map((s) => [s.starter, s.count])
  );
  // Peta paragraf dengan kemiripan tinggi (>= 0.42)
  const highSimParagraphMap = new Map<number, { other: number; sim: number }>();
  for (const pair of similarity.highSimilarityPairs) {
    if (pair.similarity >= 0.42) {
      const pA = pair.paragraphA - 1;
      const pB = pair.paragraphB - 1;
      if (!highSimParagraphMap.has(pA) || highSimParagraphMap.get(pA)!.sim < pair.similarity) {
        highSimParagraphMap.set(pA, { other: pair.paragraphB, sim: pair.similarity });
      }
      if (!highSimParagraphMap.has(pB) || highSimParagraphMap.get(pB)!.sim < pair.similarity) {
        highSimParagraphMap.set(pB, { other: pair.paragraphA, sim: pair.similarity });
      }
    }
  }

  const allTransitions = [...INDONESIAN_TRANSITIONS, ...ENGLISH_TRANSITIONS];
  const repeatedWordSet = new Map<string, number>(
    repetition.repeatedContentWords.slice(0, 8).map((w) => [w.word, w.count])
  );

  return doc.sentences.map((sentence, idx) => {
    const reasons: string[] = [];
    const indicatorsUsed = new Set<string>();
    const recommendations: string[] = [];
    let patternScore = 0;

    const lowerSentence = sentence.text.toLowerCase();
    const normJoined = sentence.normalizedWords.join(' ');
    const wordCount = sentence.words.length;

    // 1. Cek pengulangan frasa N-Gram dalam kalimat ini
    const matchedPhrases = repeatedPhraseList.filter((p) => normJoined.includes(p.phrase));
    if (matchedPhrases.length > 0) {
      const topPhrase = matchedPhrases[0];
      patternScore += topPhrase.count >= 3 ? 34 : 24;
      reasons.push(
        `Mengandung frasa berulang "${topPhrase.phrase}" yang muncul ${topPhrase.count} kali dalam dokumen.`
      );
      indicatorsUsed.add('N-Gram & Repetition Analysis');
      recommendations.push(
        `Pertimbangkan memparafrasekan frasa "${topPhrase.phrase}" dengan padanan akademik agar tidak terkesan mekanis.`
      );
    }

    // 2. Cek keseragaman panjang kalimat beruntun (Burstiness lokal)
    if (inUniformRun[idx] && wordCount >= 10) {
      patternScore += 24;
      reasons.push(
        `Panjang kalimat (${wordCount} kata) berada dalam rangkaian ≥ 3 kalimat berturut-turut dengan panjang yang hampir seragam (rata-rata dokumen ${meanLen} kata).`
      );
      indicatorsUsed.add('Sentence Length & Burstiness');
      recommendations.push(
        'Variasikan struktur dan panjang kalimat di sekitar bagian ini (misalnya memadukan kalimat lugas pendek dengan kalimat majemuk).'
      );
    }

    // 3. Cek pembuka kalimat berulang atau kepadatan kata penghubung di awal kalimat
    const sLowerTrimmed = lowerSentence.replace(/^["“‘'(\s]+/, '');
    const matchedTransition = allTransitions.find(
      (t) =>
        sLowerTrimmed.startsWith(`${t} `) ||
        sLowerTrimmed.startsWith(`${t},`) ||
        sLowerTrimmed.startsWith(`${t};`)
    );
    if (matchedTransition && transitionWords.sentenceInitialRatio >= 0.2) {
      patternScore += transitionWords.per100Words >= 2.0 ? 24 : 16;
      reasons.push(
        `Diawali kata penghubung "${matchedTransition}" pada dokumen dengan proporsi pembuka transisi tinggi (${round2(transitionWords.sentenceInitialRatio * 100)}% kalimat). Catatan: kata penghubung sendiri bukan bukti AI.`
      );
      indicatorsUsed.add('Transition Word Analysis');
      recommendations.push(
        `Anda dapat menyambungkan gagasan secara implisit atau memindahkan posisi frasa "${matchedTransition}" ke tengah kalimat bila sesuai.`
      );
    }

    if (sentence.normalizedWords.length >= 2) {
      const starter = `${sentence.normalizedWords[0]} ${sentence.normalizedWords[1]}`;
      const starterCount = repeatedStarterMap.get(starter) ?? 0;
      if (starterCount >= 3) {
        patternScore += 22;
        reasons.push(
          `Pembuka kalimat "${starter}..." digunakan berulang kali (${starterCount} kalimat dalam dokumen).`
        );
        indicatorsUsed.add('Repetition Analysis');
        recommendations.push(
          `Ubah variasi subjek atau konstruksi pembuka kalimat "${starter}..." agar alur paragraf lebih dinamis.`
        );
      }
    }

    // 4. Cek kemiripan TF-IDF antarparagraf tinggi
    const simInfo = highSimParagraphMap.get(sentence.paragraphIndex);
    if (simInfo) {
      patternScore += simInfo.sim >= 0.58 ? 30 : 20;
      reasons.push(
        `Berada pada Paragraf ${sentence.paragraphIndex + 1} yang memiliki kemiripan kosakata TF-IDF tinggi (${round2(simInfo.sim * 100)}%) terhadap Paragraf ${simInfo.other}.`
      );
      indicatorsUsed.add('TF-IDF Cosine Similarity');
      recommendations.push(
        `Tinjau apakah gagasan pada Paragraf ${sentence.paragraphIndex + 1} mengulang informasi dari Paragraf ${simInfo.other}; padatkan atau tajamkan pembedaannya.`
      );
    }

    // 5. Cek pengulangan internal kata atau kalimat terlalu panjang
    const localFreq = new Map<string, number>();
    for (const w of sentence.normalizedWords) {
      if (w.length >= 4) localFreq.set(w, (localFreq.get(w) ?? 0) + 1);
    }
    const internalRepeat = Array.from(localFreq.entries()).find(([, c]) => c >= 3);
    if (internalRepeat) {
      patternScore += 20;
      reasons.push(
        `Kata "${internalRepeat[0]}" diulang ${internalRepeat[1]} kali di dalam satu kalimat yang sama.`
      );
      indicatorsUsed.add('Lexical Diversity & Repetition');
      recommendations.push(
        `Gunakan kata rujukan atau sinonim untuk mengurangi pengulangan kata "${internalRepeat[0]}" dalam satu kalimat.`
      );
    } else if (wordCount >= longSentenceThreshold) {
      patternScore += 18;
      reasons.push(
        `Kalimat cukup panjang (${wordCount} kata, melebihi ambang ${longSentenceThreshold} kata), berpotensi menurunkan kejelasan dan keterbacaan.`
      );
      indicatorsUsed.add('Sentence Length & Readability');
      recommendations.push(
        'Pertimbangkan memecah kalimat panjang ini menjadi dua kalimat yang lebih ringkas dan fokus.'
      );
    }

    // Bonus ringan jika memuat >= 2 kata yang sangat dominan berulang di seluruh dokumen
    const highFreqHits = sentence.normalizedWords.filter((w) => (repeatedWordSet.get(w) ?? 0) >= 6);
    const uniqueHighFreq = new Set(highFreqHits);
    if (uniqueHighFreq.size >= 3 && patternScore > 0) {
      patternScore += 10;
    }

    patternScore = clamp(Math.round(patternScore), 0, 100);

    let level: HighlightLevel = 'green';
    let findingType = 'Pola Penulisan Bervariasi / Normal';

    if (patternScore >= 55 || reasons.length >= 3) {
      level = 'red';
      findingType = 'Pola Penulisan Perlu Perhatian Lebih';
    } else if (patternScore >= 22 || reasons.length >= 1) {
      level = 'yellow';
      findingType = 'Pola Penulisan Perlu Ditinjau';
    }

    if (reasons.length === 0) {
      reasons.push(
        `Panjang kalimat (${wordCount} kata) dan pilihan kosakata tidak menunjukkan pengulangan frasa atau keseragaman ritme yang menonjol berdasarkan indikator lokal.`
      );
      indicatorsUsed.add('Sentence Length');
      indicatorsUsed.add('Lexical Diversity');
      recommendations.push(
        'Tidak diperlukan revisi pola signifikan pada kalimat ini; tetap pastikan ketepatan isi ilmiah dan kutipan.'
      );
    }

    return {
      id: sentence.id,
      paragraphIndex: sentence.paragraphIndex,
      text: sentence.text,
      wordCount,
      level,
      patternScore,
      findingType,
      reasons,
      indicatorsUsed: Array.from(indicatorsUsed),
      recommendation: recommendations[0],
    };
  });
}

// ============================================================================
// Ringkasan Temuan & Kesimpulan Pemeriksaan
// ============================================================================
export function buildFindingsAndConclusion(
  indicators: AnalysisResult['indicators'],
  scores: ScoreSummary,
  highlightCounts: { red: number; yellow: number; green: number },
  totalSentences: number
): { findings: FindingSummary[]; conclusion: string } {
  const findings: FindingSummary[] = [];
  const {
    sentenceLength,
    lexicalDiversity,
    repetition,
    burstiness,
    transitionWords,
    paragraphConsistency,
    readability,
    similarity,
    entropy,
  } = indicators;

  if (scores.uniformityScore >= 60 || burstiness.cv < 0.3) {
    findings.push({
      id: 'finding-uniformity',
      severity: scores.uniformityScore >= 72 ? 'high' : 'medium',
      title: 'Keseragaman Panjang & Ritme Kalimat Tinggi',
      indicator: 'Sentence Length & Burstiness',
      description: `Koefisien variasi panjang kalimat adalah ${sentenceLength.coefficientOfVariation} (rata-rata ${sentenceLength.mean} kata, SD ${sentenceLength.stdDev}) dengan rangkaian seragam terpanjang ${burstiness.longestUniformRun} kalimat.`,
      recommendation:
        'Selang-selingkan kalimat ringkas untuk penegasan inti dan kalimat kompleks untuk elaborasi argumentasi.',
    });
  }

  if (scores.phraseRepetitionScore >= 40 || repetition.repeatedPhrases.length >= 3) {
    const samplePhrases = repetition.repeatedPhrases
      .slice(0, 3)
      .map((p) => `"${p.phrase}" (${p.count}×)`)
      .join(', ');
    findings.push({
      id: 'finding-repetition',
      severity: scores.phraseRepetitionScore >= 65 ? 'high' : 'medium',
      title: 'Pengulangan Frasa & Pola N-Gram Terdeteksi',
      indicator: 'N-Gram & Repetition Analysis',
      description: samplePhrases
        ? `Ditemukan pengulangan frasa yang cukup menonjol, antara lain: ${samplePhrases}.`
        : `Skor pengulangan frasa mencapai ${scores.phraseRepetitionScore}/100 berdasarkan distribusi bigram dan trigram.`,
      recommendation:
        'Lakukan variasi diksi pada frasa yang berulang tanpa mengubah terminologi baku bidang ilmu.',
    });
  }

  if (transitionWords.per100Words >= 1.8 || transitionWords.sentenceInitialRatio >= 0.25) {
    findings.push({
      id: 'finding-transitions',
      severity: transitionWords.per100Words >= 2.8 ? 'high' : 'medium',
      title: 'Kepadatan Kata Penghubung Relatif Tinggi',
      indicator: 'Transition Word Analysis',
      description: `Terdapat ${transitionWords.totalCount} kemunculan kata penghubung (${transitionWords.per100Words} per 100 kata; ${round2(transitionWords.sentenceInitialRatio * 100)}% kalimat diawali transisi). Catatan: ini bukan bukti AI, melainkan indikator gaya kohesi.`,
      recommendation:
        'Pertahankan kata penghubung yang benar-benar menandai hubungan logis (sebab-akibat/kontras) dan kurangi transisi yang sekadar berfungsi sebagai pengisi.',
    });
  }

  if (similarity.highSimilarityPairs.length > 0) {
    const topPair = similarity.highSimilarityPairs[0];
    findings.push({
      id: 'finding-similarity',
      severity: topPair.similarity >= 0.55 ? 'high' : 'medium',
      title: 'Kemiripan Kosakata Antarparagraf Cukup Tinggi',
      indicator: 'TF-IDF & Cosine Similarity',
      description: `Ditemukan ${similarity.highSimilarityPairs.length} pasangan paragraf dengan kemiripan ≥ 35%, tertinggi antara Paragraf ${topPair.paragraphA} dan Paragraf ${topPair.paragraphB} (${round2(topPair.similarity * 100)}%).`,
      recommendation:
        'Periksa apakah terdapat pengulangan argumen antarparagraf; rangkum atau perjelas kontribusi unik masing-masing paragraf.',
    });
  }

  if (scores.lexicalDiversityScore < 50) {
    findings.push({
      id: 'finding-lexical',
      severity: scores.lexicalDiversityScore < 35 ? 'high' : 'medium',
      title: 'Keragaman Kosakata Cenderung Terbatas',
      indicator: 'Lexical Diversity & Shannon Entropy',
      description: `MATTR(50) sebesar ${lexicalDiversity.mattr}, TTR ${lexicalDiversity.ttr}, dan Shannon Entropy ${entropy.shannonWordEntropy} bit (ternormalisasi ${entropy.normalizedEntropy}).`,
      recommendation:
        'Perkaya variasi kosakata non-teknis dan hindari penggunaan kata kerja/kata sifat yang sama secara berulang.',
    });
  }

  if (paragraphConsistency.uniformityLevel === 'tinggi') {
    findings.push({
      id: 'finding-paragraph',
      severity: 'medium',
      title: 'Panjang & Pola Paragraf Sangat Seragam',
      indicator: 'Paragraph Consistency',
      description: `Koefisien variasi panjang paragraf rendah (${paragraphConsistency.cvWords}) dengan rata-rata ${paragraphConsistency.meanWords} kata per paragraf.`,
      recommendation:
        'Sesuaikan panjang paragraf dengan bobot gagasan utama masing-masing subbahasan agar struktur teks terasa lebih organik.',
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: 'finding-balanced',
      severity: 'info',
      title: 'Karakteristik Pola Penulisan Relatif Seimbang',
      indicator: 'Evaluasi Gabungan 10 Indikator',
      description: `Variasi panjang kalimat (CV ${sentenceLength.coefficientOfVariation}), keragaman kosakata (MATTR ${lexicalDiversity.mattr}), dan keterbacaan (${readability.category}) berada pada kisaran yang wajar untuk tulisan akademik.`,
      recommendation:
        'Tetap lakukan penyuntingan substansi, ketepatan metodologi, dan kelengkapan daftar pustaka secara mandiri.',
    });
  }

  const reviewedCount = highlightCounts.red + highlightCounts.yellow;
  const reviewedPct = totalSentences > 0 ? round2((reviewedCount / totalSentences) * 100) : 0;
  const aiPct = round2(scores.writingPatternIndex);
  const naturalPct = round2(Math.max(0, 100 - aiPct));

  let conclusion = '';
  if (scores.indexCategory === 'perhatian_lebih') {
    conclusion = `Berdasarkan evaluasi statistik lokal terhadap 10 indikator NLP, dokumen ini menunjukkan estimasi indikasi pola AI sebesar ${aiPct}% (variasi pola alami ${naturalPct}%, kategori: ${scores.indexLabel}). Pola keseragaman struktur, pengulangan frasa, atau ritme kalimat menonjol pada ${reviewedCount} dari ${totalSentences} kalimat (${reviewedPct}%). Disarankan melakukan peninjauan ulang gaya bahasa dan variasi struktur kalimat. Persentase ini merupakan estimasi statistik karakteristik pola tulisan, bukan bukti mutlak penggunaan AI.`;
  } else if (scores.indexCategory === 'tinjau_moderat') {
    conclusion = `Dokumen ini menunjukkan estimasi indikasi pola AI sebesar ${aiPct}% (variasi pola alami ${naturalPct}%, kategori: ${scores.indexLabel}). Secara umum struktur tulisan cukup teratur, namun terdapat ${reviewedCount} dari ${totalSentences} kalimat (${reviewedPct}%) yang memicu indikator keseragaman ritme, pengulangan frasa, atau kepadatan kata penghubung yang layak ditinjau. Persentase ini bersifat indikatif berbasis statistik lokal.`;
  } else {
    conclusion = `Dokumen ini menunjukkan estimasi indikasi pola AI rendah sebesar ${aiPct}% (variasi pola alami ${naturalPct}%, kategori: ${scores.indexLabel}). Variasi panjang kalimat (${scores.sentenceVariationScore}%), keragaman kosakata (${scores.lexicalDiversityScore}%), dan distribusi entropi menunjukkan pola penulisan yang relatif bervariasi dengan hanya ${reviewedCount} dari ${totalSentences} kalimat (${reviewedPct}%) yang perlu ditinjau minor.`;
  }

  return { findings, conclusion };
}
