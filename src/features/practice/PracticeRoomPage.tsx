import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../../shared/Button';
import { Card } from '../../shared/Card';
import { getExerciseById } from '../../data/seedData';

interface PracticeRoomPageProps {
  exerciseIds: string[];
  currentIndex: number;
  dayNumber?: number;
  onNextExercise: () => void;
  onExit: () => void;
}

export const PracticeRoomPage: React.FC<PracticeRoomPageProps> = ({
  exerciseIds,
  currentIndex,
  onExit,
}) => {
  const exercise = getExerciseById(exerciseIds[currentIndex] ?? '');

  return (
    <div className="min-h-screen bg-studio-bg p-4 flex items-center justify-center">
      <Card className="max-w-md w-full space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          {exercise ? exercise.title : 'Phòng luyện tập'}
        </h2>
        <p className="text-sm text-slate-600">
          Phòng tập tương tác 5 trạng thái sẽ được triển khai đầy đủ ở Milestone 3.
        </p>
        <Button variant="outline" fullWidth onClick={onExit}>
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại</span>
        </Button>
      </Card>
    </div>
  );
};
