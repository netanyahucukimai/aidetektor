import type {
  AnalysisResult,
  DetectedLanguage,
  WritingAnalysisResult,
  WritingCategoryKey,
  WritingCategorySummary,
  WritingIssue,
} from '../types/analysis';
import {
  ENGLISH_TRANSITIONS,
  ID_TERM_VARIANT_GROUPS,
  INDONESIAN_TRANSITIONS,
  WORDY_PHRASES_EN,
  WORDY_PHRASES_ID,
} from './lexicons';
import { round2 } from './indicators';
import type { ParsedDocument } from './tokenizer';

const CATEGORY_LABELS: Record<WritingCategoryKey, string> = {
  word_repetition: 'Pengulangan Kata',
  long_sentence: 'Kalimat Terlalu Panjang',
  short_sentence: 'Kalimat Terlalu Pendek',
  excessive_transition: 'Penggunaan Kata Penghubung Berlebihan',
  term_consistency: 'Konsistensi Istilah',
  paragraph_uniformity: 'Keseragaman Paragraf',
  sentence_effectiveness: 'Efektivitas Kalimat',
  idea_repetition: 'Pengulangan Gagasan',
  spacing_error: 'Kesalahan Spasi',
  punctuation_error: 'Penggunaan Tanda Baca',
};

