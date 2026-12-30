import { useEffect, useRef, useState } from 'react';
import {
  FileCode2,
  Printer,
  Trash2,
  Lock,
  Sun,
  Moon,
  Sparkles,
  Menu,
  X,
  LayoutDashboard,
  GitCompareArrows,
  History,
  Download,
  RotateCcw,
  ChevronDown,
  BookmarkPlus,
} from 'lucide-react';
import { DEMO_SCENARIOS } from '../data/demoRequests';
import type { ScopingAnalysis } from '../types/brief';
import type { ThemeMode } from '../hooks/useTheme';

export type AppView = 'workspace' | 'diff' | 'history';

interface NavbarProps {
  activeView: AppView;
  analysis: ScopingAnalysis | null;
  historyCount: number;
  theme: ThemeMode;
  onSelectView: (view: AppView) => void;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onOpenAudit: () => void;
  onExportMarkdown: () => void;
  onSaveToHistory: () => void;
  onPrint: () => void;
  onClearAll: () => void;
  onReplayIntro: () => void;
  onSelectDemo: (demoId: string) => void;
}

export function Navbar({
  activeView,
  analysis,
  historyCount,
  theme,
  onSelectView,
  onToggleTheme,
  onOpenAssistant,
  onOpenAudit,
  onExportMarkdown,
  onSaveToHistory,
  onPrint,
  onClearAll,
  onReplayIntro,
  onSelectDemo,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const hasContent = Boolean(analysis && analysis.rawText.trim().length > 0);
  const unresolvedCount = analysis
    ? analysis.scoreBreakdown.missingDimensions + analysis.scoreBreakdown.unclearDimensions
    : 0;

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string | number;
  }> = [
    { id: 'workspace', label: 'Workspace', icon: LayoutDashboard },
    {
      id: 'diff',
      label: 'Revision Diff',
      icon: GitCompareArrows,
      badge: unresolvedCount > 0 ? `${unresolvedCount} open` : undefined,
    },
    {
      id: 'history',
      label: 'History',
      icon: History,
      badge: historyCount > 0 ? historyCount : undefined,
    },
  ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl transition-colors duration-300 dark:border-slate-800/80 dark:bg-slate-950/80">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6"
      >
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectView('workspace')}
            className="group flex items-center gap-2.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-white p-1 shadow-xs transition-transform duration-200 group-hover:scale-105 dark:border-white/15">
              <img
                src="/logo.png"
                alt="BriefReady Logo"
                className="h-full w-full rounded-lg object-contain"
              />
            </span>
            <span className="flex flex-col">
              <span className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  BriefReady
                </span>
                <span className="hidden items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline-flex dark:border-emerald-500/30 dark:text-emerald-300">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  Local-Only
                </span>
              </span>
              <span className="hidden text-[11px] text-slate-500 xl:inline dark:text-slate-400">
                Evidence-backed project scoping
              </span>
            </span>
          </button>
        </div>

        {/* Center: Clean Segmented Primary Navigation (Desktop) */}
        <div className="hidden items-center rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1 lg:flex dark:border-white/10 dark:bg-slate-900/90">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Uncluttered Action Cluster + Tools Menu Dropdown */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:opacity-95 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" />
            <span className="hidden sm:inline">Voice AI</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/12 dark:bg-slate-900 dark:text-amber-300 dark:hover:border-white/25 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Desktop Tools Dropdown Menu */}
          <div className="relative hidden sm:block" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/12 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>Menu</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                  menuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Workspace actions menu"
                className="animate-fade-up absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/12 dark:bg-slate-900/95 dark:shadow-black/50"
              >
                <div className="px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Export &amp; Audit
                </div>

                <button
                  type="button"
                  role="menuitem"
                  disabled={!hasContent}
                  onClick={() => {
                    onSaveToHistory();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-white/8 cursor-pointer"
                >
                  <BookmarkPlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Save Brief to History</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenAudit();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/8 cursor-pointer"
                >
                  <FileCode2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>Audit JSON &amp; Guardrails</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={!hasContent}
                  onClick={() => {
                    onExportMarkdown();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-white/8 cursor-pointer"
                >
                  <Download className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  <span>Download Markdown (.md)</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={!hasContent}
                  onClick={() => {
                    onPrint();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-white/8 cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  <span>Print / Save as PDF</span>
                </button>

                <div className="my-1.5 border-t border-slate-200/80 dark:border-white/10" />

                <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Quick Load Demo
                </div>
                {DEMO_SCENARIOS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectDemo(demo.id);
                      onSelectView('workspace');
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <span>{demo.title}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-white/10 dark:text-slate-400">
                      {demo.badge}
                    </span>
                  </button>
                ))}

                <div className="my-1.5 border-t border-slate-200/80 dark:border-white/10" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onReplayIntro();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/8 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay Splash Intro</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onClearAll();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Clear Draft &amp; Local Storage</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-white/12 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="animate-fade-up border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-slate-950/95">
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectView(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/8'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] dark:bg-white/10">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                onOpenAudit();
                setMobileOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 dark:border-white/12 dark:text-slate-200 cursor-pointer"
            >
              <FileCode2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Audit JSON</span>
            </button>
            <button
              type="button"
              disabled={!hasContent}
              onClick={() => {
                onExportMarkdown();
                setMobileOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-white/12 dark:text-slate-200 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export .md</span>
            </button>
            <button
              type="button"
              disabled={!hasContent}
              onClick={() => {
                onSaveToHistory();
                setMobileOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-white/12 dark:text-slate-200 cursor-pointer"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Save History</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setMobileOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-medium text-rose-600 dark:border-rose-500/30 dark:text-rose-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Draft</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
