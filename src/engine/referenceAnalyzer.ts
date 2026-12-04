import type {
  ReferenceAnalysisResult,
  ReferenceEntry,
  ReferenceStyle,
} from '../types/analysis';
import { round2 } from './indicators';

const BIBLIOGRAPHY_HEADING_REGEX =
  /^(?:\d+(?:\.\d+)*\.?\s*)?(?:daftar\s+pustaka|daftar\s+referensi|daftar\s+rujukan|referensi|kepustakaan|references|bibliography|works\s+cited)\s*:?$/i;

const DOI_REGEX = /\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/gi;
const URL_REGEX = /\b(https?:\/\/[^\s<>()[\]"']+)/gi;

function cleanTrailingPunct(value: string): string {
  return value.replace(/[.,;:)\]]+$/, '');
}

function extractDois(text: string): string[] {
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  DOI_REGEX.lastIndex = 0;
  while ((match = DOI_REGEX.exec(text)) !== null) {
    found.add(cleanTrailingPunct(match[1]));
  }
  return Array.from(found);
}

function extractUrls(text: string): string[] {
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  URL_REGEX.lastIndex = 0;
  while ((match = URL_REGEX.exec(text)) !== null) {
    found.add(cleanTrailingPunct(match[1]));
  }
  return Array.from(found);
}

