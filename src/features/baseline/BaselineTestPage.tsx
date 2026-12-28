import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../../shared/Button';
import { Card } from '../../shared/Card';

interface BaselineTestPageProps {
  onExit: () => void;
}

export const BaselineTestPage: React.FC<BaselineTestPageProps> = ({ onExit }) => {
  return (
    <div className="min-h-screen bg-studio-bg p-4 flex items-center justify-center">
      <Card className="max-w-md w-full space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Test giọng đầu vào (90 giây)</h2>
        <p className="text-sm text-slate-600">
          Bài Test đầu vào lưu Bản ghi Ngày 1 sẽ được hoàn thiện ở Milestone 4.
        </p>
        <Button variant="outline" fullWidth onClick={onExit}>
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại</span>
        </Button>
      </Card>
    </div>
  );
};
