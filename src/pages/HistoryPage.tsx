import { useMemo, useState } from 'react';
import {
  Clock,
  FileText,
  History,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { AppSettings, HistoryRecord } from '../types/analysis';
import {
  formatDateTimeID,
  formatNumberID,
  formatSourceTypeLabel,
} from '../utils/formatters';

interface HistoryPageProps {
  history: HistoryRecord[];
  settings: AppSettings;
  onToggleHistoryConsent: (enabled: boolean) => void;
  onDeleteItem: (id: string) => void;
  onClearAllHistory: () => void;
}

export function HistoryPage({
  history,
  settings,
  onToggleHistoryConsent,
  onDeleteItem,
  onClearAllHistory,
}: HistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.documentName.toLowerCase().includes(q) ||
        item.languageLabel.toLowerCase().includes(q) ||
        item.indexLabel.toLowerCase().includes(q)
    );
  }, [history, searchQuery]);

  const activeRecord = useMemo(
    () => filtered.find((h) => h.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId]
  );

  return (
    <div className="space-y-6">
      {/* Opt-In Privacy Consent Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F2140]/10 text-[#0F2140] dark:bg-sky-500/15 dark:text-sky-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F2140] dark:text-white">
                Penyimpanan Riwayat Ringkas Lokal (Persetujuan Pengguna)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Riwayat hanya menyimpan <strong>metadata dan ringkasan skor</strong> di LocalStorage
                browser Anda. <strong>Isi teks lengkap dokumen tidak pernah disimpan</strong> secara
                permanen demi menjaga kerahasiaan karya ilmiah Anda.
              </p>
            </div>
          </div>

          <label className="inline-flex shrink-0 items-center gap-2.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:self-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.saveHistoryConsent}
              onChange={(e) => onToggleHistoryConsent(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0F2140] dark:accent-sky-500 cursor-pointer"
            />
            <span>
              {settings.saveHistoryConsent ? 'Riwayat Aktif' : 'Aktifkan Riwayat'}
            </span>
          </label>
        </div>
      </section>

      {/* Search & Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari riwayat berdasarkan nama dokumen, bahasa, atau kategori..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-[#1E3A6E] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {history.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllHistory();
                      setConfirmClear(false);
                      setSelectedId(null);
                    }}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                  >
                    Konfirmasi Hapus Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Seluruh Riwayat</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* History Split View */}
        {filtered.length === 0 ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center dark:border-slate-700 dark:bg-slate-950/50">
            <History className="h-8 w-8 text-slate-400" />
            <p className="mt-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {history.length === 0
                ? 'Belum ada riwayat pemeriksaan tersimpan'
                : 'Tidak ada riwayat yang cocok dengan kata kunci pencarian'}
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              {settings.saveHistoryConsent
                ? 'Setiap pemeriksaan baru di menu AI Detector akan otomatis dicatat ringkasannya di sini.'
                : 'Aktifkan persetujuan penyimpanan riwayat di atas agar ringkasan pemeriksaan berikutnya tersimpan di browser Anda.'}
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* List */}
            <div className="space-y-2.5 lg:col-span-5">
              {filtered.map((item) => {
                const isActive = activeRecord?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`rounded-xl border p-3.5 transition cursor-pointer ${
                      isActive
                        ? 'border-[#0F2140] bg-[#0F2140]/5 ring-1 ring-[#0F2140] dark:border-sky-400 dark:bg-sky-950/40 dark:ring-sky-400'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-[#0F2140] dark:text-sky-400" />
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {item.documentName}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span>{formatDateTimeID(item.analyzedAt)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label={`Hapus riwayat ${item.documentName}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteItem(item.id);
                        }}
                        className="rounded-md p-1 text-slate-400 hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-950 dark:hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-600 dark:text-slate-300">
                        {formatNumberID(item.wordCount)} kata • {item.languageLabel}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          item.status === 'insufficient_data'
                            ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            : item.indexCategory === 'perhatian_lebih'
                              ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                              : item.indexCategory === 'tinjau_moderat'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}
                      >
                        {item.status === 'ok'
                          ? `AI ${item.writingPatternIndex}%`
                          : 'Data Minim'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Detail Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-950/60 lg:col-span-7">
              {activeRecord ? (
                <div className="space-y-4">
                  <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                    <h3 className="text-base font-bold text-[#0F2140] dark:text-white">
                      {activeRecord.documentName}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateTimeID(activeRecord.analyzedAt)} •{' '}
                      {formatSourceTypeLabel(activeRecord.sourceType)} •{' '}
                      {activeRecord.languageLabel}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {[
                      {
                        label: 'Persentase Indikasi AI',
                        value:
                          activeRecord.status === 'ok'
                            ? `${activeRecord.writingPatternIndex}%`
                            : 'Data Minim',
                      },
                      { label: 'Keseragaman', value: `${activeRecord.uniformityScore}%` },
                      {
                        label: 'Pengulangan Frasa',
                        value: `${activeRecord.phraseRepetitionScore}%`,
                      },
                      {
                        label: 'Variasi Kalimat',
                        value: `${activeRecord.sentenceVariationScore}%`,
                      },
                      {
                        label: 'Keragaman Kosakata',
                        value: `${activeRecord.lexicalDiversityScore}%`,
                      },
                      { label: 'Keterbacaan', value: `${activeRecord.readabilityScore}%` },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.label}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-[#0F2140] dark:text-white">
                          {s.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg bg-red-100 px-2.5 py-1 font-medium text-red-800 dark:bg-red-950 dark:text-red-300">
                      Merah: {activeRecord.highlightCounts.red}
                    </span>
                    <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      Kuning: {activeRecord.highlightCounts.yellow}
                    </span>
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Hijau: {activeRecord.highlightCounts.green}
                    </span>
                    <span className="rounded-lg bg-slate-200 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Catatan Penulisan: {activeRecord.writingIssuesCount}
                    </span>
                    <span className="rounded-lg bg-slate-200 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      Referensi: {activeRecord.referenceEntriesCount}
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Kesimpulan Ringkas
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {activeRecord.conclusion}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
