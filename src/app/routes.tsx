export type MainTab = 'home' | 'library' | 'vault' | 'progress';

export type AppRoute =
  | { name: 'tab'; tab: MainTab }
  | {
      name: 'practice';
      exerciseIds: string[];
      currentIndex: number;
      dayNumber?: number;
      returnTab: MainTab;
    }
  | {
      name: 'baseline';
      returnTab: MainTab;
    };
