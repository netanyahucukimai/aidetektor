import { describe, expect, it } from 'vitest';
import { SAMPLE_DOCUMENTS } from '../../data/sampleDocuments';
import { analyzeDocument } from '../analyzer';

describe('Academic AI Detector — Mesin Analisis Lokal', () => {
  it('bersifat 100% deterministik (tanpa Math.random) untuk input identik', () => {
    const sample = SAMPLE_DOCUMENTS[0];
    const runA = analyzeDocument({
      text: sample.text,
      documentName: sample.documentName,
      sourceType: 'paste',
      fileSizeBytes: sample.text.length,
    });
    const runB = analyzeDocument({
      text: sample.text,
      documentName: sample.documentName,
      sourceType: 'paste',
      fileSizeBytes: sample.text.length,
    });

    expect(runA.status).toBe('ok');
    expect(runA.scores).toEqual(runB.scores);
    expect(runA.indicators).toEqual(runB.indicators);
    expect(runA.highlightCounts).toEqual(runB.highlightCounts);
  });

  it('mengembalikan status insufficient_data untuk dokumen kosong dan dokumen terlalu pendek', () => {
    const emptyRes = analyzeDocument({
      text: '   ',
      documentName: 'kosong.txt',
      sourceType: 'txt',
      fileSizeBytes: 0,
    });
    expect(emptyRes.status).toBe('insufficient_data');
    expect(emptyRes.metadata.wordCount).toBe(0);

    const shortRes = analyzeDocument({
      text: 'Penelitian ini membahas efektivitas pembelajaran daring di perguruan tinggi. Hasil awal cukup positif.',
      documentName: 'pendek.txt',
      sourceType: 'paste',
      fileSizeBytes: 100,
    });
    expect(shortRes.status).toBe('insufficient_data');
    expect(shortRes.insufficientReason).toContain('Data tidak mencukupi');
    expect(shortRes.scores.writingPatternIndex).toBe(0);
  });

  it('membedakan secara statistik antara teks Indonesia bervariasi dan teks berpola seragam/repetitif', () => {
    const varied = analyzeDocument({
      text: SAMPLE_DOCUMENTS[0].text,
      documentName: SAMPLE_DOCUMENTS[0].documentName,
      sourceType: 'paste',
      fileSizeBytes: SAMPLE_DOCUMENTS[0].text.length,
    });

    const uniform = analyzeDocument({
      text: SAMPLE_DOCUMENTS[1].text,
      documentName: SAMPLE_DOCUMENTS[1].documentName,
      sourceType: 'paste',
      fileSizeBytes: SAMPLE_DOCUMENTS[1].text.length,
    });

    expect(varied.metadata.language).toBe('id');
    expect(uniform.metadata.language).toBe('id');
    expect(uniform.scores.writingPatternIndex).toBeGreaterThan(
      varied.scores.writingPatternIndex
    );
    expect(uniform.scores.phraseRepetitionScore).toBeGreaterThan(
      varied.scores.phraseRepetitionScore
    );
    expect(uniform.indicators.transitionWords.totalCount).toBeGreaterThan(
      varied.indicators.transitionWords.totalCount
    );
    expect(uniform.highlightCounts.red + uniform.highlightCounts.yellow).toBeGreaterThan(0);
  });

  it('mendeteksi bahasa Inggris dan menggunakan rumus Flesch Reading Ease Bahasa Inggris', () => {
    const enSample = SAMPLE_DOCUMENTS[2];
    const res = analyzeDocument({
      text: enSample.text,
      documentName: enSample.documentName,
      sourceType: 'paste',
      fileSizeBytes: enSample.text.length,
    });

    expect(res.status).toBe('ok');
    expect(res.metadata.language).toBe('en');
    expect(res.indicators.readability.methodName).toContain('Bahasa Inggris');
    expect(res.indicators.entropy.shannonWordEntropy).toBeGreaterThan(4);
    expect(res.indicators.entropy.note).toContain('TIDAK mengklaim perhitungan perplexity');
  });

  it('menjalankan analisis penulisan akademik dan pemeriksaan referensi secara akurat', () => {
    const uniformSample = SAMPLE_DOCUMENTS[1];
    const res = analyzeDocument({
      text: uniformSample.text,
      documentName: uniformSample.documentName,
      sourceType: 'paste',
      fileSizeBytes: uniformSample.text.length,
    });

    // Analisis penulisan harus mendeteksi pleonasme ("agar supaya") dan istilah tidak baku ("analisa", "praktek")
    expect(
      res.writingAnalysis.issues.some((i) => i.category === 'sentence_effectiveness')
    ).toBe(true);
    expect(
      res.writingAnalysis.issues.some((i) => i.category === 'term_consistency')
    ).toBe(true);

    // Pemeriksaan referensi harus mendeteksi daftar pustaka, DOI, URL, duplikat, dan entri kurang lengkap
    expect(res.referenceAnalysis.bibliographyDetected).toBe(true);
    expect(res.referenceAnalysis.totalEntries).toBeGreaterThanOrEqual(4);
    expect(res.referenceAnalysis.duplicateCount).toBeGreaterThanOrEqual(1);
    expect(res.referenceAnalysis.incompleteCount).toBeGreaterThanOrEqual(1);
    expect(res.referenceAnalysis.uniqueDois.length).toBeGreaterThanOrEqual(1);
    expect(res.referenceAnalysis.uniqueUrls.length).toBeGreaterThanOrEqual(1);
  });

  it('menangani dokumen panjang (> 1.000 kata) dengan cepat dan tetap menjaga modul ML lokal nonaktif', () => {
    const longText = Array.from({ length: 6 }, (_, i) => {
      const base = SAMPLE_DOCUMENTS[i % 2].text.split('Daftar Pustaka')[0].trim();
      return `Bagian Penelitian ${i + 1}.\n\n${base}`;
    }).join('\n\n');

    const res = analyzeDocument({
      text: longText,
      documentName: 'naskah_panjang.docx',
      sourceType: 'docx',
      fileSizeBytes: longText.length,
    });

    expect(res.status).toBe('ok');
    expect(res.metadata.wordCount).toBeGreaterThan(1000);
    expect(res.metadata.durationMs).toBeLessThan(2000);
    expect(res.indicators.similarity.highSimilarityPairs.length).toBeGreaterThan(0);
    expect(res.mlHookStatus.enabled).toBe(false);
    expect(res.mlHookStatus.runtimeTargets).toContain('onnxruntime-web');
    expect(res.mlHookStatus.runtimeTargets).toContain('transformers.js');
  });
});
