import React from 'react';
import type { ExerciseType } from '../../../core/types/voice';

export type IllustrationKind =
  | 'belly_breathing'
  | 'hiss_teeth'
  | 'smile_pout'
  | 'five_vowels'
  | 'humming'
  | 'tongue_ln'
  | 'pitch_contour'
  | 'karaoke_pausing';

export function resolveIllustrationKind(
  exerciseId: string,
  exerciseType: ExerciseType
): IllustrationKind {
  if (exerciseId === 'ex_breath_426') return 'belly_breathing';
  if (exerciseId === 'ex_hiss_15s' || exerciseId === 'ex_hiss_25s' || exerciseId === 'ex_count_one_breath') {
    return 'hiss_teeth';
  }
  if (exerciseId === 'ex_smile_pout') return 'smile_pout';
  if (exerciseId === 'ex_five_vowels') return 'five_vowels';
  if (exerciseId === 'ex_humming_resonance') return 'humming';
  if (exerciseId === 'ex_ln_drill' || exerciseId === 'ex_consonants_chtr_sx') return 'tongue_ln';
  if (exerciseType === 'pitch_glide') return 'pitch_contour';
  return 'karaoke_pausing';
}

interface ExerciseIllustrationProps {
  kind: IllustrationKind;
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({ kind }) => {
  return (
    <div className="rounded-2xl bg-white border border-teal-200/70 p-3 flex flex-col items-center">
      {kind === 'belly_breathing' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa thở bụng">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#F8FAFC" />
          {/* Left: Inhale */}
          <text x="80" y="20" textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="700">
            HÍT VÀO (4s)
          </text>
          <circle cx="80" cy="40" r="10" fill="#CBD5E1" />
          <path d="M68 54 C64 78, 62 96, 68 112 L92 112 C104 96, 106 78, 92 54 Z" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2" />
          {/* Chest steady mark */}
          <line x1="56" y1="66" x2="72" y2="66" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          <text x="48" y="69" textAnchor="end" fill="#64748B" fontSize="9">Ngực yên</text>
          {/* Belly expand arrow */}
          <path d="M98 88 L114 88 M109 83 L115 88 L109 93" stroke="#0EA5E9" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="118" y="91" fill="#0369A1" fontSize="9" fontWeight="700">Bụng phình</text>

          {/* Divider */}
          <line x1="168" y1="16" x2="168" y2="116" stroke="#E2E8F0" strokeDasharray="4 4" />

          {/* Right: Exhale */}
          <text x="244" y="20" textAnchor="middle" fill="#0369A1" fontSize="11" fontWeight="700">
            THỞ RA (6s)
          </text>
          <circle cx="244" cy="40" r="10" fill="#CBD5E1" />
          <path d="M232 54 C230 78, 230 96, 234 112 L254 112 C252 96, 252 78, 256 54 Z" fill="#E0F2FE" stroke="#0EA5E9" strokeWidth="2" />
          <path d="M276 88 L260 88 M265 83 L259 88 L265 93" stroke="#0F766E" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="278" y="91" fill="#0F766E" fontSize="9" fontWeight="700">Xẹp</text>
        </svg>
      )}

      {kind === 'hiss_teeth' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa kỹ thuật xì hơi Sss qua khe răng">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#F8FAFC" />
          <text x="160" y="20" textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="700">
            CẮN NHẸ HAI HÀM RĂNG · ĐẨY HƠI MẢNH ĐỀU "Sss"
          </text>
          {/* Upper & lower teeth */}
          <rect x="44" y="42" width="44" height="22" rx="6" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
          <rect x="44" y="68" width="44" height="22" rx="6" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
          <text x="66" y="57" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="600">Răng trên</text>
          <text x="66" y="83" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="600">Răng dưới</text>

          {/* Thin steady airflow lines */}
          <path d="M92 66 L268 66" stroke="#10B981" strokeWidth="3.5" strokeDasharray="10 5" strokeLinecap="round" />
          <path d="M262 60 L272 66 L262 72" stroke="#10B981" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M96 58 L220 58" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="6 6" />
          <path d="M96 74 L220 74" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="6 6" />

          <rect x="118" y="84" width="154" height="26" rx="8" fill="#ECFDF5" stroke="#A7F3D0" />
          <text x="195" y="101" textAnchor="middle" fill="#047857" fontSize="10" fontWeight="700">
            Luồng hơi mảnh, đều (không xả ồ ạt)
          </text>
          <text x="66" y="114" textAnchor="middle" fill="#64748B" fontSize="9">Khe răng 1mm</text>
        </svg>
      )}

