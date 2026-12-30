import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AppShell } from './AppShell';
import type { AppRoute, MainTab } from './routes';
import { useProgressStore } from '../core/storage/progressStore';
import { OnboardingModal } from '../features/home/OnboardingModal';
import { HomePage } from '../features/home/HomePage';
import { LibraryPage } from '../features/library/LibraryPage';
import { PracticeRoomPage } from '../features/practice/PracticeRoomPage';
import { BaselineTestPage } from '../features/baseline/BaselineTestPage';
import { VaultPage } from '../features/vault/VaultPage';
import { ProgressPage } from '../features/vault/ProgressPage';

const VALID_TABS: MainTab[] = ['home', 'library', 'vault', 'progress'];

function getInitialTabFromHash(): MainTab {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace('#', '') as MainTab;
  return VALID_TABS.includes(raw) ? raw : 'home';
}

function detectInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Zalo|FBAN|FBAV|Instagram|Line\/|Musical_ly|TikTok/i.test(ua);
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>(() => ({
    name: 'tab',
    tab: getInitialTabFromHash(),
  }));
  const [showInAppBanner, setShowInAppBanner] = useState<boolean>(() => detectInAppBrowser());
  const { hasCompletedOnboarding, streak, completeOnboarding, hydrateFromBackup } =
    useProgressStore();

  useEffect(() => {
    void hydrateFromBackup();
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => undefined);
    }
  }, [hydrateFromBackup]);

  const selectTab = (tab: MainTab) => {
    setRoute({ name: 'tab', tab });
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${tab}`);
    }
  };

  const currentTab: MainTab = route.name === 'tab' ? route.tab : route.returnTab;

  if (!hasCompletedOnboarding) {
    return (
      <OnboardingModal
        onComplete={(goal, startBaselineNow) => {
          completeOnboarding(goal);
          if (startBaselineNow) {
            setRoute({ name: 'baseline', returnTab: 'home' });
          }
        }}
      />
    );
  }

  if (route.name === 'practice') {
    return (
      <PracticeRoomPage
        exerciseIds={route.exerciseIds}
        currentIndex={route.currentIndex}
        dayNumber={route.dayNumber}
        onNextExercise={() => {
          if (route.currentIndex + 1 < route.exerciseIds.length) {
            setRoute({
              ...route,
              currentIndex: route.currentIndex + 1,
            });
          } else {
            selectTab(route.returnTab);
          }
        }}
        onExit={() => selectTab(route.returnTab)}
      />
    );
  }

  if (route.name === 'baseline') {
    return <BaselineTestPage onExit={() => selectTab(route.returnTab)} />;
  }

  return (
    <AppShell
      activeTab={currentTab}
      onSelectTab={selectTab}
      onStartBaseline={() => setRoute({ name: 'baseline', returnTab: currentTab })}
      streak={streak}
    >
      {showInAppBanner && (
        <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 leading-relaxed">
              <strong className="font-bold">Lưu ý lưu tiến độ:</strong> Bạn đang mở web trong trình
              duyệt của Zalo/Facebook nên dữ liệu có thể bị xóa khi thoát. Hãy bấm{' '}
              <strong>⋯ → Mở bằng Safari / Chrome</strong> (và thêm ra Màn hình chính) để lưu
              tiến độ vĩnh viễn!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowInAppBanner(false)}
            className="p-1 text-amber-700 hover:bg-amber-100 rounded-lg shrink-0"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {currentTab === 'home' && (
        <HomePage
          onStartDaySession={(dayNumber, exerciseIds) =>
            setRoute({
              name: 'practice',
              exerciseIds,
              currentIndex: 0,
              dayNumber,
              returnTab: 'home',
            })
          }
          onStartSingleExercise={(exerciseId, dayNumber) =>
            setRoute({
              name: 'practice',
              exerciseIds: [exerciseId],
              currentIndex: 0,
              dayNumber,
              returnTab: 'home',
            })
          }
          onStartBaseline={() => setRoute({ name: 'baseline', returnTab: 'home' })}
        />
      )}

      {currentTab === 'library' && (
        <LibraryPage
          onStartExercise={(exerciseId) =>
            setRoute({
              name: 'practice',
              exerciseIds: [exerciseId],
              currentIndex: 0,
              returnTab: 'library',
            })
          }
        />
      )}

      {currentTab === 'vault' && (
        <VaultPage onStartBaseline={() => setRoute({ name: 'baseline', returnTab: 'vault' })} />
      )}

      {currentTab === 'progress' && <ProgressPage />}
    </AppShell>
  );
};

export default App;
