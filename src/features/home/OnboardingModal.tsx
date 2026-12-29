import React, { useState } from 'react';
import { AudioWaveform, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '../../shared/Button';
import type { UserGoalId } from '../../core/types/voice';

interface OnboardingModalProps {
  onComplete: (goal: UserGoalId, startBaselineNow: boolean) => void;
}

const GOALS: { id: UserGoalId; title: string; desc: string }[] = [
  { id: 'clear_speech', title: 'Nói rõ chữ, hết ngọng', desc: 'Mở khẩu hình, sửa L/N, Ch/Tr, S/X và không nuốt âm.' },
  { id: 'strong_breath', title: 'Giọng khỏe, có lực hơi bụng', desc: 'Nói câu dài không hụt hơi, không rát cổ họng.' },
  { id: 'less_monotone', title: 'Bớt đều đều, có trầm bổng', desc: 'Tạo ngữ điệu tự nhiên, ấm áp và cuốn hút người nghe.' },
  { id: 'no_fillers', title: 'Giảm từ đệm "À, Ờ"', desc: 'Làm chủ tốc độ nói, biết ngắt nghỉ tự tin trước đám đông.' },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ onComplete }) => {
  const [selectedGoal, setSelectedGoal] = useState<UserGoalId>('strong_breath');

  return (
    <div className="fixed inset-0 z-50 bg-studio-bg overflow-y-auto p-4 py-6 flex flex-col">
      <div className="w-full max-w-lg mx-auto my-auto bg-white border border-studio-border rounded-3xl shadow-lg p-5 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-studio-primary text-white flex items-center justify-center shadow-sm">
            <AudioWaveform className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Chào mừng đến ThanhÂm Studio</h1>
            <p className="text-sm text-slate-500">Lộ trình 14 ngày luyện giọng giao tiếp (5–10 phút/ngày)</p>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-slate-800">Mục tiêu ưu tiên nhất của bạn là gì?</p>
          <div className="grid grid-cols-1 gap-2.5">
            {GOALS.map((g) => {
              const active = selectedGoal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGoal(g.id)}
                  className={`text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                    active
                      ? 'border-studio-primary bg-teal-50/70 ring-1 ring-studio-primary/30'
                      : 'border-studio-border hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2
                    className={`w-5 h-5 mt-0.5 shrink-0 ${
                      active ? 'text-studio-primary' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{g.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{g.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-studio-primary shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-800">Riêng tư 100%:</strong> Âm thanh micro và bản ghi chỉ được xử lý và lưu ngay trên thiết bị của bạn, không gửi lên bất kỳ máy chủ nào.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => onComplete(selectedGoal, true)}
          >
            <span>Làm Test giọng đầu vào (90 giây)</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="md"
            fullWidth
            onClick={() => onComplete(selectedGoal, false)}
          >
            Bỏ qua, vào Lộ trình Ngày 1 ngay
          </Button>
        </div>
      </div>
    </div>
  );
};
