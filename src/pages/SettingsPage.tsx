import { useState } from 'react';
import {
  Cpu,
  Monitor,
  Moon,
  Scale,
  ShieldCheck,
  Sliders,
  Sun,
  Trash2,
} from 'lucide-react';
import { FUTURE_ML_REQUIREMENTS, localMLRegistry } from '../engine/ml/registry';
import type { AppSettings } from '../types/analysis';
import { OPEN_SOURCE_LICENSES } from '../utils/licenses';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetAllLocalData: () => void;
}

export function SettingsPage({
  settings,
  onUpdateSettings,
  onResetAllLocalData,
}: SettingsPageProps) {
  const [clearedNotice, setClearedNotice] = useState(false);
  const mlStatus = localMLRegistry.getStatus();

  const handleClearAll = () => {
    onResetAllLocalData();
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Appearance & Theme */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-[#0F2140] dark:text-white">
          <Sun className="h-5 w-5" />
          <h2>Tampilan & Tema Antarmuka</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Pilih mode terang, mode gelap, atau mengikuti preferensi sistem operasi perangkat Anda.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(
            [
              { key: 'light', label: 'Light Mode', desc: 'Putih & Navy Akademik', icon: Sun },
              { key: 'dark', label: 'Dark Mode', desc: 'Nyaman untuk baca malam', icon: Moon },
              { key: 'system', label: 'Ikuti Sistem', desc: 'Otomatis sesuai OS', icon: Monitor },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = settings.theme === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onUpdateSettings({ theme: opt.key })}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-[#0F2140] bg-[#0F2140]/5 ring-1 ring-[#0F2140] dark:border-sky-400 dark:bg-sky-950/40 dark:ring-sky-400'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50'
                }`}
              >
                <Icon className="h-5 w-5 text-[#0F2140] dark:text-sky-400" />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {opt.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Analysis Thresholds & Privacy */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-base font-semibold text-[#0F2140] dark:text-white">
            <Sliders className="h-5 w-5" />
            <h2>Parameter Analisis & Keamanan File</h2>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="max-file-size" className="font-semibold text-slate-700 dark:text-slate-200">
                  Batas Ukuran File Aman (MB)
                </label>
                <span className="font-bold text-[#0F2140] dark:text-sky-300">
                  {settings.maxFileSizeMB} MB
                </span>
              </div>
              <input
                id="max-file-size"
                type="range"
                min={2}
                max={40}
                value={settings.maxFileSizeMB}
                onChange={(e) => onUpdateSettings({ maxFileSizeMB: Number(e.target.value) })}
                className="mt-2 w-full accent-[#0F2140] dark:accent-sky-500"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Melindungi memori browser saat memproses PDF atau DOCX berukuran besar secara lokal.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="long-sentence" className="font-semibold text-slate-700 dark:text-slate-200">
                  Ambang Kalimat Terlalu Panjang (Kata)
                </label>
                <span className="font-bold text-[#0F2140] dark:text-sky-300">
                  {settings.longSentenceThreshold} kata
                </span>
              </div>
              <input
                id="long-sentence"
                type="range"
                min={25}
                max={55}
                value={settings.longSentenceThreshold}
                onChange={(e) =>
                  onUpdateSettings({ longSentenceThreshold: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#0F2140] dark:accent-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="short-sentence" className="font-semibold text-slate-700 dark:text-slate-200">
                  Ambang Kalimat Terlalu Pendek (Kata)
                </label>
                <span className="font-bold text-[#0F2140] dark:text-sky-300">
                  {settings.shortSentenceThreshold} kata
                </span>
              </div>
              <input
                id="short-sentence"
                type="range"
                min={3}
                max={9}
                value={settings.shortSentenceThreshold}
                onChange={(e) =>
                  onUpdateSettings({ shortSentenceThreshold: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#0F2140] dark:accent-sky-500"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-base font-semibold text-[#0F2140] dark:text-white">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2>Privasi & Penyimpanan Lokal</h2>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.saveHistoryConsent}
                onChange={(e) => onUpdateSettings({ saveHistoryConsent: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#0F2140] dark:accent-sky-500 cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">
                  Izinkan Penyimpanan Riwayat Ringkas di LocalStorage
                </div>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">
                  Hanya metadata (nama dokumen, tanggal, jumlah kata, skor ringkas) yang disimpan.
                  Isi naskah lengkap tidak pernah disimpan secara permanen.
                </p>
              </div>
            </label>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
              <div className="font-semibold">Jaminan Tanpa Pengiriman Data Eksternal</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px]">
                <li>Tidak ada server backend, database cloud, atau API Key.</li>
                <li>Font Inter dan worker PDF.js dibundel 100% lokal.</li>
                <li>Tidak ada cookie pelacakan atau skrip analitik pihak ketiga.</li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-300 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Seluruh Data Lokal (Riwayat & Pengaturan)</span>
              </button>
              {clearedNotice && (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Seluruh data LocalStorage telah dibersihkan.
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Future Local ML Architecture Readiness (Section 16) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-semibold text-[#0F2140] dark:text-white">
            <Cpu className="h-5 w-5" />
            <h2>Kesiapan Arsitektur Model Klasifikasi Lokal (Masa Depan)</h2>
          </div>
          <span className="rounded-full bg-slate-200 px-3 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Status: {mlStatus.enabled ? 'Aktif' : 'Nonaktif (Menunggu Model Tervalidasi)'}
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {mlStatus.reasonDisabled}
        </p>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <div className="font-semibold text-slate-900 dark:text-white">
            Prasyarat Aktivasi Adapter (ONNX Runtime Web / Transformers.js):
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-400">
            {FUTURE_ML_REQUIREMENTS.map((req, idx) => (
              <li key={idx}>{req}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Open Source Licenses Audit Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-[#0F2140] dark:text-white">
          <Scale className="h-5 w-5" />
          <h2>Audit Lisensi Library Open Source</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Seluruh pustaka yang digunakan bersifat gratis, terbuka (open source), dan kompatibel
          sepenuhnya di sisi browser.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                <th className="px-3 py-2.5 font-semibold">Library</th>
                <th className="px-3 py-2.5 font-semibold">Versi</th>
                <th className="px-3 py-2.5 font-semibold">Lisensi</th>
                <th className="px-3 py-2.5 font-semibold">Fungsi</th>
                <th className="px-3 py-2.5 font-semibold">Kompatibilitas Browser</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {OPEN_SOURCE_LICENSES.map((lib) => (
                <tr key={lib.name}>
                  <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">
                    {lib.name}
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px]">{lib.version}</td>
                  <td className="px-3 py-2">
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {lib.license}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{lib.purpose}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                    {lib.browserCompatible}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
