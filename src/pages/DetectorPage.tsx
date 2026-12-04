import { useMemo, useRef, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardPaste,
  Eye,
  FileText,
  FileUp,
  Info,
  Languages,
  ListFilter,
  Loader2,
  ScanText,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ExportBar } from '../components/ExportBar';
import { PercentageRing } from '../components/PercentageRing';
import { SAMPLE_DOCUMENTS } from '../data/sampleDocuments';
import { detectLanguage, parseDocument } from '../engine/tokenizer';
import {
  DocumentExtractionError,
  extractDocumentFromFile,
} from '../extractors/documentExtractor';
import type {
  AnalysisResult,
  AppSettings,
  DocumentSourceType,
  HighlightLevel,
  NavMenuKey,
  SentenceAnalysis,
} from '../types/analysis';
import {
  formatDateTimeID,
  formatFileSize,
  formatNumberID,
  formatSourceTypeLabel,
} from '../utils/formatters';

interface DetectorPageProps {
  settings: AppSettings;
  result: AnalysisResult | null;
  isAnalyzing: boolean;
  onRunAnalysis: (payload: {
    text: string;
    documentName: string;
    sourceType: DocumentSourceType;
    fileSizeBytes: number;
    pageCount?: number;
  }) => Promise<void>;
  onNavigate: (menu: NavMenuKey) => void;
}

type SidebarTab = 'findings' | 'inspector' | 'metrics';

