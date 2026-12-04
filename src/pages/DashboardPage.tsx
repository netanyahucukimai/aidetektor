import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileSearch,
  FileText,
  Info,
  Languages,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { ExportBar } from '../components/ExportBar';
import { PercentageRing } from '../components/PercentageRing';
import type { AnalysisResult, HistoryRecord, NavMenuKey } from '../types/analysis';
import {
  formatDateTimeID,
  formatFileSize,
  formatNumberID,
  formatSourceTypeLabel,
} from '../utils/formatters';

interface DashboardPageProps {
  result: AnalysisResult | null;
  history: HistoryRecord[];
  isDark: boolean;
  onNavigate: (menu: NavMenuKey) => void;
}

export function DashboardPage({
  result,
  history,
  isDark,
  onNavigate,
}: DashboardPageProps) {
  const axisColor = isDark ? '#94A3B8' : '#475569';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  if (!result) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F2140] text-sky-300 dark:bg-sky-500/15">
              <BarChart3 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#0F2140] dark:text-white">
              Dashboard Hasil Analisis Pola Penulisan
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Belum ada dokumen yang dianalisis pada sesi ini. Unggah file DOCX, PDF, TXT atau
              tempelkan teks akademik Anda di menu <strong>AI Detector</strong> untuk melihat
              grafik interaktif, rincian 10 indikator NLP lokal, evaluasi penulisan, dan pemeriksaan
              referensi.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('detector')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F2140] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#162D54] dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
              >
                <FileSearch className="h-4 w-4" />
                <span>Mulai Analisis Dokumen</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <span>Pelajari Metodologi & Rumus</span>
              </button>
            </div>
          </div>

          {/* Feature Pillars */}
          <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 dark:border-slate-800 md:grid-cols-3">
            {[
              {
                title: '10 Indikator NLP & Statistik',
                desc: 'Panjang kalimat, MATTR/MTLD, N-Gram, Burstiness, transisi, konsistensi paragraf, keterbacaan, TF-IDF Cosine Similarity, dan Shannon Entropy.',
              },
              {
                title: 'Transparan & Tanpa Klaim Palsu',
                desc: 'Setiap skor memiliki rumus dan bobot terbuka. Tanpa angka acak, tanpa API eksternal, dan tanpa klaim persentase AI yang tidak tervalidasi.',
              },
              {
                title: 'Privasi Total di Browser',
                desc: 'Naskah skripsi, tesis, dan artikel ilmiah Anda tidak pernah meninggalkan perangkat. Mendukung ekspor PDF, Word, Excel, CSV, dan cetak.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F2140] dark:text-sky-300">
                  <ShieldCheck className="h-4 w-4" />
                  <span>{item.title}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {history.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
                Riwayat Pemeriksaan Tersimpan ({history.length})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-[#1E3A6E] hover:underline dark:text-sky-400 cursor-pointer"
              >
                Lihat Semua Riwayat
              </button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              {history.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="truncate font-semibold text-slate-900 dark:text-white">
                    {item.documentName}
                  </div>
                  <div className="mt-1 text-slate-500 dark:text-slate-400">
                    {formatDateTimeID(item.analyzedAt)} • {item.wordCount} kata
                  </div>
                  <div className="mt-2 font-bold text-[#0F2140] dark:text-sky-300">
                    Indikasi AI: {item.writingPatternIndex}% ({item.indexLabel})
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <DisclaimerBanner />
      </div>
    );
  }

  const { metadata, indicators, scores, highlightCounts, findings, conclusion } = result;

  // Data Grafik 1: Donut Chart (Highlight Distribution)
  const donutData = [
    { name: 'Perhatian Lebih (Merah)', value: highlightCounts.red, color: '#DC2626' },
    { name: 'Perlu Ditinjau (Kuning)', value: highlightCounts.yellow, color: '#D97706' },
    { name: 'Variasi Normal (Hijau)', value: highlightCounts.green, color: '#059669' },
  ].filter((d) => d.value > 0);

  // Data Grafik 2: Bar Chart (Skor Indikator Utama dalam %)
  const barScoreData = [
    { name: 'Indikasi AI', skor: scores.writingPatternIndex, fill: '#0F2140' },
    { name: 'Keseragaman', skor: scores.uniformityScore, fill: '#475569' },
    { name: 'Pengulangan', skor: scores.phraseRepetitionScore, fill: '#D97706' },
    { name: 'Variasi Kalimat', skor: scores.sentenceVariationScore, fill: '#059669' },
    { name: 'Kosakata', skor: scores.lexicalDiversityScore, fill: '#2563EB' },
    { name: 'Keterbacaan', skor: scores.readabilityScore, fill: '#4F46E5' },
  ];

  // Data Grafik 3: Radar Chart (Profil 6 Dimensi Linguistik)
  const radarData = [
    { metric: 'Variasi Kalimat', nilai: scores.sentenceVariationScore },
    { metric: 'Keragaman Leksikal', nilai: scores.lexicalDiversityScore },
    { metric: 'Keterbacaan', nilai: scores.readabilityScore },
    { metric: 'Keseragaman', nilai: scores.uniformityScore },
    { metric: 'Pengulangan Frasa', nilai: scores.phraseRepetitionScore },
    {
      metric: 'Entropi (×100)',
      nilai: Math.round(indicators.entropy.normalizedEntropy * 100),
    },
  ];

  // Data Grafik 4: Distribusi Panjang Kalimat
  const sentenceDistData = indicators.sentenceLength.distribution;
  const perSentenceData = indicators.sentenceLength.perSentenceChart.slice(0, 80);

  return (
    <div className="space-y-6">
      {/* Document Identity & Export Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800 lg:flex-row lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="h-5 w-5 text-[#0F2140] dark:text-sky-400" />
              <h2 className="text-lg font-bold text-[#0F2140] dark:text-white">
                {metadata.documentName}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  result.status === 'insufficient_data'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    : scores.indexCategory === 'perhatian_lebih'
                      ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                      : scores.indexCategory === 'tinjau_moderat'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                }`}
              >
                {scores.indexLabel}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Diperiksa: {formatDateTimeID(metadata.analyzedAt)}</span>
              <span>Sumber: {formatSourceTypeLabel(metadata.sourceType)}</span>
              <span>Ukuran: {formatFileSize(metadata.fileSizeBytes)}</span>
              <span className="inline-flex items-center gap-1">
                <Languages className="h-3.5 w-3.5" />
                {metadata.languageLabel} ({metadata.languageConfidence}%)
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {metadata.durationMs} ms
              </span>
            </div>
          </div>

          <ExportBar result={result} />
        </div>

        {/* Document Volume Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Jumlah Kata', value: formatNumberID(metadata.wordCount) },
            { label: 'Jumlah Kalimat', value: formatNumberID(metadata.sentenceCount) },
            { label: 'Jumlah Paragraf', value: formatNumberID(metadata.paragraphCount) },
            { label: 'Jumlah Karakter', value: formatNumberID(metadata.characterCount) },
            {
              label: 'Persentase Indikasi AI',
              value:
                result.status === 'ok' ? `${scores.writingPatternIndex}%` : 'Minim Data',
              highlight: true,
            },
          ].map((m) => (
            <div
              key={m.label}
              className={`rounded-xl border p-3.5 ${
                m.highlight
                  ? 'border-[#0F2140] bg-[#0F2140] text-white dark:border-sky-500/40 dark:bg-sky-950/70'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50'
              }`}
            >
              <div
                className={`text-[11px] font-medium ${
                  m.highlight ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {m.label}
              </div>
              <div
                className={`mt-1 text-xl font-bold ${
                  m.highlight ? 'text-white' : 'text-[#0F2140] dark:text-white'
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {result.status === 'ok' && (
          <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60 sm:flex-row sm:items-center">
            <PercentageRing
              percentage={scores.writingPatternIndex}
              category={scores.indexCategory}
              size={84}
              strokeWidth={8}
              label="Pola AI"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-[#0F2140] dark:text-white">
                  Estimasi Indikasi Pola AI (Statistik Lokal): {scores.writingPatternIndex}%
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  Variasi Pola Alami:{' '}
                  {Math.max(0, Math.round((100 - scores.writingPatternIndex) * 100) / 100)}%
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-emerald-500/25 dark:bg-emerald-950/80">
                <div
                  className={`h-full transition-all duration-500 ${
                    scores.indexCategory === 'perhatian_lebih'
                      ? 'bg-red-600'
                      : scores.indexCategory === 'tinjau_moderat'
                        ? 'bg-amber-500'
                        : 'bg-[#0F2140] dark:bg-sky-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, scores.writingPatternIndex))}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span>
                  Highlight Dokumen: <strong className="text-red-600 dark:text-red-400">{highlightCounts.red} Merah</strong> •{' '}
                  <strong className="text-amber-600 dark:text-amber-400">{highlightCounts.yellow} Kuning</strong> •{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">{highlightCounts.green} Hijau</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('detector')}
                  className="font-semibold text-[#1E3A6E] hover:underline dark:text-sky-400 cursor-pointer"
                >
                  Buka Tampilan Kertas & Highlight →
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {result.status === 'insufficient_data' ? (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-6 dark:border-amber-700/70 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <h3 className="font-bold text-amber-950 dark:text-amber-100">
                Data Tidak Mencukupi untuk Visualisasi Indeks
              </h3>
              <p className="mt-1 text-sm text-amber-900 dark:text-amber-200">
                {result.insufficientReason}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* 4 Interactive Recharts Visualizations */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* 1. Donut Chart: Highlight Distribution */}
            <div className="print-break-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
                  Distribusi Penandaan Kalimat (Donut Chart)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Proporsi kalimat berdasarkan tingkat peninjauan indikator lokal.
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Bar Chart: Core Transparent Scores */}
            <div className="print-break-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
                  Perbandingan Persentase Indikator Utama (Bar Chart)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Skala 0%–100% dari perhitungan deterministik tanpa angka acak.
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barScoreData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fill: axisColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(val) => [`${val}%`, 'Persentase']} />
                    <Bar dataKey="skor" name="Persentase (%)" radius={[6, 6, 0, 0]}>
                      {barScoreData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Radar Chart: Linguistic Profile */}
            <div className="print-break-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
                  Profil Karakteristik Kebahasaan (Radar Chart)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Keseimbangan variasi, leksikal, keterbacaan, entropi, dan pengulangan.
                </p>
              </div>
              <div className="h-68 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                    <PolarGrid stroke={gridColor} />
                    <PolarAngleAxis dataKey="metric" tick={{ fill: axisColor, fontSize: 11 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: axisColor, fontSize: 10 }} />
                    <Radar
                      name="Profil Dokumen"
                      dataKey="nilai"
                      stroke="#1E3A6E"
                      fill="#2563EB"
                      fillOpacity={0.35}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 4. Sentence Length Distribution */}
            <div className="print-break-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3">
                <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
                  Distribusi Panjang Kalimat (Histogram Rentang Kata)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rata-rata {indicators.sentenceLength.mean} kata • SD{' '}
                  {indicators.sentenceLength.stdDev} • CV{' '}
                  {indicators.sentenceLength.coefficientOfVariation}
                </p>
              </div>
              <div className="h-68 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sentenceDistData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="range" tick={{ fill: axisColor, fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="count"
                      name="Jumlah Kalimat"
                      fill="#1E3A6E"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Per-Sentence Length Rhythm Bar (Burstiness Visual) */}
          {perSentenceData.length >= 3 && (
            <section className="print-break-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
                    Ritme Panjang per Kalimat (Visualisasi Burstiness)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Menampilkan panjang tiap kalimat berurutan (maks. 80 kalimat pertama) dengan
                    warna status highlight.
                  </p>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Goh-Barabási B = {indicators.burstiness.gohBarabasi} | Delta rata-rata ={' '}
                  {indicators.burstiness.adjacentDeltaMean} kata
                </span>
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={perSentenceData}
                    margin={{ top: 6, right: 8, left: -14, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="index" tick={{ fill: axisColor, fontSize: 10 }} />
                    <YAxis tick={{ fill: axisColor, fontSize: 10 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="words" name="Kata" radius={[3, 3, 0, 0]}>
                      {perSentenceData.map((entry) => (
                        <Cell
                          key={entry.index}
                          fill={
                            entry.level === 'red'
                              ? '#DC2626'
                              : entry.level === 'yellow'
                                ? '#D97706'
                                : '#1E3A6E'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {/* Formula & Weights Transparency Table */}
          <section className="print-break-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
                Transparansi Rumus & Bobot Persentase Indikasi AI (0%–100%)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Persentase dihitung sebagai agregasi berbobot dari 6 komponen indikator statistik lokal (bukan bukti mutlak penggunaan AI).
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    <th className="px-3 py-2.5 font-semibold">Komponen Penilaian</th>
                    <th className="px-3 py-2.5 font-semibold">Bobot</th>
                    <th className="px-3 py-2.5 font-semibold">Skor Komponen</th>
                    <th className="px-3 py-2.5 font-semibold">Kontribusi</th>
                    <th className="px-3 py-2.5 font-semibold">Dasar Perhitungan Aktual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {scores.formulaBreakdown.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#0F2140] dark:text-sky-300">
                        {Math.round(item.weight * 100)}%
                      </td>
                      <td className="px-3 py-2.5">{item.rawComponentScore.toFixed(1)}%</td>
                      <td className="px-3 py-2.5 font-semibold">
                        +{item.weightedContribution.toFixed(2)}%
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                        {item.basis}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/80 font-bold dark:bg-slate-950/70">
                    <td className="px-3 py-2.5 text-[#0F2140] dark:text-white">
                      Total Persentase Indikasi AI (Statistik)
                    </td>
                    <td className="px-3 py-2.5">100%</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5 text-[#0F2140] dark:text-sky-300">
                      {scores.writingPatternIndex}%
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                      Kategori: {scores.indexLabel} • Variasi Alami:{' '}
                      {Math.max(0, Math.round((100 - scores.writingPatternIndex) * 100) / 100)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Detailed 10 NLP Indicators Grid */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#0F2140] dark:text-sky-400" />
              <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
                Rincian 10 Indikator Mesin Analisis Lokal
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                {
                  title: 'A. Sentence Length Analysis',
                  metrics: `Rata-rata ${indicators.sentenceLength.mean} kata • Median ${indicators.sentenceLength.median} • SD ${indicators.sentenceLength.stdDev} • CV ${indicators.sentenceLength.coefficientOfVariation}`,
                  detail: `Kalimat terpendek ${indicators.sentenceLength.min} kata dan terpanjang ${indicators.sentenceLength.max} kata.`,
                },
                {
                  title: 'B. Lexical Diversity',
                  metrics: `TTR ${indicators.lexicalDiversity.ttr} • MATTR(50) ${indicators.lexicalDiversity.mattr} • MTLD ${indicators.lexicalDiversity.mtld} • Root TTR ${indicators.lexicalDiversity.rootTtr}`,
                  detail: `${indicators.lexicalDiversity.uniqueWords} kata unik dari ${indicators.lexicalDiversity.totalWords} kata alfabet (Hapax Ratio ${indicators.lexicalDiversity.hapaxRatio}).`,
                },
                {
                  title: 'C. Repetition Analysis',
                  metrics: `${indicators.repetition.repeatedPhrases.length} frasa berulang • ${indicators.repetition.repeatedStarters.length} pembuka berulang`,
                  detail:
                    indicators.repetition.repeatedPhrases.length > 0
                      ? `Contoh frasa: ${indicators.repetition.repeatedPhrases
                          .slice(0, 3)
                          .map((p) => `"${p.phrase}" (${p.count}×)`)
                          .join(', ')}.`
                      : 'Tidak ada frasa 3–4 kata berulang yang menonjol.',
                },
                {
                  title: 'D. Burstiness Analysis',
                  metrics: `Goh-Barabási ${indicators.burstiness.gohBarabasi} • Delta antarkalimat ${indicators.burstiness.adjacentDeltaMean} kata`,
                  detail: `${indicators.burstiness.interpretation} Rangkaian seragam terpanjang: ${indicators.burstiness.longestUniformRun} kalimat.`,
                },
                {
                  title: 'E. Transition Word Analysis',
                  metrics: `${indicators.transitionWords.totalCount} kemunculan (${indicators.transitionWords.per100Words}/100 kata • ${indicators.transitionWords.perParagraph}/paragraf)`,
                  detail:
                    indicators.transitionWords.items.length > 0
                      ? `Teratas: ${indicators.transitionWords.items
                          .slice(0, 4)
                          .map((t) => `"${t.phrase}" (${t.count}×)`)
                          .join(', ')}. ${indicators.transitionWords.note}`
                      : `Tidak ditemukan kata penghubung padat. ${indicators.transitionWords.note}`,
                },
                {
                  title: 'F. N-Gram Analysis',
                  metrics: `Rasio ulang bigram ${(indicators.ngrams.bigramRepetitionRatio * 100).toFixed(1)}% • trigram ${(indicators.ngrams.trigramRepetitionRatio * 100).toFixed(1)}%`,
                  detail:
                    indicators.ngrams.bigrams.length > 0
                      ? `Bigram teratas: ${indicators.ngrams.bigrams
                          .slice(0, 4)
                          .map((b) => `"${b.gram}" (${b.count}×)`)
                          .join(', ')}.`
                      : 'Distribusi bigram dan trigram menyebar luas.',
                },
                {
                  title: 'G. Paragraph Consistency',
                  metrics: `Rata-rata ${indicators.paragraphConsistency.meanWords} kata/paragraf • SD ${indicators.paragraphConsistency.stdDevWords} • CV ${indicators.paragraphConsistency.cvWords}`,
                  detail: `Tingkat keseragaman paragraf: ${indicators.paragraphConsistency.uniformityLevel.toUpperCase()} (${Math.round(indicators.paragraphConsistency.transitionOpeningRatio * 100)}% paragraf diawali transisi).`,
                },
                {
                  title: 'H. Readability Analysis',
                  metrics: `Skor ${indicators.readability.score}/100 (${indicators.readability.category}) • ${indicators.readability.gradeLevel}`,
                  detail: `${indicators.readability.methodName}. Rata-rata ${indicators.readability.avgSyllablesPerWord} suku kata/kata.`,
                },
                {
                  title: 'I. Text Similarity (TF-IDF Cosine)',
                  metrics: `Rata-rata ${(indicators.similarity.meanSimilarity * 100).toFixed(1)}% • Maksimum ${(indicators.similarity.maxSimilarity * 100).toFixed(1)}%`,
                  detail:
                    indicators.similarity.highSimilarityPairs.length > 0
                      ? `${indicators.similarity.highSimilarityPairs.length} pasangan paragraf memiliki kemiripan ≥ 35% (tertinggi P${indicators.similarity.highSimilarityPairs[0].paragraphA} & P${indicators.similarity.highSimilarityPairs[0].paragraphB}: ${(indicators.similarity.highSimilarityPairs[0].similarity * 100).toFixed(1)}%).`
                      : `Dari ${indicators.similarity.comparedParagraphs} paragraf substantif yang dibandingkan, tidak ada pasangan dengan kemiripan ≥ 35%.`,
                },
                {
                  title: 'J. Shannon Entropy Analysis',
                  metrics: `${indicators.entropy.shannonWordEntropy} bit/kata • Normalized ${indicators.entropy.normalizedEntropy} • Karakter ${indicators.entropy.characterEntropy} bit`,
                  detail: indicators.entropy.note,
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="text-xs font-bold text-[#0F2140] dark:text-sky-300">
                    {card.title}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {card.metrics}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {card.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Daftar Temuan & Kesimpulan */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
            Daftar Temuan Utama ({findings.length})
          </h3>
          <div className="mt-3 space-y-3">
            {findings.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-start gap-2.5">
                  {f.severity === 'high' ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  ) : f.severity === 'medium' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {f.title}
                      </span>
                      <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {f.indicator}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {f.description}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-[#1E3A6E] dark:text-sky-300">
                      Saran: {f.recommendation}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-[#0F2140] dark:text-sky-400" />
              <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
                Kesimpulan Pemeriksaan
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {conclusion}
            </p>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Lanjutkan Peninjauan Mendalam:
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('detector')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Tinjau Highlight Kalimat
              </button>
              <button
                type="button"
                onClick={() => onNavigate('writing')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Analisis Penulisan ({result.writingAnalysis.totalIssues})
              </button>
              <button
                type="button"
                onClick={() => onNavigate('references')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Referensi ({result.referenceAnalysis.totalEntries})
              </button>
            </div>
          </div>
        </div>
      </section>

      <DisclaimerBanner />
    </div>
  );
}