function excerptText(text: string, maxLen = 150): string {
  const clean = text.trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen)}…` : clean;
}

/**
 * Evaluasi 10 aspek penulisan akademik secara lokal dan edukatif tanpa mengubah substansi dokumen.
 */
export function analyzeAcademicWriting(
  doc: ParsedDocument,
  rawText: string,
  language: DetectedLanguage,
  indicators: AnalysisResult['indicators'],
  options?: { longSentenceThreshold?: number; shortSentenceThreshold?: number }
): WritingAnalysisResult {
  const longLimit = options?.longSentenceThreshold ?? 35;
  const shortLimit = options?.shortSentenceThreshold ?? 5;
  const issues: WritingIssue[] = [];
  let issueCounter = 1;

  const pushIssue = (
    category: WritingCategoryKey,
    severity: 'high' | 'medium' | 'low',
    location: string,
    excerpt: string,
    explanation: string,
    recommendation: string
  ) => {
    issues.push({
      id: `wi-${issueCounter++}`,
      category,
      categoryLabel: CATEGORY_LABELS[category],
      severity,
      location,
      excerpt: excerptText(excerpt),
      explanation,
      recommendation,
    });
  };

  // 1. Pengulangan Kata (overused content words & pengulangan langsung kata berdekatan)
  for (const item of indicators.repetition.repeatedContentWords.slice(0, 6)) {
    if (item.percentage >= 1.6 && item.count >= 4) {
      pushIssue(
        'word_repetition',
        item.percentage >= 2.8 ? 'high' : 'medium',
        'Seluruh Dokumen',
        `Kata "${item.word}" muncul ${item.count} kali (${item.percentage}% dari total kata)`,
        `Kata isi "${item.word}" digunakan sangat sering sepanjang naskah sehingga dapat mengurangi variasi diksi.`,
        `Jika "${item.word}" bukan istilah teknis kunci yang wajib dipertahankan, pertimbangkan menggunakan sinonim atau kata ganti rujukan pada sebagian kemunculan.`
      );
    }
  }
  for (const s of doc.sentences) {
    const dupAdjacent = s.text.match(/\b([\p{L}]{3,})\s+\1\b/giu);
    if (dupAdjacent) {
      pushIssue(
        'word_repetition',
        'medium',
        `Paragraf ${s.paragraphIndex + 1}, Kalimat ${s.id + 1}`,
        s.text,
        `Ditemukan kata ganda berurutan ("${dupAdjacent[0]}") dalam satu kalimat.`,
        'Periksa apakah pengulangan kata berurutan merupakan kesalahan pengetikan, dan hapus kata yang berlebihan bila tidak bermakna reduplikasi.'
      );
    }
  }

  // 2. Kalimat Terlalu Panjang
  for (const s of doc.sentences) {
    if (s.words.length > longLimit) {
      pushIssue(
        'long_sentence',
        s.words.length >= longLimit + 15 ? 'high' : 'medium',
        `Paragraf ${s.paragraphIndex + 1}, Kalimat ${s.id + 1}`,
        s.text,
        `Kalimat ini terdiri atas ${s.words.length} kata (melebihi batas efektif ${longLimit} kata). Kalimat yang terlalu panjang berisiko mengaburkan hubungan subjek-predikat.`,
        'Pecah kalimat menjadi dua kalimat yang masing-masing fokus pada satu gagasan utama tanpa menghilangkan informasi ilmiahnya.'
      );
    }
  }

  // Identifikasi indeks paragraf awal Daftar Pustaka / References agar entri bibliografi tidak memicu false positive kalimat pendek/tanda baca
  const bibStartParagraphIdx = doc.paragraphs.findIndex((p) =>
    /^(?:\d+(?:\.\d+)*\.?\s*)?(?:daftar\s+pustaka|daftar\s+referensi|daftar\s+rujukan|referensi|kepustakaan|references|bibliography|works\s+cited)\s*:?$/i.test(
      p.trim()
    )
  );
  const isInBibliography = (paragraphIndex: number): boolean =>
    bibStartParagraphIdx >= 0 && paragraphIndex >= bibStartParagraphIdx;

  // 3. Kalimat Terlalu Pendek (di luar heading, judul, & daftar pustaka)
  for (const s of doc.sentences) {
    if (isInBibliography(s.paragraphIndex)) continue;
    const endsWithPunct = /[.!?]$/.test(s.text.trim());
    const pSentencesCount = doc.sentences.filter((x) => x.paragraphIndex === s.paragraphIndex).length;
    if (s.words.length <= shortLimit && s.words.length >= 1 && (endsWithPunct || pSentencesCount >= 2)) {
      // Abaikan pola penomoran bab seperti "BAB I" atau "1. Pendahuluan"
      if (/^(?:bab\s+[ivx\d]+|\d+(?:\.\d+)*\.?\s+[A-Za-z])/i.test(s.text.trim())) continue;
      pushIssue(
        'short_sentence',
        'low',
        `Paragraf ${s.paragraphIndex + 1}, Kalimat ${s.id + 1}`,
        s.text,
        `Kalimat sangat singkat (${s.words.length} kata, di bawah ${shortLimit + 1} kata). Jika terlalu sering muncul, kalimat sangat pendek dapat membuat alur akademik terasa terputus.`,
        'Pastikan kalimat memiliki subjek dan predikat lengkap, atau gabungkan dengan kalimat tetangga apabila merupakan anak kalimat yang terpotong.'
      );
    }
  }

  // 4. Penggunaan Kata Penghubung Berlebihan
  if (indicators.transitionWords.per100Words >= 2.0) {
    const topTransitions = indicators.transitionWords.items
      .slice(0, 4)
      .map((t) => `"${t.phrase}" (${t.count}×)`)
      .join(', ');
    pushIssue(
      'excessive_transition',
      indicators.transitionWords.per100Words >= 3.0 ? 'high' : 'medium',
      'Seluruh Dokumen',
      `Total ${indicators.transitionWords.totalCount} transisi (${indicators.transitionWords.per100Words} per 100 kata): ${topTransitions}`,
      'Kepadatan kata penghubung relatif tinggi. Meskipun sah secara tata bahasa dan bukan bukti AI, terlalu banyak transisi eksplisit dapat membuat narasi terasa mekanis.',
      'Gunakan kata penghubung hanya saat menandai pergeseran logika yang jelas; bangun kohesi alami melalui keterkaitan topik antarkalimat.'
    );
  }
  const allTransitions = [...INDONESIAN_TRANSITIONS, ...ENGLISH_TRANSITIONS];
  doc.paragraphs.forEach((pText, pIdx) => {
    const lowerP = pText.toLowerCase();
    let countInPara = 0;
    for (const t of allTransitions) {
      const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = lowerP.match(new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, 'giu'));
      if (m) countInPara += m.length;
    }
    if (countInPara >= 3) {
      pushIssue(
        'excessive_transition',
        'medium',
        `Paragraf ${pIdx + 1}`,
        pText,
        `Paragraf ${pIdx + 1} memuat ${countInPara} frasa penghubung akademik sekaligus.`,
        'Kurangi sebagian frasa penghubung dalam satu paragraf agar transisi gagasan lebih ringkas dan mengalir alami.'
      );
    }
  });

  // 5. Konsistensi Istilah (baku vs tidak baku, variasi ejaan/kapitalisasi istilah yang sama)
  const wordSet = new Set(doc.allNormalizedWords);
  for (const group of ID_TERM_VARIANT_GROUPS) {
    const present = group.variants.filter((v) => wordSet.has(v));
    if (present.length >= 2) {
      pushIssue(
        'term_consistency',
        'medium',
        'Seluruh Dokumen',
        `Ditemukan variasi istilah: ${present.map((v) => `"${v}"`).join(' dan ')}`,
        `Naskah mencampur bentuk istilah ${present.join(' / ')}. Inkonsistensi terminologi menurunkan kerapian naskah akademik.`,
        `Seragamkan penggunaan istilah sesuai KBBI/pedoman gaya selingkung; bentuk baku yang disarankan adalah "${group.canonical}".`
      );
    } else if (present.length === 1 && present[0] !== group.canonical && language !== 'en') {
      pushIssue(
        'term_consistency',
        'low',
        'Seluruh Dokumen',
        `Ditemukan bentuk tidak baku "${present[0]}"`,
        `Istilah "${present[0]}" umumnya memiliki bentuk baku "${group.canonical}" menurut KBBI.`,
        `Pertimbangkan mengganti "${present[0]}" menjadi "${group.canonical}" secara konsisten di seluruh dokumen.`
      );
    }
  }

  // Cek inkonsistensi istilah dengan/tanpa tanda hubung (mis. "e-learning" vs "elearning", "pra-tes" vs "prates")
  const hyphenMap = new Map<string, Set<string>>();
  for (const rawWord of doc.allWords) {
    const clean = rawWord.toLowerCase();
    if (clean.length >= 5) {
      const stripped = clean.replace(/-/g, '');
      if (!hyphenMap.has(stripped)) hyphenMap.set(stripped, new Set());
      hyphenMap.get(stripped)!.add(clean);
    }
  }
  for (const variants of hyphenMap.values()) {
    if (variants.size >= 2) {
      const arr = Array.from(variants);
      if (arr.some((v) => v.includes('-')) && arr.some((v) => !v.includes('-'))) {
        pushIssue(
          'term_consistency',
          'low',
          'Seluruh Dokumen',
          `Variasi penulisan tanda hubung: ${arr.join(' vs ')}`,
          `Istilah yang sama ditulis dalam dua bentuk berbeda (${arr.join(' dan ')}).`,
          'Pilih satu bentuk penulisan yang sesuai kaidah ejaan dan terapkan secara seragam di seluruh naskah.'
        );
      }
    }
  }

  // 6. Keseragaman Paragraf
  const pMetrics = indicators.paragraphConsistency;
  if (doc.paragraphs.length >= 3) {
    if (pMetrics.uniformityLevel === 'tinggi') {
      pushIssue(
        'paragraph_uniformity',
        'medium',
        'Struktur Paragraf',
        `Rata-rata ${pMetrics.meanWords} kata/paragraf (SD ${pMetrics.stdDevWords}, CV ${pMetrics.cvWords})`,
        'Panjang dan pola pembukaan antarparagraf sangat seragam sehingga irama bacaan terkesan terlalu simetris.',
        'Sesuaikan proporsi panjang tiap paragraf berdasarkan kompleksitas data atau argumen yang dibahas.'
      );
    }
    doc.paragraphs.forEach((pText, pIdx) => {
      const wc = pMetrics.wordCounts[pIdx] ?? 0;
      const sc = pMetrics.sentenceCounts[pIdx] ?? 0;
      if (wc > 220) {
        pushIssue(
          'paragraph_uniformity',
          'medium',
          `Paragraf ${pIdx + 1}`,
          pText,
          `Paragraf ini sangat panjang (${wc} kata, ${sc} kalimat) sehingga berpotensi menyulitkan pembaca memindai ide pokok.`,
          'Pertimbangkan membagi paragraf panjang ini menjadi dua paragraf yang masing-masing membahas satu sub-ide yang kohesif.'
        );
      }
    });
  }

  // 7. Efektivitas Kalimat (pleonasme / frasa bertele-tele & klausa bertumpuk banyak koma)
  const wordyList =
    language === 'en'
      ? WORDY_PHRASES_EN
      : language === 'id'
        ? WORDY_PHRASES_ID
        : [...WORDY_PHRASES_ID, ...WORDY_PHRASES_EN];

  for (const s of doc.sentences) {
    for (const rule of wordyList) {
      if (rule.pattern.test(s.text)) {
        rule.pattern.lastIndex = 0;
        pushIssue(
          'sentence_effectiveness',
          'medium',
          `Paragraf ${s.paragraphIndex + 1}, Kalimat ${s.id + 1}`,
          s.text,
          `Mengandung ungkapan kurang efektif atau pleonastis ("${rule.phrase}").`,
          rule.suggestion
        );
      }
    }
    const commaCount = (s.text.match(/,/g) ?? []).length;
    if (commaCount >= 5 && s.words.length >= 28) {
      pushIssue(
        'sentence_effectiveness',
        'low',
        `Paragraf ${s.paragraphIndex + 1}, Kalimat ${s.id + 1}`,
        s.text,
        `Kalimat memuat ${commaCount} tanda koma dalam ${s.words.length} kata, menandakan penumpukan anak kalimat yang padat.`,
        'Sederhanakan klausa bertingkat atau ubah rincian panjang menjadi kalimat terpisah/poin terstruktur bila sesuai.'
      );
    }
  }

  // 8. Pengulangan Gagasan (dari TF-IDF Cosine Similarity antarparagraf)
  for (const pair of indicators.similarity.highSimilarityPairs.slice(0, 5)) {
    if (pair.similarity >= 0.4) {
      pushIssue(
        'idea_repetition',
        pair.similarity >= 0.6 ? 'high' : 'medium',
        `Paragraf ${pair.paragraphA} & Paragraf ${pair.paragraphB}`,
        `Kemiripan TF-IDF ${round2(pair.similarity * 100)}% — Istilah bersama: ${pair.sharedTerms.join(', ')}`,
        `Paragraf ${pair.paragraphA} dan Paragraf ${pair.paragraphB} menunjukkan tumpang tindih kosakata bermakna yang tinggi, yang sering mengindikasikan pengulangan gagasan serupa.`,
        'Bandingkan kedua paragraf; pertahankan fokus unik tiap paragraf atau gabungkan poin yang berulang agar argumen lebih tajam.'
      );
    }
  }

  // 9. Kesalahan Spasi (spasi ganda, spasi sebelum tanda baca, tidak ada spasi sesudah koma/titik)
  const rawLines = rawText.replace(/\r\n/g, '\n').split('\n');
  let spacingHits = 0;
  rawLines.forEach((line, lineIdx) => {
    if (spacingHits >= 8) return;
    if (/ {2,}/.test(line.trim())) {
      spacingHits++;
      pushIssue(
        'spacing_error',
        'low',
        `Baris ${lineIdx + 1}`,
        line,
        'Ditemukan spasi ganda (dua spasi atau lebih berturut-turut) di dalam teks.',
        'Ganti spasi ganda menjadi satu spasi tunggal agar tata letak naskah rapi.'
      );
    }
    const spaceBeforePunct = line.match(/\s+([,.;:!?])/);
    if (spaceBeforePunct) {
      spacingHits++;
      pushIssue(
        'spacing_error',
        'low',
        `Baris ${lineIdx + 1}`,
        line,
        `Terdapat spasi berlebih sebelum tanda baca "${spaceBeforePunct[1]}".`,
        `Hapus spasi sebelum tanda baca "${spaceBeforePunct[1]}" sesuai kaidah tata tulis.`
      );
    }
    const missingSpaceAfterComma = line.match(/,([A-Za-zÀ-ÿ])/);
    if (missingSpaceAfterComma && !/\d,\d/.test(line)) {
      spacingHits++;
      pushIssue(
        'spacing_error',
        'low',
        `Baris ${lineIdx + 1}`,
        line,
        `Ditemukan tanda koma yang langsung diikuti huruf "${missingSpaceAfterComma[1]}" tanpa spasi.`,
        'Tambahkan satu spasi setelah tanda koma.'
      );
    }
  });

  // 10. Penggunaan Tanda Baca (tanda baca ganda, kurung/kutip tidak berpasangan, paragraf tanpa tanda baca akhir)
  let punctHits = 0;
  doc.paragraphs.forEach((pText, pIdx) => {
    if (punctHits >= 8 || isInBibliography(pIdx)) return;
    const doublePunct = pText.match(/([,;:!?])\1+|(\.{2}(?!\.))|(\.{4,})/);
    if (doublePunct) {
      punctHits++;
      pushIssue(
        'punctuation_error',
        'medium',
        `Paragraf ${pIdx + 1}`,
        pText,
        `Ditemukan tanda baca ganda/tidak standar ("${doublePunct[0]}").`,
        'Gunakan satu tanda baca yang tepat (atau elipsis baku tiga titik "...") sesuai kaidah EYD/gaya akademik.'
      );
    }

    const openParen = (pText.match(/\(/g) ?? []).length;
    const closeParen = (pText.match(/\)/g) ?? []).length;
    if (openParen !== closeParen) {
      punctHits++;
      pushIssue(
        'punctuation_error',
        'medium',
        `Paragraf ${pIdx + 1}`,
        pText,
        `Jumlah tanda kurung buka (${openParen}) dan kurung tutup (${closeParen}) tidak seimbang pada paragraf ini.`,
        'Periksa dan lengkapi pasangan tanda kurung yang belum tertutup atau berlebih.'
      );
    }

    const straightQuotes = (pText.match(/"/g) ?? []).length;
    if (straightQuotes % 2 !== 0) {
      punctHits++;
      pushIssue(
        'punctuation_error',
        'low',
        `Paragraf ${pIdx + 1}`,
        pText,
        `Jumlah tanda kutip ganda (") berjumlah ganjil (${straightQuotes}), menandakan ada kutipan yang belum ditutup.`,
        'Pastikan setiap tanda kutip pembuka memiliki pasangan tanda kutip penutup.'
      );
    }

    const wordsInP = pText.trim().split(/\s+/).length;
    if (wordsInP >= 12 && !/[.!?:"”’)\]]$/.test(pText.trim())) {
      punctHits++;
      pushIssue(
        'punctuation_error',
        'low',
        `Paragraf ${pIdx + 1}`,
        pText,
        'Paragraf panjang ini tidak diakhiri dengan tanda baca akhir kalimat (titik, tanda tanya, atau tanda seru).',
        'Tambahkan tanda titik di akhir kalimat terakhir paragraf.'
      );
    }
  });

  // Ringkasan per kategori (seluruh 10 kategori selalu tampil jelas)
  const allCategories: WritingCategoryKey[] = [
    'word_repetition',
    'long_sentence',
    'short_sentence',
    'excessive_transition',
    'term_consistency',
    'paragraph_uniformity',
    'sentence_effectiveness',
    'idea_repetition',
    'spacing_error',
    'punctuation_error',
  ];

  const categorySummaries: WritingCategorySummary[] = allCategories.map((cat) => {
    const catIssues = issues.filter((i) => i.category === cat);
    const hasHigh = catIssues.some((i) => i.severity === 'high');
    let status: 'baik' | 'perlu_tinjau' | 'perhatian' = 'baik';
    if (hasHigh || catIssues.length >= 4) status = 'perhatian';
    else if (catIssues.length >= 1) status = 'perlu_tinjau';

    const summary =
      catIssues.length === 0
        ? 'Tidak ditemukan kendala signifikan pada aspek ini.'
        : `Ditemukan ${catIssues.length} catatan yang dapat diperbaiki untuk meningkatkan kualitas tulisan.`;

    return {
      category: cat,
      label: CATEGORY_LABELS[cat],
      count: catIssues.length,
      status,
      summary,
    };
  });

  const generalRecommendations: string[] = [];
  if (issues.some((i) => i.category === 'long_sentence' || i.category === 'sentence_effectiveness')) {
    generalRecommendations.push(
      'Prioritaskan penyederhanaan kalimat di atas 35 kata dan ungkapan pleonastis agar argumentasi akademik lebih tajam dan mudah dipahami.'
    );
  }
  if (issues.some((i) => i.category === 'word_repetition' || i.category === 'idea_repetition')) {
    generalRecommendations.push(
      'Tinjau bagian yang memiliki pengulangan kata atau kemiripan antarparagraf tinggi; pastikan tiap paragraf membawa kontribusi gagasan baru.'
    );
  }
  if (issues.some((i) => i.category === 'term_consistency')) {
    generalRecommendations.push(
      'Buat daftar istilah kunci (glosarium kecil pribadi) agar ejaan baku KBBI dan tanda hubung konsisten dari pendahuluan hingga kesimpulan.'
    );
  }
  if (issues.some((i) => i.category === 'spacing_error' || i.category === 'punctuation_error')) {
    generalRecommendations.push(
      'Lakukan pemeriksaan akhir tata tulis (spasi ganda, spasi sebelum tanda baca, pasangan tanda kurung/kutip) sebelum pengumpulan naskah.'
    );
  }
  if (generalRecommendations.length === 0) {
    generalRecommendations.push(
      'Kualitas mekanik dan struktur penulisan akademik pada naskah ini tergolong baik. Fokuskan revisi berikutnya pada kedalaman argumen, kebaruan data, dan ketepatan sitasi.'
    );
  }

  return {
    totalIssues: issues.length,
    categorySummaries,
    issues: issues.slice(0, 60),
    generalRecommendations,
  };
}