export function DetectorPage({
  settings,
  result,
  isAnalyzing,
  onRunAnalysis,
  onNavigate,
}: DetectorPageProps) {
  const [inputMode, setInputMode] = useState<'paste' | 'upload'>('paste');
  const [inputExpanded, setInputExpanded] = useState<boolean>(true);
  const [text, setText] = useState<string>('');
  const [documentName, setDocumentName] = useState<string>('Dokumen_Teks_Langsung.txt');
  const [sourceType, setSourceType] = useState<DocumentSourceType>('paste');
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number | undefined>(undefined);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [warningBanner, setWarningBanner] = useState<string | null>(null);
  const [ocrRequiredBanner, setOcrRequiredBanner] = useState<boolean>(false);

  // Kontrol tampilan laporan gaya Turnitin
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('findings');
  const [visibleLayers, setVisibleLayers] = useState<Record<HighlightLevel, boolean>>({
    red: true,
    yellow: true,
    green: false,
  });
  const [selectedSentenceId, setSelectedSentenceId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);
  const sentenceRefs = useRef<Record<number, HTMLSpanElement | null>>({});

  // Statistik preview secara real-time sebelum analisis dijalankan
  const livePreviewStats = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      return {
        wordCount: 0,
        characterCount: 0,
        sentenceCount: 0,
        paragraphCount: 0,
        languageLabel: 'Belum Terdeteksi',
        languageConfidence: 0,
        computedBytes: fileSizeBytes,
      };
    }
    const parsed = parseDocument(trimmed);
    const lang = detectLanguage(parsed.allNormalizedWords);
    const byteSize =
      sourceType === 'paste' ? new TextEncoder().encode(trimmed).length : fileSizeBytes;
    return {
      wordCount: parsed.allWords.length,
      characterCount: parsed.characterCount,
      sentenceCount: parsed.sentences.length,
      paragraphCount: parsed.paragraphs.length,
      languageLabel: lang.label,
      languageConfidence: lang.confidence,
      computedBytes: byteSize,
    };
  }, [text, fileSizeBytes, sourceType]);

  const handleFileProcess = async (file: File) => {
    setErrorBanner(null);
    setWarningBanner(null);
    setOcrRequiredBanner(false);
    setIsExtracting(true);

    try {
      const extracted = await extractDocumentFromFile(file, settings.maxFileSizeMB);
      setDocumentName(extracted.documentName);
      setSourceType(extracted.sourceType);
      setFileSizeBytes(extracted.fileSizeBytes);
      setPageCount(extracted.pageCount);
      setWarningBanner(extracted.warning ?? null);

      if (extracted.requiresOCR) {
        setText('');
        setOcrRequiredBanner(true);
        return;
      }

      if (!extracted.text.trim()) {
        setText('');
        setErrorBanner(
          `Dokumen "${extracted.documentName}" berhasil dibaca, tetapi tidak mengandung teks yang dapat dianalisis.`
        );
        return;
      }

      setText(extracted.text);
    } catch (err) {
      if (err instanceof DocumentExtractionError) {
        setErrorBanner(err.message);
      } else {
        setErrorBanner(
          err instanceof Error ? err.message : 'Gagal membaca dokumen yang diunggah.'
        );
      }
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileProcess(file);
    }
  };

  const handlePasteFromClipboard = async () => {
    setErrorBanner(null);
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText.trim()) {
        setErrorBanner('Clipboard Anda saat ini kosong.');
        return;
      }
      setText(clipText);
      setSourceType('paste');
      setDocumentName('Dokumen_Teks_Langsung.txt');
      setFileSizeBytes(new TextEncoder().encode(clipText).length);
      setPageCount(undefined);
      setOcrRequiredBanner(false);
    } catch {
      setErrorBanner(
        'Browser membatasi akses otomatis ke clipboard. Silakan tempel teks langsung menggunakan Ctrl+V.'
      );
    }
  };

  const handleLoadSample = (sampleId: string) => {
    const found = SAMPLE_DOCUMENTS.find((s) => s.id === sampleId);
    if (!found) return;
    setErrorBanner(null);
    setWarningBanner(null);
    setOcrRequiredBanner(false);
    setText(found.text);
    setDocumentName(found.documentName);
    setSourceType('paste');
    setFileSizeBytes(new TextEncoder().encode(found.text).length);
    setPageCount(undefined);
    setInputMode('paste');
  };

  const handleClear = () => {
    setText('');
    setDocumentName('Dokumen_Teks_Langsung.txt');
    setSourceType('paste');
    setFileSizeBytes(0);
    setPageCount(undefined);
    setErrorBanner(null);
    setWarningBanner(null);
    setOcrRequiredBanner(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyzeClick = async () => {
    setErrorBanner(null);
    if (!text.trim()) {
      setErrorBanner(
        'Teks dokumen masih kosong. Silakan tempel teks atau unggah file DOCX, PDF, atau TXT terlebih dahulu.'
      );
      return;
    }

    const bytes =
      sourceType === 'paste' ? new TextEncoder().encode(text).length : fileSizeBytes;

    await onRunAnalysis({
      text,
      documentName,
      sourceType,
      fileSizeBytes: bytes,
      pageCount,
    });

    setSelectedSentenceId(null);
    setSidebarTab('findings');
    setVisibleLayers({ red: true, yellow: true, green: false });
    // Jika teks cukup panjang untuk analisis penuh, tutup otomatis form input agar tampilan laporan gaya Turnitin langsung fokus penuh
    const quickWords = parseDocument(text).allWords.length;
    if (quickWords >= 50) {
      setInputExpanded(false);
    }
    setTimeout(() => {
      resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  // Hitung proporsi kata per kategori highlight (gaya Turnitin qualifying prose breakdown)
  const wordBreakdown = useMemo(() => {
    if (!result || result.sentences.length === 0) {
      return { redPct: 0, yellowPct: 0, greenPct: 0, redWords: 0, yellowWords: 0, greenWords: 0 };
    }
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
  }, [result]);

  // Daftar temuan bernomor (Merah lalu Kuning, sesuai urutan kemunculan di dokumen)
  const flaggedPassages = useMemo(() => {
    if (!result) return [];
    return result.sentences
      .filter((s) => s.level === 'red' || s.level === 'yellow')
      .map((s, idx) => ({
        badgeNumber: idx + 1,
        sentence: s,
      }));
  }, [result]);

  const badgeNumberBySentenceId = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of flaggedPassages) {
      map.set(item.sentence.id, item.badgeNumber);
    }
    return map;
  }, [flaggedPassages]);

  // Kalimat aktif yang sedang diinspeksi
  const activeSentence: SentenceAnalysis | null = useMemo(() => {
    if (!result || result.sentences.length === 0) return null;
    if (selectedSentenceId !== null) {
      return result.sentences.find((s) => s.id === selectedSentenceId) ?? result.sentences[0];
    }
    return flaggedPassages[0]?.sentence ?? result.sentences[0];
  }, [result, selectedSentenceId, flaggedPassages]);

  // Kelompokkan seluruh kalimat berdasarkan paragraf untuk rendering kertas dokumen utuh gaya Turnitin
  const paragraphsWithSentences = useMemo(() => {
    if (!result) return [];
    const grouped = new Map<number, SentenceAnalysis[]>();
    for (const s of result.sentences) {
      if (!grouped.has(s.paragraphIndex)) grouped.set(s.paragraphIndex, []);
      grouped.get(s.paragraphIndex)!.push(s);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0] - b[0]);
  }, [result]);

  const focusSentenceOnPaper = (sentenceId: number, openInspector = true) => {
    setSelectedSentenceId(sentenceId);
    if (openInspector) setSidebarTab('inspector');
    const el = sentenceRefs.current[sentenceId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const stepFlagged = (delta: -1 | 1) => {
    if (flaggedPassages.length === 0) return;
    const currentIdx = flaggedPassages.findIndex(
      (f) => f.sentence.id === activeSentence?.id
    );
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + delta + flaggedPassages.length) % flaggedPassages.length;
    focusSentenceOnPaper(flaggedPassages[nextIdx].sentence.id, true);
  };

  const toggleLayer = (level: HighlightLevel) => {
    setVisibleLayers((prev) => ({ ...prev, [level]: !prev[level] }));
  };

  const getInlinePaperHighlightClass = (level: HighlightLevel, isSelected: boolean) => {
    const activeRing = isSelected
      ? ' ring-2 ring-[#0F2140] dark:ring-sky-400 rounded-xs shadow-xs'
      : '';
    if (!visibleLayers[level]) {
      return `hover:bg-slate-100 dark:hover:bg-slate-800/70 rounded-xs${activeRing}`;
    }
    if (level === 'red') {
      return `bg-red-200/75 text-slate-950 decoration-red-500 underline decoration-2 underline-offset-4 hover:bg-red-200 dark:bg-red-500/30 dark:text-red-50 dark:decoration-red-400 rounded-xs${activeRing}`;
    }
    if (level === 'yellow') {
      return `bg-amber-200/70 text-slate-950 decoration-amber-500 underline decoration-2 underline-offset-4 hover:bg-amber-200 dark:bg-amber-500/28 dark:text-amber-50 dark:decoration-amber-400 rounded-xs${activeRing}`;
    }
    return `bg-emerald-100/80 text-slate-900 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-50 rounded-xs${activeRing}`;
  };

  const naturalPct = result
    ? Math.max(0, Math.round((100 - result.scores.writingPatternIndex) * 100) / 100)
    : 0;

  return (
    <div className="space-y-5">
      {/* Collapsible Input Panel — Collapse ringkas setelah analisis selesai agar ruang kerja mirip Turnitin Studio */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-[#0F2140] dark:text-white">
              {result && !inputExpanded
                ? `Dokumen Aktif: ${result.metadata.documentName}`
                : 'Input Dokumen Akademik'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {result && !inputExpanded
                ? 'Klik "Ubah / Unggah Dokumen" untuk memeriksa naskah lain atau menyunting teks.'
                : 'Tempel teks atau unggah DOCX, PDF, dan TXT. Seluruh ekstraksi dan perhitungan NLP berjalan lokal di browser.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {result && (
              <button
                type="button"
                onClick={() => setInputExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0F2140] transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 cursor-pointer"
              >
                {inputExpanded ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>Sembunyikan Panel Input</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>Ubah / Unggah Dokumen</span>
                  </>
                )}
              </button>
            )}

            {inputExpanded && (
              <div
                role="tablist"
                aria-label="Metode input dokumen"
                className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'paste'}
                  onClick={() => setInputMode('paste')}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    inputMode === 'paste'
                      ? 'bg-white text-[#0F2140] shadow-xs dark:bg-slate-950 dark:text-sky-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Tempel Teks</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'upload'}
                  onClick={() => setInputMode('upload')}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    inputMode === 'upload'
                      ? 'bg-white text-[#0F2140] shadow-xs dark:bg-slate-950 dark:text-sky-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <FileUp className="h-3.5 w-3.5" />
                  <span>Upload Dokumen</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {inputExpanded && (
          <div className="border-t border-slate-100 px-5 pb-5 pt-4 dark:border-slate-800 sm:px-6 sm:pb-6">
            {/* Upload Zone */}
            {inputMode === 'upload' && (
              <div className="mb-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition cursor-pointer ${
                    isDragging
                      ? 'border-[#1E3A6E] bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                      : 'border-slate-300 bg-slate-50/70 hover:border-[#1E3A6E]/60 hover:bg-slate-100/60 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-sky-500/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".docx,.pdf,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileProcess(f);
                    }}
                    className="hidden"
                    aria-label="Unggah file dokumen DOCX, PDF, atau TXT"
                  />
                  {isExtracting ? (
                    <Loader2 className="h-10 w-10 animate-spin text-[#1E3A6E] dark:text-sky-400" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F2140]/10 text-[#0F2140] dark:bg-sky-500/15 dark:text-sky-300">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                  )}
                  <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                    {isExtracting
                      ? 'Mengekstrak teks dokumen secara lokal...'
                      : 'Seret & lepaskan dokumen ke sini, atau klik untuk memilih file'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Mendukung format <span className="font-semibold">DOCX</span>,{' '}
                    <span className="font-semibold">PDF</span>, dan{' '}
                    <span className="font-semibold">TXT</span> • Batas aman hingga{' '}
                    {settings.maxFileSizeMB} MB
                  </p>
                </div>
              </div>
            )}

            {/* Alerts: OCR / Error / Warning */}
            {ocrRequiredBanner && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-100"
              >
                <div className="flex items-start gap-3">
                  <ScanText className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h3 className="font-semibold">Dokumen PDF Memerlukan OCR</h3>
                    <p className="mt-1 text-xs leading-relaxed">
                      File PDF <strong>{documentName}</strong> ({pageCount ?? 0} halaman) tidak
                      memiliki lapisan teks yang dapat diekstrak (kemungkinan hasil
                      pemindaian/gambar). Silakan konversi PDF menggunakan perangkat OCR terlebih
                      dahulu atau salin teksnya melalui tab <em>Tempel Teks</em>.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {errorBanner && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span>{errorBanner}</span>
                </div>
              </div>
            )}

            {warningBanner && (
              <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-200">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                  <span>{warningBanner}</span>
                </div>
              </div>
            )}

            {/* Textarea & Quick Samples */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="doc-name-input"
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Nama Dokumen:
                  </label>
                  <input
                    id="doc-name-input"
                    type="text"
                    value={documentName}
                    onChange={(e) => setDocumentName(e.target.value)}
                    className="w-60 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-[#1E3A6E] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    <span>Tempel Clipboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={!text && !errorBanner && !ocrRequiredBanner}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Bersihkan</span>
                  </button>
                </div>
              </div>

              <textarea
                id="document-text-input"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (sourceType !== 'paste' && e.target.value === '') {
                    setSourceType('paste');
                  }
                  setOcrRequiredBanner(false);
                }}
                rows={inputMode === 'upload' ? 7 : 10}
                placeholder="Tempelkan teks naskah akademik berbahasa Indonesia atau Inggris di sini (minimal 50 kata dan 3 kalimat untuk analisis statistik lengkap), atau unggah file melalui tab Upload Dokumen..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A6E]/15 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-sky-500 dark:focus:bg-slate-950"
              />

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Muat contoh uji cepat:
                </span>
                {SAMPLE_DOCUMENTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSample(sample.id)}
                    title={sample.description}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 transition hover:border-[#1E3A6E]/40 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Document Preview Stats */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Jumlah Kata
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#0F2140] dark:text-white">
                  {formatNumberID(livePreviewStats.wordCount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Jumlah Karakter
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#0F2140] dark:text-white">
                  {formatNumberID(livePreviewStats.characterCount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Jumlah Kalimat
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#0F2140] dark:text-white">
                  {formatNumberID(livePreviewStats.sentenceCount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Jumlah Paragraf
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#0F2140] dark:text-white">
                  {formatNumberID(livePreviewStats.paragraphCount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Ukuran File
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#0F2140] dark:text-white">
                  {formatFileSize(livePreviewStats.computedBytes)}
                  {pageCount ? ` (${pageCount} hal)` : ''}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <Languages className="h-3 w-3" />
                  <span>Deteksi Bahasa</span>
                </div>
                <div className="mt-0.5 truncate text-sm font-bold text-[#0F2140] dark:text-sky-300">
                  {livePreviewStats.languageLabel}
                </div>
              </div>
            </div>

            {/* Analyze Button */}
            <div className="mt-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menjalankan 10 indikator NLP & statistik, analisis penulisan, dan pemeriksaan
                referensi secara lokal.
              </p>
              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={isAnalyzing || isExtracting || !text.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2140] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162D54] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menganalisis di Browser...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Analisis Dokumen</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* TURNITIN-STYLE REPORT STUDIO (SPLIT-PANE DOCUMENT SHEET + REPORT RAIL) */}
      {/* ===================================================================== */}
      {result && (
        <div ref={resultsAnchorRef} className="space-y-5">
          {result.status === 'insufficient_data' ? (
            <section className="rounded-2xl border border-amber-300 bg-amber-50 p-6 dark:border-amber-700/70 dark:bg-amber-950/40">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <h3 className="text-base font-bold text-amber-950 dark:text-amber-100">
                    Status: Data Tidak Mencukupi
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
                    {result.insufficientReason}
                  </p>
                  <p className="mt-2 text-xs text-amber-800/90 dark:text-amber-300/90">
                    Statistik terdeteksi: {result.metadata.wordCount} kata,{' '}
                    {result.metadata.sentenceCount} kalimat, {result.metadata.paragraphCount}{' '}
                    paragraf ({result.metadata.languageLabel}).
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <>
              {/* Report Studio Top Action Strip */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2140] px-2.5 py-1 font-bold text-white dark:bg-sky-600">
                    <span>Laporan Pemeriksaan</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {result.metadata.documentName}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {formatNumberID(result.metadata.wordCount)} kata •{' '}
                    {result.metadata.sentenceCount} kalimat • {result.metadata.languageLabel}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {result.metadata.durationMs} ms
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <ExportBar result={result} />
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="no-print inline-flex items-center gap-1.5 rounded-lg border border-[#0F2140]/20 bg-[#0F2140]/5 px-3 py-1.5 text-xs font-semibold text-[#0F2140] hover:bg-[#0F2140]/10 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300 cursor-pointer"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Grafik Lengkap</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Main Split-Pane Studio: Left Academic Paper Sheet + Right Report Sidebar */}
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
                {/* LEFT PANE: Academic Paper Sheet (Turnitin Document Canvas) */}
                <section className="rounded-2xl border border-slate-200 bg-slate-100/80 p-3 dark:border-slate-800 dark:bg-slate-950/80 sm:p-5 xl:col-span-8">
                  {/* Paper Canvas Header Bar */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-600 dark:text-slate-400">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Pratinjau Dokumen Interaktif
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-red-400" />
                        Perhatian Lebih ({result.highlightCounts.red})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
                        Perlu Ditinjau ({result.highlightCounts.yellow})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-emerald-400" />
                        Normal ({result.highlightCounts.green})
                      </span>
                    </div>
                    <span className="italic">
                      Klik kalimat berwarna untuk membuka detail inspeksi →
                    </span>
                  </div>

                  {/* Realistic Paper Page */}
                  <article className="mx-auto min-h-[560px] max-h-[760px] overflow-y-auto rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:px-10 sm:py-10">
                    {/* Document Masthead on Sheet */}
                    <header className="mb-6 border-b border-slate-200 pb-4 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#0F2140] dark:text-white">
                          {result.metadata.documentName}
                        </h3>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {formatSourceTypeLabel(result.metadata.sourceType)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        Diperiksa pada {formatDateTimeID(result.metadata.analyzedAt)} •{' '}
                        {formatNumberID(result.metadata.wordCount)} kata •{' '}
                        {result.metadata.paragraphCount} paragraf •{' '}
                        {result.metadata.languageLabel}
                      </p>
                    </header>

                    {/* Continuous Academic Prose with Inline Turnitin-Style Highlights & Numbered Markers */}
                    <div className="space-y-5 text-[15px] leading-8 text-slate-800 dark:text-slate-200">
                      {paragraphsWithSentences.map(([pIdx, sList]) => (
                        <p key={pIdx} className="text-justify">
                          {sList.map((s, sPos) => {
                            const isSelected = activeSentence?.id === s.id;
                            const badgeNo = badgeNumberBySentenceId.get(s.id);
                            const showBadge =
                              badgeNo !== undefined && visibleLayers[s.level];

                            return (
                              <span
                                key={s.id}
                                ref={(el) => {
                                  sentenceRefs.current[s.id] = el;
                                }}
                                onClick={() => focusSentenceOnPaper(s.id, true)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    focusSentenceOnPaper(s.id, true);
                                  }
                                }}
                                className={`cursor-pointer px-0.5 py-0.5 transition-colors ${getInlinePaperHighlightClass(
                                  s.level,
                                  isSelected
                                )}`}
                              >
                                {showBadge && (
                                  <sup
                                    className={`mr-1 inline-flex h-4 min-w-4 items-center justify-center rounded-xs px-1 text-[10px] font-bold text-white select-none ${
                                      s.level === 'red' ? 'bg-red-600' : 'bg-amber-600'
                                    }`}
                                  >
                                    {badgeNo}
                                  </sup>
                                )}
                                {s.text}
                                {sPos < sList.length - 1 ? ' ' : ''}
                              </span>
                            );
                          })}
                        </p>
                      ))}
                    </div>
                  </article>
                </section>

                {/* RIGHT PANE: Sticky Turnitin-Style Overview & Inspection Sidebar */}
                <aside className="xl:sticky xl:top-20 xl:col-span-4">
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    {/* Top Score Banner (Turnitin AI Writing Overview Card) */}
                    <div className="border-b border-slate-200 bg-slate-50/90 p-5 dark:border-slate-800 dark:bg-slate-950/70">
                      <div className="flex items-center gap-4">
                        <PercentageRing
                          percentage={result.scores.writingPatternIndex}
                          category={result.scores.indexCategory}
                          size={88}
                          strokeWidth={8}
                          label="Pola AI"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                            Hasil Pemeriksaan Pola AI
                          </div>
                          <div className="mt-0.5 flex items-baseline gap-2">
                            <span className="text-2xl font-extrabold text-[#0F2140] dark:text-white">
                              {result.scores.writingPatternIndex}%
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                result.scores.indexCategory === 'perhatian_lebih'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                  : result.scores.indexCategory === 'tinjau_moderat'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              }`}
                            >
                              {result.scores.indexLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                            Variasi pola alami:{' '}
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              {naturalPct}%
                            </strong>{' '}
                            • Estimasi statistik lokal
                          </p>
                        </div>
                      </div>

                      {/* Segmented Composition Bar */}
                      <div className="mt-4">
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          {wordBreakdown.redPct > 0 && (
                            <div
                              className="h-full bg-red-600 transition-all"
                              style={{ width: `${wordBreakdown.redPct}%` }}
                              title={`Perhatian Lebih (Merah): ${wordBreakdown.redPct}% kata`}
                            />
                          )}
                          {wordBreakdown.yellowPct > 0 && (
                            <div
                              className="h-full bg-amber-500 transition-all"
                              style={{ width: `${wordBreakdown.yellowPct}%` }}
                              title={`Perlu Ditinjau (Kuning): ${wordBreakdown.yellowPct}% kata`}
                            />
                          )}
                          {wordBreakdown.greenPct > 0 && (
                            <div
                              className="h-full bg-emerald-500 transition-all"
                              style={{ width: `${wordBreakdown.greenPct}%` }}
                              title={`Pola Normal (Hijau): ${wordBreakdown.greenPct}% kata`}
                            />
                          )}
                        </div>

                        {/* Interactive Highlight Layer Checkboxes (Turnitin Layer Filter) */}
                        <div className="mt-3 space-y-1.5">
                          {[
                            {
                              key: 'red' as const,
                              dot: 'bg-red-600',
                              label: 'Pola Perhatian Lebih (Merah)',
                              pct: wordBreakdown.redPct,
                              count: result.highlightCounts.red,
                            },
                            {
                              key: 'yellow' as const,
                              dot: 'bg-amber-500',
                              label: 'Pola Perlu Ditinjau (Kuning)',
                              pct: wordBreakdown.yellowPct,
                              count: result.highlightCounts.yellow,
                            },
                            {
                              key: 'green' as const,
                              dot: 'bg-emerald-500',
                              label: 'Pola Alami / Normal (Hijau)',
                              pct: wordBreakdown.greenPct,
                              count: result.highlightCounts.green,
                            },
                          ].map((layer) => (
                            <label
                              key={layer.key}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
                            >
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={visibleLayers[layer.key]}
                                  onChange={() => toggleLayer(layer.key)}
                                  className="h-3.5 w-3.5 rounded accent-[#0F2140] dark:accent-sky-500 cursor-pointer"
                                />
                                <span className={`h-2.5 w-2.5 rounded-xs ${layer.dot}`} />
                                <span className="font-medium text-slate-700 dark:text-slate-200">
                                  {layer.label}
                                </span>
                              </span>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {layer.pct}%{' '}
                                <span className="font-normal text-slate-400">({layer.count})</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right Sidebar Tabs (Temuan | Inspektor | Metrik) */}
                    <div
                      role="tablist"
                      aria-label="Panel rincian laporan"
                      className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/50 text-xs font-semibold dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={sidebarTab === 'findings'}
                        onClick={() => setSidebarTab('findings')}
                        className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 transition cursor-pointer ${
                          sidebarTab === 'findings'
                            ? 'border-[#0F2140] bg-white text-[#0F2140] dark:border-sky-400 dark:bg-slate-900 dark:text-sky-300'
                            : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <ListFilter className="h-3.5 w-3.5" />
                        <span>Temuan ({flaggedPassages.length})</span>
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={sidebarTab === 'inspector'}
                        onClick={() => setSidebarTab('inspector')}
                        className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 transition cursor-pointer ${
                          sidebarTab === 'inspector'
                            ? 'border-[#0F2140] bg-white text-[#0F2140] dark:border-sky-400 dark:bg-slate-900 dark:text-sky-300'
                            : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspektor</span>
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={sidebarTab === 'metrics'}
                        onClick={() => setSidebarTab('metrics')}
                        className={`flex items-center justify-center gap-1.5 border-b-2 py-2.5 transition cursor-pointer ${
                          sidebarTab === 'metrics'
                            ? 'border-[#0F2140] bg-white text-[#0F2140] dark:border-sky-400 dark:bg-slate-900 dark:text-sky-300'
                            : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        <span>Metrik (%)</span>
                      </button>
                    </div>

                    {/* Tab Body */}
                    <div className="max-h-[470px] overflow-y-auto p-4">
                      {/* TAB 1: Numbered Matched Passages List (Turnitin Match Overview) */}
                      {sidebarTab === 'findings' && (
                        <div className="space-y-2.5">
                          {flaggedPassages.length === 0 ? (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 text-center dark:border-emerald-800/60 dark:bg-emerald-950/30">
                              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                              <p className="mt-2 text-xs font-semibold text-emerald-950 dark:text-emerald-200">
                                Tidak Ada Bagian Berisiko Tinggi atau Moderat
                              </p>
                              <p className="mt-1 text-[11px] text-emerald-800 dark:text-emerald-300">
                                Seluruh kalimat menunjukkan variasi pola penulisan alami menurut 10
                                indikator statistik lokal.
                              </p>
                            </div>
                          ) : (
                            flaggedPassages.map(({ badgeNumber, sentence }) => {
                              const isSelected = activeSentence?.id === sentence.id;
                              return (
                                <button
                                  key={sentence.id}
                                  type="button"
                                  onClick={() => focusSentenceOnPaper(sentence.id, true)}
                                  className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                                    isSelected
                                      ? 'border-[#0F2140] bg-[#0F2140]/5 ring-1 ring-[#0F2140] dark:border-sky-400 dark:bg-sky-950/40 dark:ring-sky-400'
                                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-start gap-2.5">
                                    <span
                                      className={`mt-0.5 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md px-1 text-[11px] font-bold text-white ${
                                        sentence.level === 'red' ? 'bg-red-600' : 'bg-amber-600'
                                      }`}
                                    >
                                      {badgeNumber}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                          {sentence.indicatorsUsed[0] ?? sentence.findingType}
                                        </span>
                                        <span className="shrink-0 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                          P{sentence.paragraphIndex + 1} • {sentence.wordCount} kata
                                        </span>
                                      </div>
                                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                                        “{sentence.text}”
                                      </p>
                                      <div className="mt-1.5 flex items-center justify-between text-[10px]">
                                        <span
                                          className={`font-semibold ${
                                            sentence.level === 'red'
                                              ? 'text-red-700 dark:text-red-400'
                                              : 'text-amber-700 dark:text-amber-400'
                                          }`}
                                        >
                                          {sentence.level === 'red'
                                            ? 'Perhatian Lebih'
                                            : 'Perlu Ditinjau'}{' '}
                                          ({sentence.patternScore}%)
                                        </span>
                                        <span className="font-medium text-[#1E3A6E] dark:text-sky-400">
                                          Lihat alasan →
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}

                      {/* TAB 2: Sentence Inspector Panel */}
                      {sidebarTab === 'inspector' && activeSentence && (
                        <div className="space-y-3.5">
                          {/* Stepper Navigation */}
                          {flaggedPassages.length > 0 && (
                            <div className="flex items-center justify-between rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] dark:bg-slate-800">
                              <button
                                type="button"
                                onClick={() => stepFlagged(-1)}
                                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-[#0F2140] dark:text-slate-200 cursor-pointer"
                              >
                                <ChevronLeft className="h-3.5 w-3.5" />
                                <span>Sebelumnya</span>
                              </button>
                              <span className="font-medium text-slate-500 dark:text-slate-400">
                                Navigasi Temuan
                              </span>
                              <button
                                type="button"
                                onClick={() => stepFlagged(1)}
                                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-[#0F2140] dark:text-slate-200 cursor-pointer"
                              >
                                <span>Berikutnya</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                activeSentence.level === 'red'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                  : activeSentence.level === 'yellow'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              }`}
                            >
                              {activeSentence.level === 'green' ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {activeSentence.level === 'red'
                                  ? 'Merah — Perhatian Lebih'
                                  : activeSentence.level === 'yellow'
                                    ? 'Kuning — Perlu Ditinjau'
                                    : 'Hijau — Variasi Normal'}
                              </span>
                            </span>
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              P{activeSentence.paragraphIndex + 1} • Kalimat #{activeSentence.id + 1}{' '}
                              ({activeSentence.wordCount} kata)
                            </span>
                          </div>

                          <blockquote className="rounded-xl border-l-4 border-[#1E3A6E] bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-sky-500 dark:bg-slate-950 dark:text-slate-200">
                            “{activeSentence.text}”
                          </blockquote>

                          <div>
                            <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                              Jenis Temuan
                            </div>
                            <div className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
                              {activeSentence.findingType}
                            </div>
                          </div>

                          <div>
                            <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                              Alasan Penandaan
                            </div>
                            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                              {activeSentence.reasons.map((reason, idx) => (
                                <li key={idx}>{reason}</li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                              Indikator yang Digunakan
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {activeSentence.indicatorsUsed.map((ind) => (
                                <span
                                  key={ind}
                                  className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                  {ind}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-800/60 dark:bg-sky-950/40">
                            <div className="text-[10px] font-semibold tracking-wider text-[#0F2140] uppercase dark:text-sky-300">
                              Rekomendasi Perbaikan
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                              {activeSentence.recommendation}
                            </p>
                          </div>

                          <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                            Catatan: Penandaan ini berbasis pola statistik lokal dan tidak
                            menyatakan bahwa kalimat pasti dibuat oleh AI ataupun manusia.
                          </p>
                        </div>
                      )}

                      {/* TAB 3: Metrics Breakdown (%) */}
                      {sidebarTab === 'metrics' && (
                        <div className="space-y-3.5">
                          {[
                            {
                              label: 'Indikasi Pola AI (Total)',
                              value: result.scores.writingPatternIndex,
                              barColor: 'bg-[#0F2140] dark:bg-sky-500',
                              note: 'Komposit berbobot 10 indikator lokal',
                            },
                            {
                              label: 'Keseragaman Tulisan',
                              value: result.scores.uniformityScore,
                              barColor: 'bg-slate-600',
                              note: 'Semakin rendah semakin dinamis',
                            },
                            {
                              label: 'Pengulangan Frasa',
                              value: result.scores.phraseRepetitionScore,
                              barColor: 'bg-amber-500',
                              note: 'Bigram, trigram & TF-IDF',
                            },
                            {
                              label: 'Variasi Kalimat',
                              value: result.scores.sentenceVariationScore,
                              barColor: 'bg-emerald-600',
                              note: 'Burstiness & CV panjang kalimat',
                            },
                            {
                              label: 'Keragaman Kosakata',
                              value: result.scores.lexicalDiversityScore,
                              barColor: 'bg-blue-600',
                              note: `MATTR ${result.indicators.lexicalDiversity.mattr} • Entropi ${result.indicators.entropy.shannonWordEntropy} bit`,
                            },
                            {
                              label: 'Keterbacaan',
                              value: result.scores.readabilityScore,
                              barColor: 'bg-indigo-600',
                              note: result.indicators.readability.category,
                            },
                          ].map((metric) => (
                            <div key={metric.label} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {metric.label}
                                </span>
                                <span className="font-bold text-[#0F2140] dark:text-white">
                                  {metric.value}%
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                                <div
                                  className={`h-full rounded-full transition-all ${metric.barColor}`}
                                  style={{ width: `${Math.min(100, Math.max(0, metric.value))}%` }}
                                />
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {metric.note}
                              </div>
                            </div>
                          ))}

                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => onNavigate('dashboard')}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F2140] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#162D54] dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
                            >
                              <BarChart3 className="h-3.5 w-3.5" />
                              <span>Lihat Dashboard & Grafik Lengkap</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}

          <DisclaimerBanner />
        </div>
      )}
    </div>
  );
}
