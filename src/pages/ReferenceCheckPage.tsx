import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSearch,
  Info,
  Link2,
} from 'lucide-react';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import type { AnalysisResult, NavMenuKey } from '../types/analysis';

interface ReferenceCheckPageProps {
  result: AnalysisResult | null;
  onNavigate: (menu: NavMenuKey) => void;
}

export function ReferenceCheckPage({ result, onNavigate }: ReferenceCheckPageProps) {
  if (!result) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F2140]/10 text-[#0F2140] dark:bg-sky-500/15 dark:text-sky-300">
            <BookMarked className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#0F2140] dark:text-white">
            Pemeriksaan Daftar Pustaka & Referensi
          </h2>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600 dark:text-slate-300">
            Mendeteksi bagian daftar pustaka, mengekstrak format DOI dan URL, memeriksa duplikasi,
            konsistensi gaya sitasi (APA, IEEE, Vancouver, Chicago/Harvard), dan kelengkapan unsur
            referensi secara lokal.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('detector')}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F2140] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162D54] dark:bg-sky-600 cursor-pointer"
          >
            <FileSearch className="h-4 w-4" />
            <span>Analisis Dokumen Terlebih Dahulu</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </div>
    );
  }

  const ref = result.referenceAnalysis;

  return (
    <div className="space-y-6">
      {/* Honest Non-External Verification Banner */}
      <div
        role="note"
        className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-100"
      >
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <strong>Batasan Verifikasi Lokal: </strong>
            {ref.verificationNotice}
          </div>
        </div>
      </div>

      {/* Overview Stats */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Entri Referensi', value: ref.totalEntries },
          { label: 'Sitasi Dalam Teks', value: ref.inTextCitationCount },
          { label: 'Format DOI', value: ref.uniqueDois.length },
          { label: 'URL Terdeteksi', value: ref.uniqueUrls.length },
          { label: 'Potensi Duplikat', value: ref.duplicateCount, warn: ref.duplicateCount > 0 },
          {
            label: 'Konsistensi Gaya',
            value: ref.totalEntries > 0 ? `${ref.consistencyScore}%` : '—',
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-xl border p-4 ${
              card.warn
                ? 'border-red-300 bg-red-50/70 dark:border-red-800 dark:bg-red-950/35'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {card.label}
            </div>
            <div className="mt-1 text-xl font-bold text-[#0F2140] dark:text-white">
              {card.value}
            </div>
          </div>
        ))}
      </section>

      {/* Style Consistency & DOI Quick Directory */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
            Analisis Konsistensi Format Referensi
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {ref.consistencyNote}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ref.styleDistribution.length === 0 ? (
              <span className="text-xs text-slate-400">Belum ada entri daftar pustaka.</span>
            ) : (
              ref.styleDistribution.map((s) => (
                <span
                  key={s.style}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {s.style}: {s.count} entri
                </span>
              ))
            )}
          </div>
          {ref.sectionHeading && (
            <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
              Bagian terdeteksi dari judul: <strong>“{ref.sectionHeading}”</strong>
            </p>
          )}
        </div>

        {/* DOI & URL Direct Opener Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <h3 className="text-sm font-semibold text-[#0F2140] dark:text-white">
            Daftar DOI & URL Teridentifikasi
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Klik tombol <strong>Buka DOI</strong> untuk memverifikasi publikasi langsung melalui
            doi.org di tab baru browser Anda.
          </p>

          <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1">
            {ref.uniqueDois.length === 0 && ref.uniqueUrls.length === 0 ? (
              <p className="text-xs text-slate-400">
                Tidak ada pola DOI atau URL yang ditemukan dalam dokumen.
              </p>
            ) : (
              <>
                {ref.uniqueDois.map((doi) => (
                  <div
                    key={doi}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="min-w-0">
                      <span className="mr-1.5 rounded bg-[#0F2140] px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-sky-600">
                        DOI
                      </span>
                      <span className="break-all font-mono text-[11px] text-slate-800 dark:text-slate-200">
                        {doi}
                      </span>
                    </div>
                    <a
                      href={`https://doi.org/${encodeURI(doi)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0F2140] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#162D54] dark:bg-sky-600 dark:hover:bg-sky-500"
                    >
                      <span>Buka DOI</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}

                {ref.uniqueUrls
                  .filter((u) => !u.toLowerCase().includes('doi.org/'))
                  .map((url) => (
                    <div
                      key={url}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate text-[11px] text-slate-700 dark:text-slate-300">
                          {url}
                        </span>
                      </div>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <span>Buka URL</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ))}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Detailed Reference Entries Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
          Rincian Entri Daftar Pustaka ({ref.totalEntries})
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Menampilkan status pola kelengkapan unsur, potensi duplikat, gaya sitasi, dan tautan DOI.
        </p>

        {ref.entries.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950">
            Bagian “Daftar Pustaka” atau “References” belum terdeteksi pada dokumen ini. Pastikan
            bagian referensi diawali judul seperti <strong>Daftar Pustaka</strong> atau{' '}
            <strong>References</strong> pada baris tersendiri.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {ref.entries.map((entry) => (
              <article
                key={entry.id}
                className={`rounded-xl border p-4 ${
                  entry.isDuplicate
                    ? 'border-red-300 bg-red-50/60 dark:border-red-800/70 dark:bg-red-950/30'
                    : entry.completenessStatus === 'kurang_lengkap'
                      ? 'border-amber-200 bg-amber-50/50 dark:border-amber-800/60 dark:bg-amber-950/25'
                      : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#0F2140] dark:text-white">
                      Referensi #{entry.id}
                    </span>
                    <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Gaya: {entry.detectedStyle}
                    </span>
                    <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Tahun: {entry.year ?? 'Tidak ditemukan'}
                    </span>
                    {entry.isDuplicate && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                        <Copy className="h-3 w-3" />
                        Duplikat dari #{entry.duplicateOfId}
                      </span>
                    )}
                    {entry.completenessStatus === 'lengkap_secara_pola' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Unsur Pola Lengkap
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        Informasi Kurang Lengkap
                      </span>
                    )}
                  </div>

                  {entry.dois.length > 0 && (
                    <a
                      href={`https://doi.org/${encodeURI(entry.dois[0])}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F2140] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#162D54] dark:bg-sky-600"
                    >
                      <span>Buka DOI</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                  {entry.rawText}
                </p>

                {entry.missingFields.length > 0 && (
                  <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-amber-900 dark:text-amber-300">
                    {entry.missingFields.map((mf, i) => (
                      <li key={i}>{mf}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <DisclaimerBanner compact />
    </div>
  );
}
