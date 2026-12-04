import { describe, expect, it } from 'vitest';
import { analyzeDocument } from '../analyzer';
import { analyzeReferences } from '../referenceAnalyzer';

describe('Analisis Penulisan 10 Aspek & Pemeriksaan Referensi', () => {
  it('mendeteksi kesalahan spasi, tanda baca, kalimat panjang/pendek, dan variasi istilah', () => {
    const sampleWithIssues = `Penelitian ini  mengkaji penerapan metoda dan metode pembelajaran baru ,serta dampaknya terhadap efektivitas dan efektifitas belajar mahasiswa di lingkungan perguruan tinggi negeri dan swasta yang memiliki beragam latar belakang disiplin ilmu serta infrastruktur pendukung digital yang sangat bervariasi dari satu wilayah ke wilayah lainnya di seluruh Indonesia (lihat Tabel 1.

Singkat saja.

Selain itu, dalam konteks ini hasil analisa dan analisis menunjukkan peningkatan yang signifikan!! Oleh karena itu, dengan demikian evaluasi dilakukan secara berkala agar supaya capaian tetap konsisten.

Secara keseluruhan, hasil observasi membuktikan bahwa peningkatan kualitas pembelajaran membutuhkan kolaborasi dosen dan mahasiswa secara berkelanjutan.`;

    const res = analyzeDocument({
      text: sampleWithIssues,
      documentName: 'uji_penulisan.txt',
      sourceType: 'paste',
      fileSizeBytes: sampleWithIssues.length,
    });

    const categories = new Set(res.writingAnalysis.issues.map((i) => i.category));
    expect(res.writingAnalysis.categorySummaries).toHaveLength(10);
    expect(categories.has('spacing_error')).toBe(true);
    expect(categories.has('punctuation_error')).toBe(true);
    expect(categories.has('long_sentence')).toBe(true);
    expect(categories.has('short_sentence')).toBe(true);
    expect(categories.has('term_consistency')).toBe(true);
    expect(categories.has('sentence_effectiveness')).toBe(true);
  });

  it('mengklasifikasikan gaya APA, IEEE, DOI, URL, duplikat, dan referensi kurang lengkap', () => {
    const refText = `Pendahuluan singkat mengenai sitasi (Rahman, 2023) dan [1].

Daftar Pustaka

Rahman, A. (2023). Kajian literasi digital mahasiswa. Jurnal Pendidikan, 8(2), 12-25. https://doi.org/10.5555/jp.2023.8212

Rahman, A. (2023). Kajian literasi digital mahasiswa. Jurnal Pendidikan, 8(2), 12-25. https://doi.org/10.5555/jp.2023.8212

[1] B. Santoso, "Model evaluasi kurikulum," Prosiding Nasional, pp. 40-48, 2022. https://example.edu/prosiding

Putra, D. Artikel tanpa tahun dan penerbit.`;

    const refRes = analyzeReferences(refText);
    expect(refRes.bibliographyDetected).toBe(true);
    expect(refRes.sectionHeading).toBe('Daftar Pustaka');
    expect(refRes.totalEntries).toBe(4);
    expect(refRes.duplicateCount).toBe(1);
    expect(refRes.incompleteCount).toBeGreaterThanOrEqual(1);
    expect(refRes.uniqueDois).toContain('10.5555/jp.2023.8212');
    expect(refRes.uniqueUrls.some((u) => u.includes('example.edu/prosiding'))).toBe(true);
    expect(refRes.styleDistribution.some((s) => s.style === 'APA')).toBe(true);
    expect(refRes.styleDistribution.some((s) => s.style === 'IEEE')).toBe(true);
    expect(refRes.inTextCitationCount).toBeGreaterThanOrEqual(2);
    expect(refRes.verificationNotice).toContain('TIDAK terhubung ke database eksternal');
  });
});
