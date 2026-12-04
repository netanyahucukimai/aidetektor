import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Lightbulb,
  PenTool,
} from 'lucide-react';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import type {
  AnalysisResult,
  NavMenuKey,
  WritingCategoryKey,
} from '../types/analysis';

interface WritingAnalysisPageProps {
  result: AnalysisResult | null;
  onNavigate: (menu: NavMenuKey) => void;
}

export function WritingAnalysisPage({ result, onNavigate }: WritingAnalysisPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | WritingCategoryKey>('all');

  const filteredIssues = useMemo(() => {
    if (!result) return [];
    if (selectedCategory === 'all') return result.writingAnalysis.issues;
    return result.writingAnalysis.issues.filter((i) => i.category === selectedCategory);
  }, [result, selectedCategory]);

  if (!result) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F2140]/10 text-[#0F2140] dark:bg-sky-500/15 dark:text-sky-300">
            <PenTool className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#0F2140] dark:text-white">
            Analisis Penulisan Akademik (10 Aspek)
          </h2>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600 dark:text-slate-300">
            Analisis penulisan mengevaluasi pengulangan kata, kalimat terlalu panjang/pendek, kata
            penghubung, konsistensi istilah, keseragaman paragraf, efektivitas kalimat, pengulangan
            gagasan, spasi, dan tanda baca. Silakan analisis dokumen terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('detector')}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F2140] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162D54] dark:bg-sky-600 cursor-pointer"
          >
            <FileSearch className="h-4 w-4" />
            <span>Buka AI Detector</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </div>
    );
  }

  const { writingAnalysis, metadata } = result;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#0F2140] dark:text-white">
              Evaluasi Penulisan Akademik — {metadata.documentName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Rekomendasi perbaikan bahasa bersifat edukatif untuk memperkuat kejelasan tanpa
              mengubah substansi ilmiah dokumen Anda.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#0F2140]/8 px-3.5 py-2 text-xs font-bold text-[#0F2140] dark:bg-sky-500/15 dark:text-sky-300">
            <span>Total Catatan: {writingAnalysis.totalIssues}</span>
          </span>
        </div>

        {/* 10 Category Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {writingAnalysis.categorySummaries.map((cat) => {
            const isSelected = selectedCategory === cat.category;
            return (
              <button
                key={cat.category}
                type="button"
                onClick={() =>
                  setSelectedCategory(isSelected ? 'all' : cat.category)
                }
                className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#0F2140] bg-[#0F2140]/5 ring-1 ring-[#0F2140] dark:border-sky-400 dark:bg-sky-950/50 dark:ring-sky-400'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      cat.status === 'perhatian'
                        ? 'bg-red-500'
                        : cat.status === 'perlu_tinjau'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {cat.count}
                  </span>
                </div>
                <div className="mt-2 text-xs font-semibold text-slate-900 dark:text-white">
                  {cat.label}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {cat.status === 'baik'
                    ? 'Baik'
                    : cat.status === 'perlu_tinjau'
                      ? 'Perlu ditinjau'
                      : 'Perlu perhatian'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* General Educational Recommendations */}
      <section className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 dark:border-sky-800/70 dark:bg-sky-950/35">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F2140] dark:text-sky-300">
          <Lightbulb className="h-4 w-4" />
          <span>Rekomendasi Perbaikan Umum (Edukasi Penulisan)</span>
        </div>
        <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          {writingAnalysis.generalRecommendations.map((rec, idx) => (
            <li key={idx}>{rec}</li>
          ))}
        </ul>
      </section>

      {/* Detailed Issue List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-[#0F2140] dark:text-white">
              Rincian Catatan Penulisan ({filteredIssues.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {selectedCategory === 'all'
                ? 'Menampilkan seluruh catatan dari 10 aspek evaluasi.'
                : 'Menampilkan kategori terpilih. Klik tombol reset untuk melihat semua.'}
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Tampilkan Semua Kategori
            </button>
          )}
        </div>

        {filteredIssues.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/70 p-8 text-center dark:border-emerald-800/60 dark:bg-emerald-950/30">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
            <p className="mt-2 text-sm font-semibold text-emerald-950 dark:text-emerald-200">
              Tidak ditemukan catatan kendala pada kategori ini.
            </p>
            <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
              Struktur dan mekanika penulisan pada aspek ini sudah tergolong rapi.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredIssues.map((issue) => (
              <article
                key={issue.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {issue.severity === 'high' ? (
                      <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                    ) : issue.severity === 'medium' ? (
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <PenTool className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    )}
                    <span className="text-xs font-bold text-[#0F2140] dark:text-white">
                      {issue.categoryLabel}
                    </span>
                    <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {issue.location}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      issue.severity === 'high'
                        ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                        : issue.severity === 'medium'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                    }`}
                  >
                    {issue.severity === 'high'
                      ? 'Prioritas Tinggi'
                      : issue.severity === 'medium'
                        ? 'Sedang'
                        : 'Saran Ringan'}
                  </span>
                </div>

                <blockquote className="mt-2.5 rounded-lg border-l-2 border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {issue.excerpt}
                </blockquote>

                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <strong>Analisis:</strong> {issue.explanation}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#1E3A6E] dark:text-sky-300">
                  <strong>Rekomendasi:</strong> {issue.recommendation}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <DisclaimerBanner compact />
    </div>
  );
}
