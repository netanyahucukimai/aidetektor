import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  OFFICIAL_DISCLAIMER,
  type AnalysisResult,
  type HighlightLevel,
  type SentenceAnalysis,
} from '../types/analysis';
import {
  formatDateTimeID,
  formatFileSize,
  formatNumberID,
  formatSourceTypeLabel,
  sanitizeFilename,
} from '../utils/formatters';

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Membersihkan simbol di luar WinAnsiEncoding agar font Helvetica bawaan jsPDF
 * selalu merender teks secara rapi tanpa karakter rusak.
 */
function pdfSafe(text: string): string {
  return text
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≠/g, '!=')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/×/g, 'x')
    .replace(/−/g, '-')
    .replace(/μ/g, 'mean')
    .replace(/σ/g, 'SD')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, ' ');
}

function computeWordBreakdown(result: AnalysisResult) {
  let redWords = 0;
  let yellowWords = 0;
  let greenWords = 0;
  for (const s of result.sentences) {
    if (s.level === 'red') redWords += s.wordCount;
    else if (s.level === 'yellow') yellowWords += s.wordCount;
    else greenWords += s.wordCount;
  }
  const total = Math.max(1, redWords + yellowWords + greenWords);
  return {
    redWords,
    yellowWords,
    greenWords,
    redPct: Math.round((redWords / total) * 1000) / 10,
    yellowPct: Math.round((yellowWords / total) * 1000) / 10,
    greenPct: Math.round((greenWords / total) * 1000) / 10,
  };
}

function buildFlaggedBadgeMap(result: AnalysisResult): {
  flagged: { badge: number; sentence: SentenceAnalysis }[];
  badgeBySentenceId: Map<number, number>;
} {
  const flagged = result.sentences
    .filter((s) => s.level === 'red' || s.level === 'yellow')
    .map((sentence, idx) => ({ badge: idx + 1, sentence }));
  const badgeBySentenceId = new Map<number, number>();
  for (const item of flagged) {
    badgeBySentenceId.set(item.sentence.id, item.badge);
  }
  return { flagged, badgeBySentenceId };
}

/**
 * Menggambar cincin persentase resolusi tinggi (retina 2x) bergaya laporan Turnitin
 * untuk disematkan pada Halaman Sampul / Ringkasan PDF.
 */