      {kind === 'smile_pout' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa cơ miệng Cười Chu">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#F8FAFC" />
          {/* Smile (I) */}
          <text x="82" y="22" textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="700">
            1. CƯỜI TƯƠI (Chữ I)
          </text>
          <ellipse cx="82" cy="70" rx="46" ry="18" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2.5" />
          <path d="M44 70 Q82 86 120 70" fill="none" stroke="#0F766E" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M30 70 L20 70 M134 70 L144 70" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          <text x="82" y="112" textAnchor="middle" fill="#475569" fontSize="10">Kéo căng 2 khóe miệng (3s)</text>

          {/* Arrow */}
          <text x="162" y="74" textAnchor="middle" fill="#94A3B8" fontSize="16" fontWeight="700">↔</text>

          {/* Pout (U) */}
          <text x="240" y="22" textAnchor="middle" fill="#0369A1" fontSize="11" fontWeight="700">
            2. CHU MÔI (Chữ U)
          </text>
          <circle cx="240" cy="70" r="22" fill="#E0F2FE" stroke="#0EA5E9" strokeWidth="2.5" />
          <circle cx="240" cy="70" r="9" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
          <text x="240" y="112" textAnchor="middle" fill="#475569" fontSize="10">Chu tròn môi về trước (3s)</text>
        </svg>
      )}

      {kind === 'five_vowels' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa khẩu hình 5 nguyên âm A O E I U">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#F8FAFC" />
          <text x="160" y="20" textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="700">
            MỞ RÕ KHẨU HÌNH 5 NGUYÊN ÂM (GIỮ 2–3s/ÂM)
          </text>
          {[
            { letter: 'A', cx: 38, rx: 14, ry: 20, hint: 'Mở rộng' },
            { letter: 'O', cx: 99, rx: 16, ry: 17, hint: 'Tròn dọc' },
            { letter: 'E', cx: 160, rx: 20, ry: 12, hint: 'Mở ngang' },
            { letter: 'I', cx: 221, rx: 22, ry: 7, hint: 'Cười tươi' },
            { letter: 'U', cx: 282, rx: 10, ry: 10, hint: 'Chu tròn' },
          ].map((v) => (
            <g key={v.letter}>
              <ellipse cx={v.cx} cy="64" rx={v.rx} ry={v.ry} fill="#CCFBF1" stroke="#0F766E" strokeWidth="2.5" />
              <text x={v.cx} y="68" textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="800">
                {v.letter}
              </text>
              <text x={v.cx} y="106" textAnchor="middle" fill="#64748B" fontSize="9.5" fontWeight="600">
                {v.hint}
              </text>
            </g>
          ))}
        </svg>
      )}

      {kind === 'humming' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa cộng hưởng ngân âm Mmmm">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#F8FAFC" />
          <text x="160" y="20" textAnchor="middle" fill="#7C3AED" fontSize="11" fontWeight="700">
            KHÉP NHẸ MÔI · CẢM NHẬN ĐỘ RUNG Ở MÔI & SỐNG MŨI
          </text>
          {/* Face profile simplified */}
          <circle cx="110" cy="70" r="34" fill="#F3E8FF" stroke="#8B5CF6" strokeWidth="2" />
          <line x1="94" y1="80" x2="128" y2="80" stroke="#6D28D9" strokeWidth="3" strokeLinecap="round" />
          {/* Vibration rings at lips/nose */}
          <circle cx="144" cy="64" r="10" fill="none" stroke="#8B5CF6" strokeWidth="1.8" strokeDasharray="3 3" />
          <circle cx="144" cy="64" r="18" fill="none" stroke="#A78BFA" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="178" y="60" fill="#5B21B6" fontSize="11" fontWeight="700">Mmmmm...</text>
          <text x="178" y="77" fill="#475569" fontSize="10">• Hai hàm răng hơi tách</text>
          <text x="178" y="93" fill="#475569" fontSize="10">• Đặt ngón tay chạm nhẹ môi</text>
          <text x="178" y="109" fill="#475569" fontSize="10">• Cổ họng hoàn toàn thả lỏng</text>
        </svg>
      )}

      {kind === 'tongue_ln' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa vị trí đầu lưỡi L và N">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#F8FAFC" />
          {/* L */}
          <text x="80" y="20" textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="700">
            PHỤ ÂM L (Bật đầu lưỡi)
          </text>
          <path d="M35 55 Q80 34 125 55" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <path d="M45 90 Q78 88 92 52" fill="none" stroke="#0F766E" strokeWidth="6" strokeLinecap="round" />
          <circle cx="92" cy="50" r="4" fill="#10B981" />
          <text x="80" y="112" textAnchor="middle" fill="#475569" fontSize="9.5">Đầu lưỡi chạm lợi trên rồi bật ra</text>

          <line x1="160" y1="16" x2="160" y2="116" stroke="#E2E8F0" strokeDasharray="4 4" />

          {/* N */}
          <text x="240" y="20" textAnchor="middle" fill="#D97706" fontSize="11" fontWeight="700">
            PHỤ ÂM N (Hơi qua mũi)
          </text>
          <path d="M195 55 Q240 34 285 55" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <path d="M205 90 Q242 62 272 56" fill="none" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
          <path d="M240 42 L240 28 M236 32 L240 27 L244 32" stroke="#0EA5E9" strokeWidth="2" fill="none" />
          <text x="240" y="112" textAnchor="middle" fill="#475569" fontSize="9.5">Áp mặt lưỡi + đẩy hơi nhẹ lên mũi</text>
        </svg>
      )}

      {kind === 'pitch_contour' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa đường trượt cao độ trầm bổng">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#0F172A" />
          <text x="160" y="20" textAnchor="middle" fill="#E2E8F0" fontSize="10.5" fontWeight="700">
            TRƯỢT GIỌNG MỀM THEO ĐƯỜNG NÉT ĐỨT (VÙNG XANH)
          </text>
          <path
            d="M28 96 Q96 28 160 66 T292 86"
            fill="none"
            stroke="rgba(16,185,129,0.25)"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M28 96 Q96 28 160 66 T292 86"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="2.5"
            strokeDasharray="6 5"
          />
          <path
            d="M28 94 Q96 32 160 64"
            fill="none"
            stroke="#34D399"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="160" cy="64" r="6" fill="#34D399" />
          <text x="40" y="116" fill="#94A3B8" fontSize="9.5">Trầm</text>
          <text x="96" y="34" fill="#34D399" fontSize="9.5" fontWeight="700">Lên cao êm</text>
          <text x="260" y="116" fill="#94A3B8" fontSize="9.5">Hạ trầm</text>
        </svg>
      )}

      {kind === 'karaoke_pausing' && (
        <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" role="img" aria-label="Minh họa ký hiệu ngắt nghỉ và nhấn từ khóa">
          <rect x="0" y="0" width="320" height="130" rx="12" fill="#F8FAFC" />
          <text x="160" y="20" textAnchor="middle" fill="#0F766E" fontSize="11" fontWeight="700">
            CÁCH ĐỌC KÝ HIỆU NGẮT NGHỈ & NHẤN NHÁ
          </text>
          {/* 3 visual chips */}
          <rect x="16" y="36" width="88" height="74" rx="10" fill="#FFFFFF" stroke="#E2E8F0" />
          <text x="60" y="62" textAnchor="middle" fill="#64748B" fontSize="20" fontWeight="800">/</text>
          <text x="60" y="82" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="700">Ngắt ngắn</text>
          <text x="60" y="97" textAnchor="middle" fill="#64748B" fontSize="9">Dừng 0.3 giây</text>

          <rect x="116" y="36" width="88" height="74" rx="10" fill="#F0F9FF" stroke="#BAE6FD" />
          <text x="160" y="62" textAnchor="middle" fill="#0284C7" fontSize="20" fontWeight="800">//</text>
          <text x="160" y="82" textAnchor="middle" fill="#0369A1" fontSize="10" fontWeight="700">Lấy hơi nhẹ</text>
          <text x="160" y="97" textAnchor="middle" fill="#0284C7" fontSize="9">Nghỉ 0.7 giây</text>

          <rect x="216" y="36" width="88" height="74" rx="10" fill="#F0FDFA" stroke="#99F6E4" />
          <text x="260" y="62" textAnchor="middle" fill="#0F766E" fontSize="14" fontWeight="800" textDecoration="underline">
            Từ khóa
          </text>
          <text x="260" y="82" textAnchor="middle" fill="#0F766E" fontSize="10" fontWeight="700">Nhấn lực</text>
          <text x="260" y="97" textAnchor="middle" fill="#115E59" fontSize="9">Đẩy hơi bụng rõ</text>
        </svg>
      )}
    </div>
  );
};
