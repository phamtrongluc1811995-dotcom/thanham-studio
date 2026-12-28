import React from 'react';
import { Card } from '../../shared/Card';

export const ProgressPage: React.FC = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-900">Tiến bộ luyện tập</h2>
      <Card>
        <p className="text-sm text-slate-600">
          Biểu đồ sức bền hơi thở và điểm luyện tập theo thời gian sẽ được hoàn thiện ở Milestone 4.
        </p>
      </Card>
    </div>
  );
};
