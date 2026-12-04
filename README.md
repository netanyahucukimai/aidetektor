# Academic AI Detector

**Academic AI Detector** adalah aplikasi web profesional berbasis browser untuk menganalisis pola penulisan, statistik kebahasaan, kualitas penulisan akademik, dan konsistensi daftar pustaka dokumen berbahasa **Indonesia** dan **Inggris**.

Seluruh pemrosesan teks, ekstraksi dokumen, perhitungan NLP, visualisasi grafik, hingga ekspor laporan dijalankan **100% lokal di browser** tanpa API berbayar, tanpa API Key, tanpa server eksternal, tanpa login, tanpa database, dan tanpa batas jumlah pemeriksaan.

---

## Disclaimer Metodologi

> Website ini menggunakan analisis statistik dan pola bahasa untuk membantu mengevaluasi kualitas serta karakteristik penulisan. Hasil pemeriksaan bukan bukti mutlak penggunaan Artificial Intelligence dan tidak setara dengan hasil resmi Turnitin, GPTZero, atau Copyleaks.

---

## Fitur Utama

1. **Input Dokumen Fleksibel (Lokal di Browser)**
   - **Tempel Teks** langsung + tombol tempel clipboard & contoh dokumen uji cepat (Indonesia & Inggris).
   - **Upload Dokumen** (*drag-and-drop*) mendukung format `.docx` (Mammoth.js), `.pdf` (PDF.js dengan worker lokal), dan `.txt`.
   - Preview statistik real-time: jumlah kata, karakter, kalimat, paragraf, ukuran file, dan deteksi bahasa otomatis.
   - Deteksi otomatis PDF hasil pindaian (scan/gambar) tanpa lapisan teks dengan pemberitahuan kebutuhan **OCR**.

2. **Mesin Analisis NLP & Statistik Lokal (10 Indikator + Web Worker)**
   - **A. Sentence Length Analysis**: rata-rata, median, min/maks, standar deviasi, koefisien variasi (CV), distribusi rentang panjang kalimat.
   - **B. Lexical Diversity**: TTR, MATTR (jendela 50 kata, tahan variasi panjang teks), MTLD, Root TTR (Guiraud's R), Hapax Ratio.
   - **C. Repetition Analysis**: pengulangan kata isi, frasa 3–4 kata, dan pembuka kalimat.
   - **D. Burstiness Analysis**: parameter Goh-Barabási, selisih panjang antarkalimat berurutan, dan rangkaian kalimat seragam.
   - **E. Transition Word Analysis**: frekuensi kata penghubung akademik Indonesia & Inggris (disertai catatan eksplisit bahwa kata penghubung bukan bukti AI).
   - **F. N-Gram Analysis**: ekstraksi dan rasio pengulangan unigram, bigram, dan trigram.
   - **G. Paragraph Consistency**: keseragaman panjang dan pola pembukaan antarparagraf.
   - **H. Readability Analysis**: Flesch Reading Ease & Grade Level untuk Bahasa Inggris, serta adaptasi Flesch terkalibrasi morfologi suku kata untuk Bahasa Indonesia.
   - **I. Text Similarity**: TF-IDF + Cosine Similarity berpasangan antarparagraf dalam dokumen yang sama.
   - **J. Shannon Entropy Analysis**: entropi kata, entropi ternormalisasi, dan entropi karakter (tanpa klaim perplexity palsu karena tidak menjalankan model bahasa neural).

3. **Sistem Penilaian Transparan & Highlight Teks Interaktif**
   - 100% deterministik (tanpa `Math.random`, tanpa skor acak, tanpa persentase AI palsu).
   - Status **Data Tidak Mencukupi** otomatis untuk dokumen terlalu pendek (< 50 kata atau < 3 kalimat).
   - Penandaan kalimat **Merah**, **Kuning**, dan **Hijau** yang dapat diklik untuk menampilkan jenis temuan, alasan penandaan berbasis metrik aktual, indikator yang digunakan, dan rekomendasi perbaikan.

4. **Dashboard Interaktif, Analisis Penulisan 10 Aspek, & Pemeriksaan Referensi**
   - 4+ grafik Recharts interaktif (Donut Chart, Bar Chart, Radar Chart, Histogram Distribusi Panjang Kalimat, dan Visualisasi Ritme Burstiness).
   - Evaluasi 10 aspek penulisan akademik dengan rekomendasi edukatif tanpa mengubah substansi.
   - Pemeriksaan daftar pustaka: deteksi bagian referensi, DOI + tombol **Buka DOI**, URL, duplikasi, konsistensi format (APA/IEEE/Vancouver/Chicago), dan kelengkapan unsur (tanpa klaim verifikasi eksternal).

5. **Ekspor Laporan Lengkap & Riwayat Opsional**
   - Download **PDF**, **Microsoft Word (.docx)**, **Excel (.xlsx)** multi-sheet, **CSV** (UTF-8 BOM), dan **Cetak Laporan**.
   - Riwayat ringkas berbasis `localStorage` bersifat **opt-in** atas persetujuan pengguna dan tidak menyimpan teks dokumen penuh secara permanen.

6. **Siap Pengembangan ML Lokal di Masa Depan**
   - Modul `src/engine/ml/` menyediakan antarmuka adapter untuk integrasi `onnxruntime-web` atau `transformers.js` di masa depan. Fitur klasifikasi ML sengaja dinonaktifkan sampai tersedia model open-source berlisensi sesuai yang tervalidasi secara ilmiah untuk Bahasa Indonesia.

---

## Audit Lisensi Library Open Source

| Library | Lisensi | Fungsi |
| --- | --- | --- |
| React & React DOM | MIT | Antarmuka web reaktif |
| TypeScript | Apache-2.0 | Tipe statis |
| Vite | MIT | Build tool & dev server |
| Tailwind CSS | MIT | Styling responsif & dark mode |
| `@fontsource/inter` | OFL-1.1 | Font Inter lokal (tanpa CDN) |
| Lucide React | ISC | Ikon antarmuka |
| Recharts | MIT | Grafik interaktif |
| Mammoth.js | BSD-2-Clause | Ekstraksi teks `.docx` di browser |
| PDF.js (`pdfjs-dist`) | Apache-2.0 | Ekstraksi teks `.pdf` lokal |
| jsPDF & jspdf-autotable | MIT | Ekspor laporan `.pdf` |
| docx | MIT | Ekspor laporan `.docx` |
| SheetJS (`xlsx` 0.18.5) | Apache-2.0 | Ekspor laporan `.xlsx` |

---

## Cara Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka URL localhost yang ditampilkan Vite (biasanya `http://localhost:5173`).

### Build Produksi & Pengujian Unit

```bash
npm test
npm run build
npm run preview
```

---

## Publikasi ke Netlify

Proyek ini sudah menyertakan `netlify.toml` (perintah build `npm run build`, direktori publikasi `dist`, SPA redirect, dan header keamanan CSP lokal).

1. Unggah proyek ke GitHub/GitLab atau seret folder `dist/` langsung ke Netlify Drop.
2. Pastikan **Build command** = `npm run build` dan **Publish directory** = `dist`.
3. Selesai — tidak diperlukan environment variable atau API Key apa pun.
