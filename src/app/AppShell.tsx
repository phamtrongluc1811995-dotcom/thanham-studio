import React from 'react';
import { Home, BookOpen, Mic, TrendingUp, AudioWaveform, Sparkles, Flame } from 'lucide-react';
import type { MainTab } from './routes';

interface AppShellProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onStartBaseline: () => void;
  streak: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Hôm nay', icon: Home },
  { id: 'library', label: 'Thư viện', icon: BookOpen },
  { id: 'vault', label: 'Kho thu âm', icon: Mic },
  { id: 'progress', label: 'Tiến bộ', icon: TrendingUp },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onStartBaseline,
  streak,
  children,
}) => {
  return (
    <div className="min-h-screen bg-studio-bg text-slate-900 flex flex-col md:flex-row">
      {/* Mobile Top Header (<768px) — Full parity with Desktop Sidebar */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-studio-border px-4 py-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-9 h-9 rounded-xl bg-studio-primary flex items-center justify-center text-white shadow-sm shrink-0">
              <AudioWaveform className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                ThanhÂm Studio
              </h1>
              <p className="text-[10px] text-slate-500 leading-tight">Luyện giọng giao tiếp</p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{streak}</span>
            </div>
            <button
              type="button"
              onClick={onStartBaseline}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-teal-50 text-studio-primary border border-teal-200 active:scale-95 transition-transform"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Test 90s</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Sidebar (240px) */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:fixed md:inset-y-0 bg-white border-r border-studio-border z-30">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-studio-border">
          <div className="w-10 h-10 rounded-xl bg-studio-primary flex items-center justify-center text-white shadow-sm">
            <AudioWaveform className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">ThanhÂm Studio</h1>
            <p className="text-[11px] text-slate-500">Luyện giọng giao tiếp</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-teal-50 text-studio-primary'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-studio-border space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">Chuỗi luyện tập</span>
            <span className="text-sm font-bold text-amber-600">{streak} ngày</span>
          </div>
          <button
            type="button"
            onClick={onStartBaseline}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-teal-50 text-studio-primary border border-teal-200 hover:bg-teal-100 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Test lại giọng (90s)</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-60 pb-24 md:pb-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation (<768px) */}
      <nav
        aria-label="Điều hướng chính"
        className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-studio-border z-30 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-studio-primary' : 'text-slate-500'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className="text-[11px] font-semibold leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
