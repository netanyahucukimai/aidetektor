import { BookOpen, Calculator, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

export function GuidePage() {
  return (
    <div className="space-y-6">
      {/* Intro */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 text-lg font-bold text-[#0F2140] dark:text-white">
          <BookOpen className="h-5 w-5 text-[#1E3A6E] dark:text-sky-400" />
          <h2>Panduan Penggunaan & Metodologi Academic AI Detector</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <strong>Academic AI Detector</strong> adalah perangkat evaluasi pola penulisan akademik
          berbahasa Indonesia dan Inggris yang berjalan <strong>100% lokal di browser</strong>.
          Website ini dirancang untuk membantu mahasiswa, dosen, peneliti, dan editor mengidentifikasi
          pola keseragaman kalimat, pengulangan frasa, kualitas struktur penulisan, serta kelengkapan
          format referensi secara transparan tanpa mengirimkan naskah ke server mana pun.
        </p>
      </section>

      {/* Quick Steps */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-base font-semibold text-[#0F2140] dark:text-white">
          <FileText className="h-5 w-5" />
          <h3>1. Langkah Penggunaan</h3>
        </div>

        <ol className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            {
              step: 'Langkah 1 — Masukkan Dokumen',
              body: 'Buka menu AI Detector lalu pilih Tempel Teks atau Upload Dokumen (.docx, .pdf, atau .txt). Pastikan naskah memiliki minimal 50 kata dan 3 kalimat agar perhitungan statistik valid. Untuk PDF hasil pindaian (scan gambar), sistem otomatis memberi tahu bahwa dokumen memerlukan OCR.',
            },
            {
              step: 'Langkah 2 — Jalankan Analisis Lokal',
              body: 'Klik tombol "Analisis Dokumen". Mesin NLP berjalan di Web Worker lokal sehingga browser tetap responsif bahkan untuk naskah panjang.',
            },
            {
              step: 'Langkah 3 — Tinjau Highlight & Dashboard',
              body: 'Klik setiap kalimat berwarna Merah, Kuning, atau Hijau untuk melihat indikator, alasan statistik, dan rekomendasi perbaikannya. Buka menu Dashboard untuk grafik lengkap, Analisis Penulisan untuk 10 aspek bahasa, dan Pemeriksaan Referensi untuk DOI & konsistensi sitasi.',
            },
            {
              step: 'Langkah 4 — Ekspor Laporan',
              body: 'Gunakan tombol Download PDF, Word (.docx), Excel (.xlsx), CSV, atau Cetak Laporan untuk menyimpan hasil evaluasi lengkap beserta tabel indikator dan disclaimer metodologi.',
            },
          ].map((item) => (
            <li
              key={item.step}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="text-xs font-bold text-[#0F2140] dark:text-sky-300">{item.step}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* 10 Indicators Documentation */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-base font-semibold text-[#0F2140] dark:text-white">
          <Calculator className="h-5 w-5" />
          <h3>2. Penjelasan 10 Indikator NLP & Statistik</h3>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {[
            {
              title: 'A. Sentence Length Analysis',
              desc: 'Menghitung rata-rata panjang kalimat (μ), median, standar deviasi (σ), dan Koefisien Variasi (CV = σ / μ). Nilai CV rendah menunjukkan kalimat cenderung seragam panjangnya.',
            },
            {
              title: 'B. Lexical Diversity',
              desc: 'Menghitung Type-Token Ratio (TTR = V/N) ditambah metrik tahan panjang teks: Moving-Average TTR (MATTR jendela 50 kata), MTLD (rata-rata maju & mundur), Root TTR (Guiraud R), dan Hapax Ratio.',
            },
            {
              title: 'C. Repetition Analysis',
              desc: 'Mendeteksi kata isi yang mendominasi frekuensi, pengulangan frasa 3–4 kata, serta pengulangan pola pembuka kalimat (2 kata pertama).',
            },
            {
              title: 'D. Burstiness Analysis',
              desc: 'Menghitung parameter burstiness Goh-Barabási B = (σ − μ)/(σ + μ), selisih panjang rata-rata antarkalimat berurutan, serta rangkaian kalimat berpanjang seragam.',
            },
            {
              title: 'E. Transition Word Analysis',
              desc: 'Memetakan kepadatan kata penghubung akademik Indonesia (seperti "selain itu", "oleh karena itu", "dengan demikian", "berdasarkan uraian tersebut", "secara keseluruhan", "dalam konteks ini") dan Inggris. Penggunaan kata penghubung BUKAN bukti AI.',
            },
            {
              title: 'F. N-Gram Analysis',
              desc: 'Mengekstrak unigram, bigram, dan trigram bermakna serta rasio pengulangannya dalam batas kalimat untuk menemukan pola struktur berulang.',
            },
            {
              title: 'G. Paragraph Consistency',
              desc: 'Mengevaluasi keragaman jumlah kata dan kalimat antarparagraf (CV paragraf) serta proporsi paragraf yang dibuka oleh frasa transisi.',
            },
            {
              title: 'H. Readability Analysis',
              desc: 'Untuk Bahasa Inggris menggunakan Flesch Reading Ease & Flesch-Kincaid Grade standar. Untuk Bahasa Indonesia menggunakan adaptasi Flesch berbasis suku kata vokal-diftong dengan koefisien suku kata terkalibrasi (52,0) sesuai karakteristik kata berimbuhan Bahasa Indonesia.',
            },
            {
              title: 'I. Text Similarity (TF-IDF & Cosine)',
              desc: 'Membangun vektor TF-IDF (IDF terhaluskan) per paragraf lalu menghitung Cosine Similarity berpasangan untuk mendeteksi pengulangan gagasan atau tumpang tindih kosakata di dalam dokumen yang sama.',
            },
            {
              title: 'J. Shannon Entropy Analysis',
              desc: 'Menghitung entropi Shannon H = −Σ p(w) log₂ p(w) dan entropi ternormalisasi (Pielou evenness). Website ini sengaja TIDAK mengklaim perhitungan perplexity karena tidak memakai model bahasa neural.',
            },
          ].map((ind) => (
            <div
              key={ind.title}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="text-xs font-bold text-[#0F2140] dark:text-sky-300">{ind.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {ind.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Formula & Color Legend */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
            3. Bobot Persentase Indikasi Pola AI (0%–100%)
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Persentase dihitung deterministik dari 6 komponen indikator statistik lokal (bersifat
            indikatif, bukan bukti mutlak penggunaan AI):
          </p>
          <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
            <li>• <strong>25%</strong> — Keseragaman Panjang & Ritme Kalimat (CV & Burstiness)</li>
            <li>• <strong>20%</strong> — Pengulangan Frasa & N-Gram (Bigram/Trigram & TF-IDF)</li>
            <li>• <strong>15%</strong> — Kepadatan Kata Penghubung & Pembuka Kalimat</li>
            <li>• <strong>15%</strong> — Keseragaman Paragraf & Kemiripan Antarparagraf</li>
            <li>• <strong>15%</strong> — Keterbatasan Keragaman Leksikal & Entropi</li>
            <li>• <strong>10%</strong> — Kepadatan Struktur & Keterbacaan Ekstrem</li>
          </ul>
          <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">0% – 34%:</span>{' '}
              Variasi Pola Baik (Indikasi Rendah)
            </div>
            <div>
              <span className="font-bold text-amber-700 dark:text-amber-400">35% – 64%:</span> Perlu
              Peninjauan Moderat
            </div>
            <div>
              <span className="font-bold text-red-700 dark:text-red-400">65% – 100%:</span> Perlu
              Perhatian Lebih (Indikasi Tinggi)
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
            4. Interpretasi Warna Highlight & Etika Penggunaan
          </h3>
          <div className="mt-3 space-y-3 text-xs">
            <div className="rounded-xl border border-red-200 bg-red-50/80 p-3 dark:border-red-800/60 dark:bg-red-950/35">
              <strong className="text-red-900 dark:text-red-200">Merah — Perhatian Lebih:</strong>
              <p className="mt-0.5 text-red-800 dark:text-red-300">
                Kalimat memicu beberapa indikator pola seragam, frasa berulang, atau kemiripan
                antarparagraf tinggi secara bersamaan.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-800/60 dark:bg-amber-950/35">
              <strong className="text-amber-900 dark:text-amber-200">
                Kuning — Perlu Ditinjau:
              </strong>
              <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                Kalimat memicu satu indikator pola (mis. rangkaian panjang seragam atau kalimat
                terlalu panjang) yang layak disunting untuk kejelasan.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/35">
              <strong className="text-emerald-900 dark:text-emerald-200">
                Hijau — Variasi Normal:
              </strong>
              <p className="mt-0.5 text-emerald-800 dark:text-emerald-300">
                Tidak ditemukan masalah pola signifikan berdasarkan indikator statistik lokal.
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Jangan gunakan skor statistik sebagai dasar tunggal tuduhan pelanggaran akademik.
              Selalu lakukan klarifikasi pedagogis dan peninjauan proses penulisan.
            </span>
          </div>
          <div className="mt-2 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <span>
              Gratis selamanya, tanpa login, tanpa batas pemeriksaan, dan dapat di-deploy statis ke
              Netlify.
            </span>
          </div>
        </div>
      </section>

      <DisclaimerBanner />
    </div>
  );
}
