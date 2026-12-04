export interface SampleDocument {
  id: string;
  label: string;
  language: string;
  description: string;
  documentName: string;
  text: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'id-akademik-bervariasi',
    label: 'Contoh Artikel Ilmiah (Indonesia)',
    language: 'Bahasa Indonesia',
    description: 'Naskah akademik Bahasa Indonesia dengan variasi kalimat alami dan daftar pustaka APA.',
    documentName: 'Contoh_Artikel_Literasi_Digital_ID.txt',
    text: `Transformasi literasi digital di perguruan tinggi Indonesia tidak lagi sekadar berkaitan dengan keterampilan mengoperasikan perangkat lunak perkantoran. Dalam lima tahun terakhir, mahasiswa dihadapkan pada derasnya arus informasi ilmiah terbuka, repositori pracetak, serta perangkat bantu penulisan otomatis yang menuntut ketajaman verifikasi sumber. Pergeseran ini menuntut desain kurikulum yang menempatkan evaluasi kritis sebagai kompetensi inti, bukan sekadar pelengkap mata kuliah metodologi penelitian (Rahmawati & Nugroho, 2023).

Penelitian lapangan di tiga fakultas keguruan menunjukkan ketimpangan yang cukup menarik. Mahasiswa tingkat akhir umumnya mahir menelusuri jurnal bereputasi melalui basis data daring, tetapi masih sering kesulitan membedakan antara parafrase konseptual dan penyalinan struktur kalimat yang terlalu dekat dengan sumber asli. Temuan wawancara mendalam mengindikasikan bahwa kendala tersebut jarang disebabkan oleh niat plagiarisme, melainkan oleh keterbatasan latihan menulis sintesis lintas artikel. Ketika dosen menyediakan rubrik umpan balik bertahap pada draf tinjauan pustaka, kualitas kohesi argumen meningkat secara nyata dalam satu semester.

Implikasi pedagogis dari temuan ini cukup jelas. Institusi pendidikan tinggi perlu menggeser pendekatan pengawasan dari sekadar pemeriksaan akhir menuju pendampingan proses penulisan secara transparan. Pendekatan berbasis proses memungkinkan mahasiswa memahami struktur paragraf argumentatif, konsistensi terminologi ilmiah, serta akurasi pencantuman sitasi sejak tahap kerangka naskah. Dengan cara ini, integritas akademik tumbuh sebagai budaya riset yang sehat dan berkelanjutan.

Daftar Pustaka

Rahmawati, D., & Nugroho, A. (2023). Penguatan literasi informasi dan etika sitasi mahasiswa pascasarjana. Jurnal Pendidikan Tinggi Indonesia, 14(2), 115-128. https://doi.org/10.1234/jpti.2023.142115

Santoso, B., Wibowo, H., & Lestari, M. (2022). Evaluasi efektivitas umpan balik formatif pada penulisan artikel ilmiah mahasiswa. Cakrawala Pendidikan, 41(1), 45-58. https://doi.org/10.21831/cp.v41i1.42109

Pratama, R. (2021). Metodologi penulisan karya ilmiah berbasis bukti. Yogyakarta: Pustaka Akademika.`,
  },
  {
    id: 'id-pola-seragam',
    label: 'Contoh Teks Pola Seragam & Repetitif (Indonesia)',
    language: 'Bahasa Indonesia',
    description: 'Teks uji dengan panjang kalimat sangat seragam, kata penghubung padat, dan pengulangan frasa serta referensi duplikat.',
    documentName: 'Contoh_Pola_Seragam_ID.txt',
    text: `Dalam konteks ini, pemanfaatan teknologi pembelajaran digital memberikan dampak yang sangat besar terhadap kualitas pendidikan tinggi di era modern saat ini. Selain itu, pemanfaatan teknologi pembelajaran digital membantu mahasiswa memahami konsep akademik yang kompleks secara lebih terstruktur dan sistematis setiap hari. Oleh karena itu, perguruan tinggi perlu mengadopsi strategi pembelajaran digital agar supaya proses belajar mengajar berjalan lebih efektif dan efisien. Dengan demikian, pemanfaatan teknologi pembelajaran digital menjadi landasan utama dalam meningkatkan kompetensi lulusan di berbagai bidang keilmuan.

Selain itu, dalam konteks ini penerapan sistem evaluasi berbasis teknologi pembelajaran digital mampu meningkatkan motivasi belajar mahasiswa secara menyeluruh di kelas. Oleh karena itu, dosen harus merancang instrumen penilaian yang terukur dengan menggunakan sistem evaluasi berbasis teknologi pembelajaran digital yang terpadu. Dengan demikian, penerapan sistem evaluasi berbasis teknologi pembelajaran digital memberikan umpan balik yang cepat bagi peningkatan capaian akademik mahasiswa. Secara keseluruhan, pemanfaatan teknologi pembelajaran digital merupakan langkah strategis yang mendorong transformasi sistem pendidikan tinggi yang berkelanjutan.

Berdasarkan uraian tersebut, integrasi teknologi pembelajaran digital memerlukan dukungan infrastruktur yang memadai serta pelatihan berkelanjutan bagi seluruh tenaga pendidik. Selain itu, dukungan kebijakan institusi sangat diperlukan agar supaya implementasi teknologi pembelajaran digital dapat berjalan konsisten pada setiap program studi. Oleh karena itu, sinergi antara pimpinan kampus, dosen, dan mahasiswa menjadi faktor penentu keberhasilan transformasi pembelajaran digital di perguruan tinggi. Secara keseluruhan, analisa dan praktek penggunaan teknologi pembelajaran digital membutuhkan evaluasi berkala agar kualitas pendidikan terus meningkat.

Daftar Pustaka

Hidayat, R. (2024). Transformasi pembelajaran digital di perguruan tinggi. Jurnal Teknologi Pendidikan, 12(1), 10-22. https://doi.org/10.1000/jtp.2024.001

Hidayat, R. (2024). Transformasi pembelajaran digital di perguruan tinggi. Jurnal Teknologi Pendidikan, 12(1), 10-22. https://doi.org/10.1000/jtp.2024.001

[3] Kusuma, A. Implementasi e-learning kampus.

Wijaya, S. (2023). Evaluasi sistem belajar daring. Bandung: Penerbit Edukasi. https://example.org/belajar-daring`,
  },
  {
    id: 'en-academic',
    label: 'Sample Academic Essay (English)',
    language: 'Bahasa Inggris',
    description: 'English scholarly excerpt for testing Flesch readability, English transitions, and APA references.',
    documentName: 'Sample_Academic_Writing_EN.txt',
    text: `Automated writing analytics have reshaped how universities approach formative feedback in undergraduate research courses. Rather than relying solely on end-of-term grading, instructors increasingly examine structural indicators such as syntactic diversity, lexical range, and cross-paragraph coherence to identify where student drafts lose clarity (Miller & Chen, 2024). However, statistical surface metrics must always be interpreted with caution. Second-language scholars frequently favor explicit discourse markers and conservative sentence templates simply to ensure grammatical precision.

In our observational study of 64 laboratory reports, drafts revised with transparent stylometric feedback showed measurable gains in sentence rhythm and argument conciseness. Students broke overly dense 45-word methodological descriptions into crisp sequential steps. Interestingly, vocabulary diversity measured by Moving-Average Type-Token Ratio rose modestly while unnecessary phrase repetition declined by nearly one third. These improvements emerged without prescribing rigid stylistic formulas, preserving each author's disciplinary voice.

Ultimately, local browser-based text inspection offers a practical safeguard for both pedagogy and student privacy. Because unpublished theses and grant manuscripts remain strictly on the author's device, institutions avoid transmitting sensitive research data to third-party servers. Combined with careful peer review, statistical writing diagnostics serve as a constructive mirror rather than a punitive verdict.

References

Miller, S., & Chen, L. (2024). Formative stylometric feedback in undergraduate STEM writing. Journal of Academic Literacy, 18(3), 204-221. https://doi.org/10.1080/00000000.2024.10042

Patel, R. K. (2023). Measuring lexical richness across variable document lengths: A comparison of MATTR and MTLD. Applied Corpus Linguistics, 9(2), 88-103. https://doi.org/10.1016/j.acorp.2023.100051`,
  },
];
