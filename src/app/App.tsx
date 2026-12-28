import React, { useState } from 'react';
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

export const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>({ name: 'tab', tab: 'home' });
  const { hasCompletedOnboarding, streak, completeOnboarding } = useProgressStore();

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
            setRoute({ name: 'tab', tab: route.returnTab });
          }
        }}
        onExit={() => setRoute({ name: 'tab', tab: route.returnTab })}
      />
    );
  }

  if (route.name === 'baseline') {
    return (
      <BaselineTestPage
        onExit={() => setRoute({ name: 'tab', tab: route.returnTab })}
      />
    );
  }

  return (
    <AppShell
      activeTab={currentTab}
      onSelectTab={(tab) => setRoute({ name: 'tab', tab })}
      onStartBaseline={() => setRoute({ name: 'baseline', returnTab: currentTab })}
      streak={streak}
    >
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
