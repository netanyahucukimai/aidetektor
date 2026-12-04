export interface LibraryLicenseInfo {
  name: string;
  version: string;
  license: string;
  purpose: string;
  browserCompatible: string;
}

export const OPEN_SOURCE_LICENSES: LibraryLicenseInfo[] = [
  {
    name: 'React & React DOM',
    version: '19.3.x',
    license: 'MIT',
    purpose: 'Antarmuka pengguna berbasis komponen reaktif.',
    browserCompatible: 'Ya (100% client-side)',
  },
  {
    name: 'TypeScript',
    version: '5.9.x',
    license: 'Apache-2.0',
    purpose: 'Keamanan tipe statis untuk mesin analisis & UI.',
    browserCompatible: 'Ya (dikompilasi ke ES2022)',
  },
  {
    name: 'Vite',
    version: '6.4.x',
    license: 'MIT',
    purpose: 'Bundler modern, dev server lokal, dan bundling Web Worker.',
    browserCompatible: 'Ya (build output statis)',
  },
  {
    name: 'Tailwind CSS',
    version: '4.3.x',
    license: 'MIT',
    purpose: 'Styling responsif, sistem warna navy/slate, dan dark mode.',
    browserCompatible: 'Ya (CSS statis)',
  },
  {
    name: '@fontsource/inter',
    version: '5.3.x',
    license: 'OFL-1.1',
    purpose: 'Tipografi Inter yang dibundel lokal tanpa permintaan CDN eksternal.',
    browserCompatible: 'Ya (font lokal)',
  },
  {
    name: 'Lucide React',
    version: '0.475.x',
    license: 'ISC',
    purpose: 'Ikon vektor akademik yang bersih dan ringan.',
    browserCompatible: 'Ya (SVG inline)',
  },
  {
    name: 'Recharts',
    version: '2.15.x',
    license: 'MIT',
    purpose: 'Visualisasi grafik interaktif (Donut, Bar, Radar, Distribusi).',
    browserCompatible: 'Ya (SVG/React)',
  },
  {
    name: 'Mammoth.js',
    version: '1.13.x',
    license: 'BSD-2-Clause',
    purpose: 'Ekstraksi teks dokumen Microsoft Word (.docx) lokal di browser.',
    browserCompatible: 'Ya (ArrayBuffer lokal)',
  },
  {
    name: 'PDF.js (pdfjs-dist)',
    version: '4.10.x',
    license: 'Apache-2.0',
    purpose: 'Ekstraksi teks PDF lokal dengan worker terbundel dan deteksi kebutuhan OCR.',
    browserCompatible: 'Ya (Web Worker lokal)',
  },
  {
    name: 'jsPDF & jspdf-autotable',
    version: '2.5.x / 3.8.x',
    license: 'MIT',
    purpose: 'Pembuatan dan unduhan laporan analisis berformat PDF di browser.',
    browserCompatible: 'Ya (Blob lokal)',
  },
  {
    name: 'docx',
    version: '9.16.x',
    license: 'MIT',
    purpose: 'Pembuatan dan unduhan laporan analisis berformat Microsoft Word (.docx).',
    browserCompatible: 'Ya (Packer.toBlob)',
  },
  {
    name: 'SheetJS (xlsx Community)',
    version: '0.18.5',
    license: 'Apache-2.0',
    purpose: 'Pembuatan dan unduhan laporan multi-sheet Excel (.xlsx).',
    browserCompatible: 'Ya (XLSX.writeFile)',
  },
];