function detectEntryStyle(entry: string): ReferenceStyle {
  const trimmed = entry.trim();
  // IEEE: diawali [1], [2], dst.
  if (/^\[\d+\]\s+/.test(trimmed)) {
    return 'IEEE';
  }
  // Vancouver: diawali "1." atau "1)" dan lazimnya tahun berada di tengah/akhir tanpa kurung setelah penulis (mis. 2022;14(2):10-20)
  if (
    /^\d+[.)]\s+/.test(trimmed) &&
    (/\b(?:19|20)\d{2}\s*;\s*\d+/.test(trimmed) || !/^[A-Za-zÀ-ÿ\s,-]+\((?:19|20)\d{2}/.test(trimmed))
  ) {
    return 'Vancouver';
  }
  // APA: Penulis, A. B. (2023). Judul...
  if (/^[^\n(]{2,80}\((?:19|20)\d{2}[a-z]?(?:,\s*[A-Za-z0-9\s]+)?\)\./.test(trimmed)) {
    return 'APA';
  }
  // Chicago / Harvard: Penulis. 2023. atau Penulis (2023) tanpa titik setelah tahun
  if (
    /^[^\n.]{2,80}\.\s*(?:19|20)\d{2}[a-z]?\./.test(trimmed) ||
    /^[^\n(]{2,80}\((?:19|20)\d{2}[a-z]?\)\s+/.test(trimmed)
  ) {
    return 'Chicago/Harvard';
  }
  return 'Tidak Terklasifikasi';
}

function normalizeForDuplicateCheck(entry: string): string {
  return entry
    .toLowerCase()
    .replace(/^\[\d+\]\s*/, '')
    .replace(/^\d+[.)]\s*/, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter((w) => w.length >= 3));
  const setB = new Set(b.split(' ').filter((w) => w.length >= 3));
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

function countInTextCitations(fullText: string): number {
  // Deteksi pola sitasi (Penulis, 2020) atau [1], [2, 3]
  const authorYearMatches =
    fullText.match(/\([A-ZÀ-Ý][A-Za-zÀ-ÿ\s.&,-]{1,45},\s*(?:19|20)\d{2}[a-z]?(?:;\s*[^)]{3,50})?\)/g) ??
    [];
  const bracketNumMatches = fullText.match(/\[\d+(?:\s*[-,–]\s*\d+)*\]/g) ?? [];
  return authorYearMatches.length + bracketNumMatches.length;
}

/**
 * Mengidentifikasi daftar pustaka, DOI, URL, duplikasi, konsistensi gaya, dan kelengkapan pola referensi
 * sepenuhnya secara lokal tanpa verifikasi ke server eksternal.
 */
export function analyzeReferences(rawText: string): ReferenceAnalysisResult {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim());

  // 1. Cari heading Daftar Pustaka / References
  let headingIdx = -1;
  let sectionHeading: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    if (BIBLIOGRAPHY_HEADING_REGEX.test(lines[i])) {
      headingIdx = i;
      sectionHeading = lines[i];
      break;
    }
  }

  let candidateEntries: string[] = [];

  if (headingIdx >= 0) {
    // Gabungkan baris terputus (misal hasil ekstraksi PDF) menjadi entri referensi utuh
    const sectionLines = lines.slice(headingIdx + 1);
    let current = '';

    const looksLikeNewEntry = (line: string): boolean => {
      if (/^\[\d+\]\s+/.test(line)) return true;
      if (/^\d+[.)]\s+[A-ZÀ-Ý]/.test(line)) return true;
      if (/^[A-ZÀ-Ý][A-Za-zÀ-ÿ'-]+,\s+[A-ZÀ-Ý]/.test(line)) return true;
      if (/^[A-ZÀ-Ý][A-Za-zÀ-ÿ\s.-]{2,40}\((?:19|20)\d{2}/.test(line)) return true;
      return false;
    };

    for (const line of sectionLines) {
      if (!line) {
        if (current.trim().length > 0) {
          candidateEntries.push(current.trim());
          current = '';
        }
        continue;
      }
      // Hentikan bila muncul bagian lampiran baru
      if (/^(?:lampiran|appendix|biodata\s+penulis)\b/i.test(line)) {
        break;
      }
      if (current && looksLikeNewEntry(line)) {
        candidateEntries.push(current.trim());
        current = line;
      } else {
        current = current ? `${current} ${line}` : line;
      }
    }
    if (current.trim().length > 0) {
      candidateEntries.push(current.trim());
    }
  } else {
    // Jika tidak ada heading eksplisit, deteksi baris yang sangat kuat berbentuk entri daftar pustaka
    for (const line of lines) {
      if (
        line.length >= 35 &&
        ((/^\[\d+\]\s+/.test(line) && /\b(?:19|20)\d{2}\b/.test(line)) ||
          (/^[A-ZÀ-Ý][A-Za-zÀ-ÿ'-]+,\s+[A-ZÀ-Ý].*\((?:19|20)\d{2}[a-z]?\)/.test(line)) ||
          DOI_REGEX.test(line))
      ) {
        DOI_REGEX.lastIndex = 0;
        candidateEntries.push(line);
      }
    }
  }

  // Filter entri sangat pendek yang bukan referensi
  candidateEntries = candidateEntries.filter((e) => e.length >= 20);

  // Kumpulkan DOI dan URL dari seluruh dokumen juga (agar tetap teridentifikasi meski belum ada section Daftar Pustaka)
  const docWideDois = new Set<string>(extractDois(rawText));
  const docWideUrls = new Set<string>(extractUrls(rawText));

  const entries: ReferenceEntry[] = [];
  const normalizedList: string[] = [];

  candidateEntries.forEach((rawEntry, idx) => {
    const id = idx + 1;
    const style = detectEntryStyle(rawEntry);
    const yearMatch = rawEntry.match(/\b((?:19|20)\d{2})[a-z]?\b/);
    const year = yearMatch ? yearMatch[1] : null;
    const dois = extractDois(rawEntry);
    const urls = extractUrls(rawEntry);
    dois.forEach((d) => docWideDois.add(d));
    urls.forEach((u) => docWideUrls.add(u));

    // Deteksi duplikat (exact normalized atau Jaccard >= 0.82 atau DOI identik)
    const norm = normalizeForDuplicateCheck(rawEntry);
    let isDuplicate = false;
    let duplicateOfId: number | null = null;

    for (let prevIdx = 0; prevIdx < entries.length; prevIdx++) {
      const prevEntry = entries[prevIdx];
      const sameDoi =
        dois.length > 0 &&
        prevEntry.dois.some((d) =>
          dois.some((curD) => curD.toLowerCase() === d.toLowerCase())
        );
      if (
        sameDoi ||
        (norm.length > 15 && norm === normalizedList[prevIdx]) ||
        jaccardSimilarity(norm, normalizedList[prevIdx]) >= 0.82
      ) {
        isDuplicate = true;
        duplicateOfId = prevEntry.id;
        break;
      }
    }
    normalizedList.push(norm);

    // Evaluasi kelengkapan informasi secara struktural (pola teks)
    const missingFields: string[] = [];
    if (!year) {
      missingFields.push('Tahun terbit tidak terdeteksi');
    }
    const wordCount = rawEntry.split(/\s+/).length;
    if (wordCount < 7) {
      missingFields.push('Entri terlalu singkat (kemungkinan tidak lengkap)');
    }
    if (!/^[A-ZÀ-Ý[]/.test(rawEntry.trim())) {
      missingFields.push('Nama penulis / penomoran awal tidak standar');
    }
    const hasTitleLikeSegment =
      /\.\s+[^.]{10,}\./.test(rawEntry) || /"[^"]{8,}"/.test(rawEntry) || /“[^”]{8,}”/.test(rawEntry);
    if (!hasTitleLikeSegment && wordCount < 14) {
      missingFields.push('Struktur judul / sumber publikasi kurang jelas');
    }
    const hasPublicationOrIdentifier =
      dois.length > 0 ||
      urls.length > 0 ||
      /\b(?:vol\.?|no\.?|pp\.?|hlm\.?|hal\.?|press|university|universitas|journal|jurnal|proceedings|prosiding|penerbit|publisher)\b/i.test(
        rawEntry
      ) ||
      /\d+\s*\(\d+\)/.test(rawEntry);
    if (!hasPublicationOrIdentifier) {
      missingFields.push('Sumber penerbit/jurnal, volume/halaman, atau DOI/URL belum terlihat');
    }

    entries.push({
      id,
      rawText: rawEntry,
      detectedStyle: style,
      year,
      dois,
      urls,
      isDuplicate,
      duplicateOfId,
      missingFields,
      completenessStatus: missingFields.length === 0 ? 'lengkap_secara_pola' : 'kurang_lengkap',
    });
  });

  // Hitung distribusi gaya dan konsistensi format
  const styleCounts = new Map<ReferenceStyle, number>();
  for (const e of entries) {
    styleCounts.set(e.detectedStyle, (styleCounts.get(e.detectedStyle) ?? 0) + 1);
  }

  const styleDistribution = Array.from(styleCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([style, count]) => ({ style, count }));

  const dominantStyle: ReferenceStyle =
    styleDistribution.length > 0 ? styleDistribution[0].style : 'Tidak Terklasifikasi';

  const classifiedEntries = entries.filter((e) => e.detectedStyle !== 'Tidak Terklasifikasi');
  let consistencyScore = 0;
  let consistencyNote = 'Belum ditemukan daftar pustaka untuk dianalisis konsistensinya.';

  if (entries.length > 0) {
    const dominantCount = styleDistribution[0]?.count ?? 0;
    const rawDominance = dominantCount / entries.length;
    const classifiedRatio = classifiedEntries.length / entries.length;
    consistencyScore = round2((rawDominance * 0.7 + classifiedRatio * 0.3) * 100);

    if (styleDistribution.length === 1 && dominantStyle !== 'Tidak Terklasifikasi') {
      consistencyNote = `Seluruh ${entries.length} entri mengikuti pola gaya ${dominantStyle} secara konsisten.`;
    } else if (dominantStyle === 'Tidak Terklasifikasi') {
      consistencyNote =
        'Sebagian besar entri tidak cocok dengan pola standar APA, IEEE, Vancouver, atau Chicago/Harvard. Periksa kembali format penulisan daftar pustaka.';
    } else {
      const mixed = styleDistribution.map((s) => `${s.style} (${s.count})`).join(', ');
      consistencyNote = `Gaya dominan adalah ${dominantStyle}, namun terdeteksi pencampuran format: ${mixed}. Seragamkan seluruh entri ke satu pedoman sitasi.`;
    }
  }

  return {
    bibliographyDetected: headingIdx >= 0 || entries.length > 0,
    sectionHeading,
    totalEntries: entries.length,
    entries,
    uniqueDois: Array.from(docWideDois),
    uniqueUrls: Array.from(docWideUrls),
    duplicateCount: entries.filter((e) => e.isDuplicate).length,
    incompleteCount: entries.filter((e) => e.completenessStatus === 'kurang_lengkap').length,
    dominantStyle,
    styleDistribution,
    consistencyScore,
    consistencyNote,
    inTextCitationCount: countInTextCitations(rawText),
    verificationNotice:
      'Pemeriksaan referensi dilakukan 100% secara lokal berdasarkan analisis pola teks, struktur sitasi, DOI, dan URL. Aplikasi ini TIDAK terhubung ke database eksternal (seperti CrossRef, Scopus, atau Google Scholar), sehingga tidak mengklaim bahwa suatu referensi terbukti valid atau benar-benar terbit secara faktual. Gunakan tombol "Buka DOI" untuk memverifikasi secara langsung di browser.',
  };
}
