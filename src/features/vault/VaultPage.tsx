import React from 'react';
import { Card } from '../../shared/Card';

interface VaultPageProps {
  onStartBaseline: () => void;
}

export const VaultPage: React.FC<VaultPageProps> = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-900">Kho thu âm</h2>
      <Card>
        <p className="text-sm text-slate-600">
          Kho thu âm IndexedDB và thẻ so sánh Ngày 1 vs Hiện tại sẽ được hoàn thiện ở Milestone 4.
        </p>
      </Card>
    </div>
  );
};
