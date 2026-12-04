import { useState, type ReactNode } from 'react';
import {
  BookOpen,
  FileSearch,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  PenTool,
  Settings,
  ShieldCheck,
  Sun,
  X,
  BookMarked,
  GraduationCap,
} from 'lucide-react';
import type { AnalysisResult, NavMenuKey } from '../types/analysis';

interface LayoutProps {
  activeMenu: NavMenuKey;
  onSelectMenu: (menu: NavMenuKey) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  currentResult: AnalysisResult | null;
  historyCount: number;
  children: ReactNode;
}

interface NavItem {
  key: NavMenuKey;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    description: 'Ringkasan & grafik hasil',
    icon: LayoutDashboard,
  },
  {
    key: 'detector',
    label: 'AI Detector',
    description: 'Input dokumen & highlight',
    icon: FileSearch,
  },
  {
    key: 'writing',
    label: 'Analisis Penulisan',
    description: 'Evaluasi 10 aspek akademik',
    icon: PenTool,
  },
  {
    key: 'references',
    label: 'Pemeriksaan Referensi',
    description: 'Daftar pustaka, DOI & URL',
    icon: BookMarked,
  },
  {
    key: 'history',
    label: 'Riwayat Pemeriksaan',
    description: 'Ringkasan lokal opsional',
    icon: History,
  },
  {
    key: 'settings',
    label: 'Pengaturan',
    description: 'Tema, privasi & lisensi',
    icon: Settings,
  },
  {
    key: 'guide',
    label: 'Panduan Penggunaan',
    description: 'Rumus, indikator & FAQ',
    icon: BookOpen,
  },
];

export function Layout({
  activeMenu,
  onSelectMenu,
  isDark,
  onToggleTheme,
  currentResult,
  historyCount,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.key === activeMenu) ?? NAV_ITEMS[0];

  const handleNavClick = (key: NavMenuKey) => {
    onSelectMenu(key);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0F2140] text-slate-100 dark:bg-slate-950 dark:border-r dark:border-slate-800">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <button
          type="button"
          onClick={() => handleNavClick('detector')}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/12 text-sky-300 ring-1 ring-white/20">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">
              Academic AI Detector
            </div>
            <div className="text-[11px] font-medium text-slate-300/80">
              Analisis Pola Penulisan Lokal
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu navigasi"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 min-[900px]:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation List */}
      <nav aria-label="Menu utama" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-white text-[#0F2140] shadow-sm dark:bg-sky-500/15 dark:text-sky-300 dark:ring-1 dark:ring-sky-500/30'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive
                    ? 'text-[#0F2140] dark:text-sky-400'
                    : 'text-slate-400 group-hover:text-sky-300'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">{item.label}</span>
                  {item.key === 'history' && historyCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        isActive
                          ? 'bg-[#0F2140]/10 text-[#0F2140] dark:bg-sky-500/20 dark:text-sky-200'
                          : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {historyCount}
                    </span>
                  )}
                </div>
                <div
                  className={`truncate text-[11px] ${
                    isActive
                      ? 'text-slate-600 dark:text-sky-200/70'
                      : 'text-slate-400 group-hover:text-slate-300'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Local Privacy Badge */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/6 p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>100% Pemrosesan Lokal</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85">
            Dokumen diproses langsung di browser Anda tanpa API eksternal, tanpa server, dan tanpa pelacakan.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 min-[900px]:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 min-[900px]:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col min-[900px]:pl-68">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 min-[900px]:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-[#0F2140] dark:text-white sm:text-lg">
                {activeNav.label}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
                {activeNav.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {currentResult && (
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 md:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="max-w-44 truncate font-medium text-slate-700 dark:text-slate-200">
                  {currentResult.metadata.documentName}
                </span>
                <span className="text-slate-400">|</span>
                <span className="font-semibold text-[#0F2140] dark:text-sky-300">
                  {currentResult.status === 'ok'
                    ? `Indikasi AI ${currentResult.scores.writingPatternIndex}%`
                    : 'Data Minim'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              title={isDark ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#0F2140]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}
