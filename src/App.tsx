import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { runAnalysisInWorker } from './engine/workerClient';
import { DashboardPage } from './pages/DashboardPage';
import { DetectorPage } from './pages/DetectorPage';
import { GuidePage } from './pages/GuidePage';
import { HistoryPage } from './pages/HistoryPage';
import { ReferenceCheckPage } from './pages/ReferenceCheckPage';
import { SettingsPage } from './pages/SettingsPage';
import { WritingAnalysisPage } from './pages/WritingAnalysisPage';
import type {
  AnalysisResult,
  AppSettings,
  DocumentSourceType,
  HistoryRecord,
  NavMenuKey,
} from './types/analysis';
import {
  clearAllHistory,
  clearAllLocalData,
  DEFAULT_SETTINGS,
  deleteHistoryRecord,
  loadHistory,
  loadSettings,
  saveHistoryRecord,
  saveSettings,
  toHistoryRecord,
} from './utils/storage';

export function App() {
  const [activeMenu, setActiveMenu] = useState<NavMenuKey>('detector');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistory());
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const isDark =
    settings.theme === 'dark' || (settings.theme === 'system' && systemPrefersDark);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleToggleTheme = () => {
    handleUpdateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const handleRunAnalysis = async (payload: {
    text: string;
    documentName: string;
    sourceType: DocumentSourceType;
    fileSizeBytes: number;
    pageCount?: number;
  }) => {
    setIsAnalyzing(true);
    try {
      const analysis = await runAnalysisInWorker({
        ...payload,
        settings,
      });
      setResult(analysis);
      if (settings.saveHistoryConsent) {
        const record = toHistoryRecord(analysis);
        const nextHistory = saveHistoryRecord(record);
        setHistory(nextHistory);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory(deleteHistoryRecord(id));
  };

  const handleClearAllHistory = () => {
    clearAllHistory();
    setHistory([]);
  };

  const handleResetAllLocalData = () => {
    clearAllLocalData();
    setHistory([]);
    setSettings({ ...DEFAULT_SETTINGS });
  };

  return (
    <Layout
      activeMenu={activeMenu}
      onSelectMenu={setActiveMenu}
      isDark={isDark}
      onToggleTheme={handleToggleTheme}
      currentResult={result}
      historyCount={history.length}
    >
      {activeMenu === 'dashboard' && (
        <DashboardPage
          result={result}
          history={history}
          isDark={isDark}
          onNavigate={setActiveMenu}
        />
      )}

      {activeMenu === 'detector' && (
        <DetectorPage
          settings={settings}
          result={result}
          isAnalyzing={isAnalyzing}
          onRunAnalysis={handleRunAnalysis}
          onNavigate={setActiveMenu}
        />
      )}

      {activeMenu === 'writing' && (
        <WritingAnalysisPage result={result} onNavigate={setActiveMenu} />
      )}

      {activeMenu === 'references' && (
        <ReferenceCheckPage result={result} onNavigate={setActiveMenu} />
      )}

      {activeMenu === 'history' && (
        <HistoryPage
          history={history}
          settings={settings}
          onToggleHistoryConsent={(enabled) =>
            handleUpdateSettings({ saveHistoryConsent: enabled })
          }
          onDeleteItem={handleDeleteHistoryItem}
          onClearAllHistory={handleClearAllHistory}
        />
      )}

      {activeMenu === 'settings' && (
        <SettingsPage
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetAllLocalData={handleResetAllLocalData}
        />
      )}

      {activeMenu === 'guide' && <GuidePage />}
    </Layout>
  );
}

export default App;