function renderTurnitinRingDataUrl(result: AnalysisResult): string | null {
  if (typeof document === 'undefined') return null;
  const size = 260;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  const pct = Math.min(100, Math.max(0, result.scores.writingPatternIndex));
  const cx = size / 2;
  const cy = size / 2;
  const radius = 98;
  const lineWidth = 22;

  // Track lingkaran abu-abu lembut
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  // Warna arc sesuai kategori
  const arcColor =
    result.scores.indexCategory === 'perhatian_lebih'
      ? '#DC2626'
      : result.scores.indexCategory === 'tinjau_moderat'
        ? '#D97706'
        : '#059669';

  // Arc persentase mulai dari jam 12 (-PI/2)
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + (pct / 100) * Math.PI * 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle = arcColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Angka persentase besar di tengah
  ctx.fillStyle = '#0F2140';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${Math.round(pct)}%`, cx, cy - 8);

  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('INDIKASI POLA AI', cx, cy + 30);

  return canvas.toDataURL('image/png');
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const withTable = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallback;
}

/**
 * 1. Ekspor Laporan PDF Bergaya Turnitin (Cover Persentase -> Naskah Dokumen dengan Highlight Inline -> Lampiran Rincian)
 */
export function exportReportToPdf(result: AnalysisResult): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 16;
  const contentW = pageWidth - marginX * 2;
  const baseName = sanitizeFilename(result.metadata.documentName);

  const breakdown = computeWordBreakdown(result);
  const { flagged, badgeBySentenceId } = buildFlaggedBadgeMap(result);
  const naturalPct = Math.max(0, Math.round((100 - result.scores.writingPatternIndex) * 100) / 100);
  const dateLabel = formatDateTimeID(result.metadata.analyzedAt);

  // ==========================================================================
  // HALAMAN 1: HALAMAN SAMPUL & RINGKASAN PERSENTASE (GAYA TURNITIN REPORT)
  // ==========================================================================
  // Strip aksen tipis navy di bagian paling atas
  doc.setFillColor(15, 33, 64);
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Top Masthead (bersih, minimalis, tidak berat)
  doc.setTextColor(15, 33, 64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Academic AI Detector', marginX, 16);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Laporan Pemeriksaan Pola Penulisan Akademik (Pemrosesan Lokal)', marginX, 21.5);

  doc.setTextColor(71, 85, 105);
  doc.setFontSize(8.5);
  doc.text(pdfSafe(`Tanggal: ${dateLabel}`), pageWidth - marginX, 16, { align: 'right' });
  doc.text(pdfSafe(`ID: ${result.id}`), pageWidth - marginX, 21.5, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(marginX, 25.5, pageWidth - marginX, 25.5);

  // Judul Dokumen & Metadata Ringkas
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(pdfSafe(result.metadata.documentName), contentW);
  doc.text(titleLines, marginX, 35);
  let y = 35 + titleLines.length * 6.5;

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    pdfSafe(
      `${formatSourceTypeLabel(result.metadata.sourceType)}  |  ${formatFileSize(
        result.metadata.fileSizeBytes
      )}  |  ${result.metadata.languageLabel} (${result.metadata.languageConfidence}%)  |  Durasi ${
        result.metadata.durationMs
      } ms`
    ),
    marginX,
    y
  );
  y += 6;

  // Strip 4 Statistik Dokumen
  const statBoxW = (contentW - 9) / 4;
  const statItems = [
    { label: 'JUMLAH KATA', value: formatNumberID(result.metadata.wordCount) },
    { label: 'JUMLAH KALIMAT', value: formatNumberID(result.metadata.sentenceCount) },
    { label: 'JUMLAH PARAGRAF', value: formatNumberID(result.metadata.paragraphCount) },
    { label: 'JUMLAH KARAKTER', value: formatNumberID(result.metadata.characterCount) },
  ];
  statItems.forEach((item, idx) => {
    const bx = marginX + idx * (statBoxW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(bx, y, statBoxW, 16, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, bx + 3.5, y + 5.5);
    doc.setFontSize(11.5);
    doc.setTextColor(15, 33, 64);
    doc.text(item.value, bx + 3.5, y + 12.5);
  });
  y += 23;

  // HERO CARD: Cincin Persentase Kiri + Rincian Kategori Highlight Kanan (Pola Khas Laporan Turnitin)
  if (result.status === 'insufficient_data') {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(marginX, y, contentW, 28, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(146, 64, 14);
    doc.text('Status: Data Tidak Mencukupi', marginX + 5, y + 9);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const insLines = doc.splitTextToSize(
      pdfSafe(result.insufficientReason ?? 'Teks terlalu pendek untuk dianalisis.'),
      contentW - 10
    );
    doc.text(insLines, marginX + 5, y + 16);
    y += 34;
  } else {
    const heroH = 66;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.roundedRect(marginX, y, contentW, heroH, 3, 3, 'FD');

    // Cincin Persentase (Kiri)
    const ringUrl = renderTurnitinRingDataUrl(result);
    if (ringUrl) {
      doc.addImage(ringUrl, 'PNG', marginX + 6, y + 9, 48, 48);
    }

    // Ringkasan Teks + 3 Kategori Highlight (Kanan)
    const rx = marginX + 60;
    const rw = contentW - 65;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 33, 64);
    doc.text(`${result.scores.writingPatternIndex}% terdeteksi indikasi pola AI`, rx, y + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    doc.text(
      pdfSafe(
        `Kategori: ${result.scores.indexLabel}  •  Variasi pola alami: ${naturalPct}% (statistik lokal)`
      ),
      rx,
      y + 19,
      { maxWidth: rw }
    );

    // Bilah proporsi tersegmentasi (Merah / Kuning / Hijau)
    const barY = y + 23.5;
    const barH = 3.5;
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(rx, barY, rw, barH, 1.5, 1.5, 'F');

    let curBarX = rx;
    const redW = (breakdown.redPct / 100) * rw;
    const yellowW = (breakdown.yellowPct / 100) * rw;
    const greenW = Math.max(0, rw - redW - yellowW);

    if (redW > 0.3) {
      doc.setFillColor(220, 38, 38);
      doc.rect(curBarX, barY, redW, barH, 'F');
      curBarX += redW;
    }
    if (yellowW > 0.3) {
      doc.setFillColor(217, 119, 6);
      doc.rect(curBarX, barY, yellowW, barH, 'F');
      curBarX += yellowW;
    }
    if (greenW > 0.3) {
      doc.setFillColor(5, 150, 105);
      doc.rect(curBarX, barY, greenW, barH, 'F');
    }

    // Rincian 3 Kategori (Gaya Turnitin AI Breakdown)
    const catRows = [
      {
        rgb: [220, 38, 38] as [number, number, number],
        label: 'Pola Perhatian Lebih (Highlight Merah)',
        desc: 'Keseragaman ritme tinggi, pengulangan frasa, atau kemiripan antarparagraf',
        stat: `${breakdown.redPct}% kata (${result.highlightCounts.red} kalimat)`,
      },
      {
        rgb: [217, 119, 6] as [number, number, number],
        label: 'Pola Perlu Ditinjau (Highlight Kuning)',
        desc: 'Memicu salah satu indikator pola/transisi/panjang kalimat',
        stat: `${breakdown.yellowPct}% kata (${result.highlightCounts.yellow} kalimat)`,
      },
      {
        rgb: [5, 150, 105] as [number, number, number],
        label: 'Pola Penulisan Alami / Normal (Teks Netral)',
        desc: 'Tidak ditemukan pola statistik signifikan berdasarkan indikator lokal',
        stat: `${breakdown.greenPct}% kata (${result.highlightCounts.green} kalimat)`,
      },
    ];

    let catY = y + 32.5;
    for (const row of catRows) {
      doc.setFillColor(row.rgb[0], row.rgb[1], row.rgb[2]);
      doc.roundedRect(rx, catY - 2.6, 3, 3, 0.5, 0.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(row.label, rx + 5, catY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(row.rgb[0], row.rgb[1], row.rgb[2]);
      doc.text(row.stat, rx + rw, catY, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(row.desc, rx + 5, catY + 3.8);

      catY += 10.5;
    }

    y += heroH + 7;

    // 6 Kotak Metrik Pendukung (%)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 33, 64);
    doc.text('Ringkasan 6 Metrik Statistik Utama (%)', marginX, y);
    y += 4;

    const metricW = (contentW - 10) / 3;
    const metrics = [
      { name: 'Indikasi Pola AI (Total)', val: `${result.scores.writingPatternIndex}%`, sub: result.scores.indexLabel },
      { name: 'Keseragaman Tulisan', val: `${result.scores.uniformityScore}%`, sub: 'Rendah = lebih bervariasi' },
      { name: 'Pengulangan Frasa', val: `${result.scores.phraseRepetitionScore}%`, sub: 'Bigram, trigram & TF-IDF' },
      { name: 'Variasi Kalimat', val: `${result.scores.sentenceVariationScore}%`, sub: `CV ${result.indicators.sentenceLength.coefficientOfVariation} • Burstiness` },
      { name: 'Keragaman Kosakata', val: `${result.scores.lexicalDiversityScore}%`, sub: `MATTR ${result.indicators.lexicalDiversity.mattr} • Entropi ${result.indicators.entropy.shannonWordEntropy} bit` },
      { name: 'Keterbacaan', val: `${result.scores.readabilityScore}%`, sub: result.indicators.readability.category },
    ];

    metrics.forEach((m, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const mx = marginX + col * (metricW + 5);
      const my = y + row * 19;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(mx, my, metricW, 16.5, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(pdfSafe(m.name), mx + 3.5, my + 5.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 33, 64);
      doc.text(m.val, mx + 3.5, my + 11.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(100, 116, 139);
      doc.text(pdfSafe(m.sub.slice(0, 34)), mx + 3.5, my + 14.8);
    });
    y += 42;
  }

  // Kesimpulan Ringkas di Halaman 1
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 33, 64);
  doc.text('Kesimpulan Pemeriksaan', marginX, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  const conclLines = doc.splitTextToSize(pdfSafe(result.conclusion), contentW);
  doc.text(conclLines, marginX, y);
  y += conclLines.length * 4.4 + 6;

  // Kotak Disclaimer & Cara Membaca (Khas Kotak Peringatan Halaman 1 Turnitin)
  const discLines = doc.splitTextToSize(
    pdfSafe(
      `CARA MEMBACA LAPORAN & DISCLAIMER: ${OFFICIAL_DISCLAIMER} Halaman berikutnya menampilkan naskah dokumen asli dengan penandaan warna Merah (perhatian lebih) dan Kuning (perlu ditinjau) beserta nomor indeks [1], [2], dst. yang penjelasannya tercantum di bagian Lampiran Rincian Temuan.`
    ),
    contentW - 10
  );
  const boxH = discLines.length * 4.2 + 9;
  if (y + boxH > pageHeight - 18) {
    doc.addPage();
    y = 22;
  }
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(marginX, y, contentW, boxH, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(discLines, marginX + 5, y + 6);

  // ==========================================================================
  // HALAMAN 2..N: NASKAH DOKUMEN ASLI DENGAN HIGHLIGHT INLINE GAYA TURNITIN
  // ==========================================================================
  if (result.status === 'ok' && result.sentences.length > 0) {
    doc.addPage();

    const topY = 23;
    const bottomLimitY = pageHeight - 20;
    const fontSize = 9.5;
    const lineHeight = 5.3;
    let cursorY = topY;

    // Banner Legenda Kecil di Awal Bagian Naskah
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 33, 64);
    doc.text('Naskah Dokumen dengan Penandaan Pola', marginX, cursorY);
    cursorY += 5;

    doc.setFillColor(254, 215, 215);
    doc.rect(marginX, cursorY - 2.6, 3.5, 3.2, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Merah = Pola perhatian lebih', marginX + 5, cursorY);

    doc.setFillColor(254, 240, 199);
    doc.rect(marginX + 52, cursorY - 2.6, 3.5, 3.2, 'F');
    doc.text('Kuning = Pola perlu ditinjau', marginX + 57, cursorY);

    doc.text('Teks tanpa sorotan = Variasi pola normal', marginX + 104, cursorY);
    cursorY += 4;
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 6.5;

    // Kelompokkan kalimat per paragraf
    const paraMap = new Map<number, SentenceAnalysis[]>();
    for (const s of result.sentences) {
      if (!paraMap.has(s.paragraphIndex)) paraMap.set(s.paragraphIndex, []);
      paraMap.get(s.paragraphIndex)!.push(s);
    }
    const orderedParagraphs = Array.from(paraMap.entries()).sort((a, b) => a[0] - b[0]);

    // Untuk dokumen raksasa (mis. skripsi/laporan 45.000+ kata), batasi halaman naskah penuh maks 45 halaman
    // lalu tampilkan sisa paragraf yang hanya memiliki temuan Merah/Kuning agar laporan cepat & tetap lengkap!
    const MAX_FULL_MANUSCRIPT_PAGES = 45;
    const manuscriptStartPage = doc.getNumberOfPages();
    let switchedToFlaggedOnlyMode = false;
    let skippedNormalParagraphs = 0;

    // Cache lebar kata agar rendering ribuan kalimat di jsPDF berjalan sangat cepat
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const widthCache = new Map<string, number>();
    const spaceWidth = doc.getTextWidth(' ');
    const measureWord = (w: string): number => {
      let cached = widthCache.get(w);
      if (cached === undefined) {
        cached = doc.getTextWidth(w);
        widthCache.set(w, cached);
      }
      return cached;
    };

    const ensureSpace = (neededHeight: number) => {
      if (cursorY + neededHeight > bottomLimitY) {
        doc.addPage();
        cursorY = topY;
      }
    };

    const drawHighlightRect = (
      x: number,
      baselineY: number,
      w: number,
      level: HighlightLevel
    ) => {
      if (level === 'red') {
        doc.setFillColor(254, 215, 215);
        doc.rect(x - 0.3, baselineY - 3.4, w + 0.6, 4.5, 'F');
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.25);
        doc.line(x - 0.3, baselineY + 1.1, x + w + 0.3, baselineY + 1.1);
      } else if (level === 'yellow') {
        doc.setFillColor(254, 240, 199);
        doc.rect(x - 0.3, baselineY - 3.4, w + 0.6, 4.5, 'F');
        doc.setDrawColor(217, 119, 6);
        doc.setLineWidth(0.25);
        doc.line(x - 0.3, baselineY + 1.1, x + w + 0.3, baselineY + 1.1);
      }
    };

    for (const [pIdx, sentences] of orderedParagraphs) {
      const manuscriptPagesSoFar = doc.getNumberOfPages() - manuscriptStartPage + 1;
      const hasFlagged = sentences.some((s) => s.level === 'red' || s.level === 'yellow');

      if (manuscriptPagesSoFar > MAX_FULL_MANUSCRIPT_PAGES) {
        if (!switchedToFlaggedOnlyMode) {
          switchedToFlaggedOnlyMode = true;
          ensureSpace(14);
          doc.setFillColor(241, 245, 249);
          doc.setDrawColor(148, 163, 184);
          doc.roundedRect(marginX, cursorY - 3, contentW, 11, 2, 2, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(15, 33, 64);
          doc.text(
            'Dokumen berukuran sangat panjang (> 45 halaman naskah). Bagian selanjutnya difokuskan pada paragraf yang memuat penandaan Merah/Kuning:',
            marginX + 3,
            cursorY + 3.5,
            { maxWidth: contentW - 6 }
          );
          cursorY += 13;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(fontSize);
        }
        if (!hasFlagged) {
          skippedNormalParagraphs++;
          continue;
        }
        // Tampilkan label nomor paragraf saat melompati paragraf normal
        ensureSpace(lineHeight + 3);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`[Paragraf ${pIdx + 1}]`, marginX, cursorY);
        cursorY += 4;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(fontSize);
      }

      // Batasi keras maks 75 halaman total naskah agar PDF sangat besar tetap stabil di browser
      if (doc.getNumberOfPages() - manuscriptStartPage >= 75) {
        break;
      }

      let cursorX = marginX;
      ensureSpace(lineHeight);

      for (const s of sentences) {
        const badgeNo = badgeBySentenceId.get(s.id);
        const safeSentence = pdfSafe(s.text);
        const words = safeSentence.split(/\s+/).filter(Boolean);

        // Gambar pil nomor kecil [1] di awal kalimat yang ditandai (persis gaya Turnitin)
        if (badgeNo !== undefined) {
          const badgeStr = String(badgeNo);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.5);
          const badgeW = Math.max(3.8, doc.getTextWidth(badgeStr) + 1.8);
          if (cursorX + badgeW + 2 > marginX + contentW) {
            cursorX = marginX;
            cursorY += lineHeight;
            ensureSpace(lineHeight);
          }
          if (s.level === 'red') doc.setFillColor(220, 38, 38);
          else doc.setFillColor(217, 119, 6);
          doc.roundedRect(cursorX, cursorY - 3.1, badgeW, 3.6, 0.7, 0.7, 'F');
          doc.setTextColor(255, 255, 255);
          doc.text(badgeStr, cursorX + badgeW / 2, cursorY - 0.5, { align: 'center' });
          cursorX += badgeW + 1.2;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(fontSize);
        }

        // Kumpulkan segmen per baris agar persegi panjang highlight menyatu halus per baris (tidak putus antar kata!)
        let segWords: string[] = [];
        let segStartX = cursorX;
        let segWidth = 0;

        const flushSegment = () => {
          if (segWords.length === 0) return;
          const lineStr = segWords.join(' ');
          if (s.level === 'red' || s.level === 'yellow') {
            drawHighlightRect(segStartX, cursorY, segWidth, s.level);
          }
          doc.setTextColor(30, 41, 59);
          doc.text(lineStr, segStartX, cursorY);
          cursorX = segStartX + segWidth;
          segWords = [];
          segWidth = 0;
        };

        for (let wi = 0; wi < words.length; wi++) {
          const word = words[wi];
          const wWidth = measureWord(word);
          const addSpace = segWords.length > 0 ? spaceWidth : 0;

          if (segStartX + segWidth + addSpace + wWidth > marginX + contentW) {
            if (segWords.length > 0) {
              flushSegment();
              cursorX = marginX;
              cursorY += lineHeight;
              ensureSpace(lineHeight);
              segStartX = cursorX;
            }
            // Jika satu token sangat panjang (mis. URL panjang), potong aman
            if (wWidth > contentW) {
              const clipped = doc.splitTextToSize(word, contentW);
              for (const part of clipped) {
                const pw = measureWord(part);
                if (s.level === 'red' || s.level === 'yellow') {
                  drawHighlightRect(marginX, cursorY, pw, s.level);
                }
                doc.setTextColor(30, 41, 59);
                doc.text(part, marginX, cursorY);
                cursorX = marginX + pw;
                cursorY += lineHeight;
                ensureSpace(lineHeight);
              }
              cursorX = marginX;
              segStartX = marginX;
              continue;
            }
            segWords.push(word);
            segWidth = wWidth;
          } else {
            segWords.push(word);
            segWidth += addSpace + wWidth;
          }
        }

        flushSegment();
        cursorX += spaceWidth * 1.4;
        if (cursorX > marginX + contentW - 8) {
          cursorX = marginX;
          cursorY += lineHeight;
          ensureSpace(lineHeight);
        }
      }

      // Jarak antarparagraf
      cursorY += lineHeight + 2.8;
    }

    if (skippedNormalParagraphs > 0) {
      ensureSpace(8);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `(${skippedNormalParagraphs} paragraf tanpa penandaan pada bagian akhir diringkas demi efisiensi ukuran berkas PDF.)`,
        marginX,
        cursorY
      );
    }
  }

  // ==========================================================================
  // LAMPIRAN AKHIR: INDEKS TEMUAN BERNOMOR, RUMUS & 10 INDIKATOR NLP
  // ==========================================================================
  doc.addPage();
  let ay = 23;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 33, 64);
  doc.text('Lampiran A — Daftar Rincian Bagian yang Ditandai', marginX, ay);
  ay += 4;

  if (flagged.length > 0) {
    autoTable(doc, {
      startY: ay,
      margin: { left: marginX, right: marginX, top: 22, bottom: 18 },
      theme: 'grid',
      headStyles: { fillColor: [15, 33, 64], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
      head: [['No', 'Status', 'Kutipan Kalimat', 'Alasan Penandaan', 'Rekomendasi']],
      body: flagged.slice(0, 60).map(({ badge, sentence }) => [
        `#${badge}`,
        sentence.level === 'red' ? 'Merah' : 'Kuning',
        pdfSafe(
          `[P${sentence.paragraphIndex + 1}] ${sentence.text.slice(0, 140)}${
            sentence.text.length > 140 ? '...' : ''
          }`
        ),
        pdfSafe(sentence.reasons.join(' ')),
        pdfSafe(sentence.recommendation),
      ]),
      columnStyles: {
        0: { cellWidth: 11, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 16 },
        2: { cellWidth: 53 },
        3: { cellWidth: 54 },
        4: { cellWidth: 44 },
      },
    });
    ay = getLastTableY(doc, ay + 40) + 8;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(
      'Tidak ditemukan kalimat berstatus Merah atau Kuning berdasarkan indikator statistik lokal.',
      marginX,
      ay + 5
    );
    ay += 12;
  }

  // Lampiran B: Transparansi Rumus & 10 Indikator NLP
  if (ay > 215) {
    doc.addPage();
    ay = 23;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 33, 64);
  doc.text('Lampiran B — Transparansi Rumus & 10 Indikator NLP Lokal', marginX, ay);
  ay += 4;

  if (result.status === 'ok') {
    autoTable(doc, {
      startY: ay,
      margin: { left: marginX, right: marginX, top: 22, bottom: 18 },
      theme: 'striped',
      headStyles: { fillColor: [15, 33, 64], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
      head: [['Komponen Formula Persentase', 'Bobot', 'Skor', 'Kontribusi', 'Dasar Perhitungan']],
      body: result.scores.formulaBreakdown.map((f) => [
        pdfSafe(f.name),
        `${Math.round(f.weight * 100)}%`,
        `${f.rawComponentScore.toFixed(1)}%`,
        `${f.weightedContribution.toFixed(2)}%`,
        pdfSafe(f.basis),
      ]),
    });
    ay = getLastTableY(doc, ay + 40) + 7;
  }

  const ind = result.indicators;
  autoTable(doc, {
    startY: ay,
    margin: { left: marginX, right: marginX, top: 22, bottom: 18 },
    theme: 'grid',
    headStyles: { fillColor: [22, 45, 84], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
    head: [['Indikator NLP & Statistik', 'Metrik Utama', 'Interpretasi Ringkas']],
    body: [
      [
        'A. Sentence Length',
        `Rata-rata ${ind.sentenceLength.mean} kata, SD ${ind.sentenceLength.stdDev}, CV ${ind.sentenceLength.coefficientOfVariation}`,
        `Rentang ${ind.sentenceLength.min}-${ind.sentenceLength.max} kata (median ${ind.sentenceLength.median}).`,
      ],
      [
        'B. Lexical Diversity',
        `TTR ${ind.lexicalDiversity.ttr}, MATTR ${ind.lexicalDiversity.mattr}, MTLD ${ind.lexicalDiversity.mtld}`,
        `${ind.lexicalDiversity.uniqueWords} kata unik dari ${ind.lexicalDiversity.totalWords} kata (Hapax ${ind.lexicalDiversity.hapaxRatio}).`,
      ],
      [
        'C. Repetition Analysis',
        `${ind.repetition.repeatedPhrases.length} frasa & ${ind.repetition.repeatedStarters.length} pembuka berulang`,
        `Rasio pengulangan frasa ${(ind.repetition.phraseRepetitionRate * 100).toFixed(1)}%.`,
      ],
      [
        'D. Burstiness',
        `Goh-Barabasi ${ind.burstiness.gohBarabasi}, Delta ${ind.burstiness.adjacentDeltaMean} kata`,
        pdfSafe(ind.burstiness.interpretation),
      ],
      [
        'E. Transition Words',
        `${ind.transitionWords.totalCount} kali (${ind.transitionWords.per100Words}/100 kata)`,
        `${(ind.transitionWords.sentenceInitialRatio * 100).toFixed(1)}% kalimat diawali transisi (bukan bukti AI).`,
      ],
      [
        'F. N-Gram Analysis',
        `Bigram berulang ${(ind.ngrams.bigramRepetitionRatio * 100).toFixed(1)}%, Trigram ${(ind.ngrams.trigramRepetitionRatio * 100).toFixed(1)}%`,
        pdfSafe(`Trigram teratas: ${ind.ngrams.trigrams[0]?.gram ?? 'Tidak ada yang menonjol'}.`),
      ],
      [
        'G. Paragraph Consistency',
        `Rata-rata ${ind.paragraphConsistency.meanWords} kata/paragraf (CV ${ind.paragraphConsistency.cvWords})`,
        `Tingkat keseragaman paragraf: ${ind.paragraphConsistency.uniformityLevel}.`,
      ],
      [
        'H. Readability',
        `Skor ${ind.readability.score}% (${ind.readability.category})`,
        pdfSafe(`${ind.readability.methodName}; ${ind.readability.gradeLevel}.`),
      ],
      [
        'I. Text Similarity (TF-IDF)',
        `Rata-rata ${(ind.similarity.meanSimilarity * 100).toFixed(1)}%, Maks ${(ind.similarity.maxSimilarity * 100).toFixed(1)}%`,
        `${ind.similarity.highSimilarityPairs.length} pasangan paragraf mirip (>= 35%).`,
      ],
      [
        'J. Shannon Entropy',
        `${ind.entropy.shannonWordEntropy} bit/kata (Norm ${ind.entropy.normalizedEntropy})`,
        `Entropi karakter ${ind.entropy.characterEntropy} bit. Perplexity tidak diklaim tanpa LM.`,
      ],
    ],
  });

  // Ringkasan Penulisan & Referensi
  ay = getLastTableY(doc, 180) + 7;
  if (ay > 240) {
    doc.addPage();
    ay = 23;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 33, 64);
  doc.text('Lampiran C — Rekomendasi Penulisan & Pemeriksaan Referensi', marginX, ay);
  ay += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  result.writingAnalysis.generalRecommendations.forEach((rec, i) => {
    const rLines = doc.splitTextToSize(pdfSafe(`${i + 1}. ${rec}`), contentW);
    if (ay + rLines.length * 4.2 > pageHeight - 25) {
      doc.addPage();
      ay = 23;
    }
    doc.text(rLines, marginX, ay);
    ay += rLines.length * 4.2 + 1.5;
  });

  const refLine = pdfSafe(
    `Referensi: ${result.referenceAnalysis.totalEntries} entri daftar pustaka, ${result.referenceAnalysis.uniqueDois.length} DOI, ${result.referenceAnalysis.uniqueUrls.length} URL, ${result.referenceAnalysis.duplicateCount} potensi duplikat, gaya dominan ${result.referenceAnalysis.dominantStyle}. (Pemeriksaan pola lokal tanpa verifikasi database eksternal.)`
  );
  const refWrapped = doc.splitTextToSize(refLine, contentW);
  if (ay + refWrapped.length * 4.2 > pageHeight - 22) {
    doc.addPage();
    ay = 23;
  }
  doc.text(refWrapped, marginX, ay + 2);

  // ==========================================================================
  // RUNNING HEADER & FOOTER PADA SELURUH HALAMAN (GAYA TURNITIN)
  // ==========================================================================
  const totalPages = doc.getNumberOfPages();
  const shortDocName =
    result.metadata.documentName.length > 52
      ? `${result.metadata.documentName.slice(0, 52)}...`
      : result.metadata.documentName;

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    // Running Header untuk Halaman 2..N
    if (p > 1) {
      doc.setFillColor(15, 33, 64);
      doc.rect(0, 0, pageWidth, 2.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 33, 64);
      doc.text('Academic AI Detector', marginX, 11);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(pdfSafe(shortDocName), pageWidth / 2, 11, { align: 'center' });

      const badgeText =
        result.status === 'ok' ? `Indikasi Pola AI: ${result.scores.writingPatternIndex}%` : 'Data Minim';
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(
        result.scores.indexCategory === 'perhatian_lebih'
          ? 220
          : result.scores.indexCategory === 'tinjau_moderat'
            ? 217
            : 5,
        result.scores.indexCategory === 'perhatian_lebih'
          ? 38
          : result.scores.indexCategory === 'tinjau_moderat'
            ? 119
            : 150,
        result.scores.indexCategory === 'perhatian_lebih'
          ? 38
          : result.scores.indexCategory === 'tinjau_moderat'
            ? 6
            : 105
      );
      doc.text(badgeText, pageWidth - marginX, 11, { align: 'right' });

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(marginX, 14, pageWidth - marginX, 14);
    }

    // Running Footer untuk Seluruh Halaman
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Academic AI Detector — Laporan Lokal (${dateLabel})`,
      marginX,
      pageHeight - 8
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right',
    });
  }

  doc.save(`${baseName}_Laporan_Academic_AI_Detector.pdf`);
}

/**
 * 2. Ekspor Laporan Microsoft Word (.docx) Bergaya Turnitin (Sampul % -> Naskah Highlight Inline -> Lampiran)
 */
export async function exportReportToWord(result: AnalysisResult): Promise<void> {
  const baseName = sanitizeFilename(result.metadata.documentName);
  const ind = result.indicators;
  const breakdown = computeWordBreakdown(result);
  const { flagged, badgeBySentenceId } = buildFlaggedBadgeMap(result);
  const naturalPct = Math.max(0, Math.round((100 - result.scores.writingPatternIndex) * 100) / 100);

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
  };

  const makeCell = (text: string, bold = false, shaded = false) =>
    new TableCell({
      borders: cellBorder,
      shading: shaded ? { fill: '0F2140', type: ShadingType.CLEAR, color: 'auto' } : undefined,
      children: [
        new Paragraph({
          children: [
            new TextRun({
              text,
              bold,
              color: shaded ? 'FFFFFF' : '0F172A',
              size: 19,
            }),
          ],
        }),
      ],
    });

  const makeRow = (cells: string[], isHeader = false) =>
    new TableRow({
      children: cells.map((c) => makeCell(c, isHeader, isHeader)),
    });

  const summaryTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      makeRow(['Ringkasan Laporan Pola AI', 'Nilai'], true),
      makeRow(['Nama Dokumen', result.metadata.documentName]),
      makeRow(['Tanggal Pemeriksaan', formatDateTimeID(result.metadata.analyzedAt)]),
      makeRow([
        'Estimasi Persentase Indikasi Pola AI',
        result.status === 'ok'
          ? `${result.scores.writingPatternIndex}% (${result.scores.indexLabel}) • Variasi Alami: ${naturalPct}%`
          : 'Data Tidak Mencukupi',
      ]),
      makeRow([
        'Proporsi Highlight Dokumen',
        `Merah: ${breakdown.redPct}% (${result.highlightCounts.red} kalimat) | Kuning: ${breakdown.yellowPct}% (${result.highlightCounts.yellow} kalimat) | Normal: ${breakdown.greenPct}% (${result.highlightCounts.green} kalimat)`,
      ]),
      makeRow([
        'Statistik & Bahasa',
        `${formatNumberID(result.metadata.wordCount)} kata • ${result.metadata.sentenceCount} kalimat • ${result.metadata.paragraphCount} paragraf • ${result.metadata.languageLabel}`,
      ]),
    ],
  });

  // Render Naskah Dokumen dengan Inline Shading Merah/Kuning (maks 180 paragraf agar file .docx tetap ringan)
  const paraMap = new Map<number, SentenceAnalysis[]>();
  for (const s of result.sentences) {
    if (!paraMap.has(s.paragraphIndex)) paraMap.set(s.paragraphIndex, []);
    paraMap.get(s.paragraphIndex)!.push(s);
  }
  const orderedParas = Array.from(paraMap.entries())
    .sort((a, b) => a[0] - b[0])
    .slice(0, 180);

  const manuscriptParagraphs: Paragraph[] = orderedParas.map(([, sList]) => {
    const runs: TextRun[] = [];
    sList.forEach((s, idx) => {
      const badge = badgeBySentenceId.get(s.id);
      if (badge !== undefined) {
        runs.push(
          new TextRun({
            text: `[${badge}] `,
            bold: true,
            superScript: true,
            color: s.level === 'red' ? 'B91C1C' : 'B45309',
            size: 16,
          })
        );
      }
      runs.push(
        new TextRun({
          text: `${s.text}${idx < sList.length - 1 ? ' ' : ''}`,
          shading:
            s.level === 'red'
              ? { fill: 'FEE2E2', type: ShadingType.CLEAR, color: 'auto' }
              : s.level === 'yellow'
                ? { fill: 'FEF3C7', type: ShadingType.CLEAR, color: 'auto' }
                : undefined,
          size: 21,
          color: '0F172A',
        })
      );
    });
    return new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 160, line: 300 },
      children: runs,
    });
  });

  const indicatorTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      makeRow(['Indikator NLP & Statistik', 'Hasil Perhitungan'], true),
      makeRow([
        'A. Sentence Length Analysis',
        `Rata-rata ${ind.sentenceLength.mean} kata | Median ${ind.sentenceLength.median} | SD ${ind.sentenceLength.stdDev} | CV ${ind.sentenceLength.coefficientOfVariation}`,
      ]),
      makeRow([
        'B. Lexical Diversity',
        `TTR ${ind.lexicalDiversity.ttr} | MATTR(50) ${ind.lexicalDiversity.mattr} | MTLD ${ind.lexicalDiversity.mtld} | Root TTR ${ind.lexicalDiversity.rootTtr}`,
      ]),
      makeRow([
        'C. Repetition Analysis',
        `${ind.repetition.repeatedPhrases.length} frasa berulang | ${ind.repetition.repeatedStarters.length} pembuka berulang`,
      ]),
      makeRow([
        'D. Burstiness Analysis',
        `Goh-Barabási ${ind.burstiness.gohBarabasi} | Delta antarkalimat ${ind.burstiness.adjacentDeltaMean} kata | ${ind.burstiness.interpretation}`,
      ]),
      makeRow([
        'E. Transition Word Analysis',
        `${ind.transitionWords.totalCount} kemunculan (${ind.transitionWords.per100Words}/100 kata). Catatan: bukan bukti AI.`,
      ]),
      makeRow([
        'F. N-Gram Analysis',
        `Rasio ulang bigram ${(ind.ngrams.bigramRepetitionRatio * 100).toFixed(1)}% | trigram ${(ind.ngrams.trigramRepetitionRatio * 100).toFixed(1)}%`,
      ]),
      makeRow([
        'G. Paragraph Consistency',
        `Rata-rata ${ind.paragraphConsistency.meanWords} kata/paragraf | CV ${ind.paragraphConsistency.cvWords} | Keseragaman: ${ind.paragraphConsistency.uniformityLevel}`,
      ]),
      makeRow([
        'H. Readability Analysis',
        `${ind.readability.score}% (${ind.readability.category}) — ${ind.readability.methodName}`,
      ]),
      makeRow([
        'I. Text Similarity (TF-IDF)',
        `Rata-rata ${(ind.similarity.meanSimilarity * 100).toFixed(1)}% | Maksimum ${(ind.similarity.maxSimilarity * 100).toFixed(1)}% | ${ind.similarity.highSimilarityPairs.length} pasangan >= 35%`,
      ]),
      makeRow([
        'J. Shannon Entropy',
        `${ind.entropy.shannonWordEntropy} bit/kata (Norm ${ind.entropy.normalizedEntropy}) | Entropi karakter ${ind.entropy.characterEntropy} bit`,
      ]),
    ],
  });

  const findingParagraphs: Paragraph[] =
    flagged.length === 0
      ? [
          new Paragraph({
            text: 'Tidak ditemukan kalimat berstatus Merah atau Kuning berdasarkan indikator lokal.',
          }),
        ]
      : flagged.slice(0, 40).map(
          ({ badge, sentence }) =>
            new Paragraph({
              spacing: { after: 120 },
              children: [
                new TextRun({
                  text: `[#${badge} • ${sentence.level === 'red' ? 'MERAH' : 'KUNING'} • Paragraf ${sentence.paragraphIndex + 1}] `,
                  bold: true,
                  color: sentence.level === 'red' ? 'B91C1C' : 'B45309',
                }),
                new TextRun({ text: `"${sentence.text}"\n` }),
                new TextRun({ text: `Alasan: ${sentence.reasons.join(' ')}\n`, italics: true }),
                new TextRun({ text: `Rekomendasi: ${sentence.recommendation}` }),
              ],
            })
        );

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            children: [
              new TextRun({
                text: 'Academic AI Detector — Laporan Pemeriksaan Pola Penulisan',
                bold: true,
                color: '0F2140',
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 180 },
            children: [
              new TextRun({
                text: `Estimasi Indikasi Pola AI: ${result.scores.writingPatternIndex}% | Variasi Pola Alami: ${naturalPct}%`,
                bold: true,
                color:
                  result.scores.indexCategory === 'perhatian_lebih'
                    ? 'B91C1C'
                    : result.scores.indexCategory === 'tinjau_moderat'
                      ? 'B45309'
                      : '047857',
                size: 26,
              }),
            ],
          }),
          summaryTable,
          new Paragraph({ text: '' }),
          new Paragraph({
            text: 'Naskah Dokumen dengan Penandaan Pola (Highlight Inline)',
            heading: HeadingLevel.HEADING_2,
          }),
          ...manuscriptParagraphs,
          new Paragraph({ text: '' }),
          new Paragraph({
            text: 'Lampiran A — Daftar Rincian Temuan Bernomor',
            heading: HeadingLevel.HEADING_2,
          }),
          ...findingParagraphs,
          new Paragraph({ text: '' }),
          new Paragraph({
            text: 'Lampiran B — Rincian 10 Indikator NLP & Statistik',
            heading: HeadingLevel.HEADING_2,
          }),
          indicatorTable,
          new Paragraph({ text: '' }),
          new Paragraph({ text: 'Kesimpulan & Disclaimer', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: result.conclusion, spacing: { after: 120 } }),
          new Paragraph({
            children: [
              new TextRun({
                text: OFFICIAL_DISCLAIMER,
                italics: true,
                color: '334155',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `${baseName}_Laporan_Academic_AI_Detector.docx`);
}

/**
 * 3. Ekspor Laporan Microsoft Excel (.xlsx) Multi-Sheet menggunakan SheetJS
 */
export function exportReportToExcel(result: AnalysisResult): void {
  const baseName = sanitizeFilename(result.metadata.documentName);
  const wb = XLSX.utils.book_new();
  const ind = result.indicators;
  const breakdown = computeWordBreakdown(result);

  const summaryRows = [
    ['Academic AI Detector — Laporan Analisis Pola Penulisan'],
    [],
    ['IDENTITAS DOKUMEN', ''],
    ['Nama Dokumen', result.metadata.documentName],
    ['Tanggal Pemeriksaan', formatDateTimeID(result.metadata.analyzedAt)],
    ['Sumber Input', formatSourceTypeLabel(result.metadata.sourceType)],
    ['Ukuran File', formatFileSize(result.metadata.fileSizeBytes)],
    ['Bahasa Terdeteksi', `${result.metadata.languageLabel} (${result.metadata.languageConfidence}%)`],
    ['Jumlah Kata', result.metadata.wordCount],
    ['Jumlah Karakter', result.metadata.characterCount],
    ['Jumlah Kalimat', result.metadata.sentenceCount],
    ['Jumlah Paragraf', result.metadata.paragraphCount],
    ['Durasi Pemeriksaan (ms)', result.metadata.durationMs],
    [],
    ['PERSENTASE INDIKASI AI & INDIKATOR (0%–100%)', ''],
    ['Status Evaluasi', result.status === 'ok' ? 'Lengkap' : 'Data Tidak Mencukupi'],
    ['Persentase Indikasi Pola AI (Statistik)', `${result.scores.writingPatternIndex}%`],
    ['Persentase Variasi Pola Alami', `${Math.max(0, Math.round((100 - result.scores.writingPatternIndex) * 100) / 100)}%`],
    ['Proporsi Highlight Merah (% Kata)', `${breakdown.redPct}% (${result.highlightCounts.red} kalimat)`],
    ['Proporsi Highlight Kuning (% Kata)', `${breakdown.yellowPct}% (${result.highlightCounts.yellow} kalimat)`],
    ['Proporsi Pola Normal (% Kata)', `${breakdown.greenPct}% (${result.highlightCounts.green} kalimat)`],
    ['Kategori Hasil', result.scores.indexLabel],
    ['Keseragaman Tulisan', `${result.scores.uniformityScore}%`],
    ['Pengulangan Frasa', `${result.scores.phraseRepetitionScore}%`],
    ['Variasi Kalimat', `${result.scores.sentenceVariationScore}%`],
    ['Keragaman Kosakata', `${result.scores.lexicalDiversityScore}%`],
    ['Keterbacaan', `${result.scores.readabilityScore}%`],
    [],
    ['KESIMPULAN', result.conclusion],
    ['DISCLAIMER', OFFICIAL_DISCLAIMER],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 42 }, { wch: 70 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  const indicatorRows = [
    ['Indikator', 'Metrik', 'Nilai', 'Catatan'],
    ['A. Sentence Length', 'Rata-rata Panjang Kalimat', ind.sentenceLength.mean, 'Kata per kalimat'],
    ['A. Sentence Length', 'Standar Deviasi', ind.sentenceLength.stdDev, 'Sebaran panjang'],
    ['A. Sentence Length', 'Koefisien Variasi (CV)', ind.sentenceLength.coefficientOfVariation, 'SD / Mean'],
    ['B. Lexical Diversity', 'TTR', ind.lexicalDiversity.ttr, 'Unique / Total'],
    ['B. Lexical Diversity', 'MATTR (Window 50)', ind.lexicalDiversity.mattr, 'Tahan variasi panjang teks'],
    ['B. Lexical Diversity', 'MTLD', ind.lexicalDiversity.mtld, 'Rata-rata maju & mundur'],
    ['B. Lexical Diversity', 'Hapax Ratio', ind.lexicalDiversity.hapaxRatio, 'Kata muncul 1 kali'],
    ['C. Repetition', 'Rasio Pengulangan Frasa', ind.repetition.phraseRepetitionRate, 'Berbasis trigram & bigram'],
    ['C. Repetition', 'Rasio Pengulangan Pembuka', ind.repetition.starterRepetitionRate, '2 kata awal kalimat'],
    ['D. Burstiness', 'Goh-Barabási Burstiness', ind.burstiness.gohBarabasi, ind.burstiness.interpretation],
    ['D. Burstiness', 'Delta Antarkalimat Rata-rata', ind.burstiness.adjacentDeltaMean, 'Selisih kata berurutan'],
    ['E. Transition Words', 'Total Kata Penghubung', ind.transitionWords.totalCount, ind.transitionWords.note],
    ['E. Transition Words', 'Kepadatan per 100 Kata', ind.transitionWords.per100Words, 'Frekuensi relatif'],
    ['F. N-Gram', 'Rasio Bigram Berulang', ind.ngrams.bigramRepetitionRatio, 'Proporsi bigram ganda'],
    ['F. N-Gram', 'Rasio Trigram Berulang', ind.ngrams.trigramRepetitionRatio, 'Proporsi trigram ganda'],
    ['G. Paragraph Consistency', 'CV Panjang Paragraf', ind.paragraphConsistency.cvWords, `Keseragaman: ${ind.paragraphConsistency.uniformityLevel}`],
    ['H. Readability', 'Skor Keterbacaan (%)', ind.readability.score, `${ind.readability.methodName} (${ind.readability.category})`],
    ['I. Text Similarity', 'Rata-rata TF-IDF Cosine', ind.similarity.meanSimilarity, `Maks: ${ind.similarity.maxSimilarity}`],
    ['J. Entropy', 'Shannon Entropy Kata (bit)', ind.entropy.shannonWordEntropy, ind.entropy.note],
    ['J. Entropy', 'Normalized Entropy', ind.entropy.normalizedEntropy, 'Skala 0–1'],
  ];
  const wsInd = XLSX.utils.aoa_to_sheet(indicatorRows);
  wsInd['!cols'] = [{ wch: 24 }, { wch: 30 }, { wch: 16 }, { wch: 62 }];
  XLSX.utils.book_append_sheet(wb, wsInd, 'Indikator_NLP');

  const sentRows = [
    ['No', 'Paragraf', 'Status Warna', 'Skor Pola (%)', 'Jumlah Kata', 'Jenis Temuan', 'Indikator', 'Alasan', 'Rekomendasi', 'Teks Kalimat'],
    ...result.sentences.map((s, i) => [
      i + 1,
      s.paragraphIndex + 1,
      s.level === 'red' ? 'Merah' : s.level === 'yellow' ? 'Kuning' : 'Hijau',
      `${s.patternScore}%`,
      s.wordCount,
      s.findingType,
      s.indicatorsUsed.join(', '),
      s.reasons.join(' '),
      s.recommendation,
      s.text,
    ]),
  ];
  const wsSent = XLSX.utils.aoa_to_sheet(sentRows);
  wsSent['!cols'] = [
    { wch: 6 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 28 },
    { wch: 28 },
    { wch: 45 },
    { wch: 45 },
    { wch: 60 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSent, 'Analisis_Kalimat');

  const writingRefRows = [
    ['ANALISIS PENULISAN AKADEMIK', '', '', '', ''],
    ['Kategori', 'Tingkat', 'Lokasi', 'Penjelasan', 'Rekomendasi'],
    ...result.writingAnalysis.issues.map((w) => [
      w.categoryLabel,
      w.severity,
      w.location,
      w.explanation,
      w.recommendation,
    ]),
    [],
    ['PEMERIKSAAN REFERENSI', '', '', '', ''],
    ['No', 'Gaya Terdeteksi', 'Tahun', 'DOI / URL', 'Catatan Kelengkapan & Duplikat'],
    ...result.referenceAnalysis.entries.map((r) => [
      r.id,
      r.detectedStyle,
      r.year ?? '-',
      [...r.dois, ...r.urls].join('; ') || '-',
      [
        r.isDuplicate ? `Duplikat dari #${r.duplicateOfId}` : 'Unik',
        ...r.missingFields,
      ].join(' | '),
    ]),
  ];
  const wsWR = XLSX.utils.aoa_to_sheet(writingRefRows);
  wsWR['!cols'] = [{ wch: 28 }, { wch: 16 }, { wch: 22 }, { wch: 48 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, wsWR, 'Penulisan_Referensi');

  XLSX.writeFile(wb, `${baseName}_Laporan_Academic_AI_Detector.xlsx`);
}

/**
 * 4. Ekspor Laporan CSV (UTF-8 BOM)
 */
export function exportReportToCsv(result: AnalysisResult): void {
  const baseName = sanitizeFilename(result.metadata.documentName);
  const esc = (val: string | number) => {
    const s = String(val).replace(/"/g, '""');
    return `"${s}"`;
  };

  const lines: string[] = [
    ['Ringkasan Laporan Academic AI Detector', result.metadata.documentName].map(esc).join(','),
    ['Tanggal Pemeriksaan', formatDateTimeID(result.metadata.analyzedAt)].map(esc).join(','),
    ['Bahasa', result.metadata.languageLabel].map(esc).join(','),
    ['Jumlah Kata', result.metadata.wordCount].map(esc).join(','),
    ['Persentase Indikasi AI (Statistik)', `${result.scores.writingPatternIndex}%`].map(esc).join(','),
    ['Kategori', result.scores.indexLabel].map(esc).join(','),
    ['Disclaimer', OFFICIAL_DISCLAIMER].map(esc).join(','),
    '',
    [
      'No_Kalimat',
      'Paragraf',
      'Status_Highlight',
      'Skor_Pola',
      'Jumlah_Kata',
      'Jenis_Temuan',
      'Indikator_Digunakan',
      'Alasan_Penandaan',
      'Rekomendasi',
      'Teks_Kalimat',
    ]
      .map(esc)
      .join(','),
    ...result.sentences.map((s, idx) =>
      [
        idx + 1,
        s.paragraphIndex + 1,
        s.level === 'red' ? 'Merah' : s.level === 'yellow' ? 'Kuning' : 'Hijau',
        `${s.patternScore}%`,
        s.wordCount,
        s.findingType,
        s.indicatorsUsed.join('; '),
        s.reasons.join(' '),
        s.recommendation,
        s.text,
      ]
        .map(esc)
        .join(',')
    ),
  ];

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `${baseName}_Laporan_Academic_AI_Detector.csv`);
}

/**
 * 5. Cetak Laporan langsung melalui dialog print browser
 */
export function printCurrentReport(): void {
  if (typeof window !== 'undefined') {
    window.print();
  }
}
