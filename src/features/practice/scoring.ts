import type { SelfCheckCriteria, SessionMetrics } from '../../core/types/voice';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Compute dynamic range (dB) between 95th percentile (emphasis peaks)
 * and median (average speaking volume) of active voice frames.
 */
export function computeDynamicRangeDb(activeDbSamples: number[]): number {
  if (activeDbSamples.length < 4) return 0;
  const sorted = [...activeDbSamples].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length * 0.5)];
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return Math.max(0, Number((p95 - median).toFixed(1)));
}

/**
 * Compute pitch range in semitones (10th to 90th percentile to reject outlier glitches).
 */
export function computePitchRangeSemitones(pitchHzSamples: number[]): number {
  const valid = pitchHzSamples.filter((hz) => hz >= 75 && hz <= 450);
  if (valid.length < 4) return 0;
  const sorted = [...valid].sort((a, b) => a - b);
  const p10 = sorted[Math.floor(sorted.length * 0.1)];
  const p90 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))];
  if (p10 <= 0) return 0;
  return Math.max(0, Number((12 * Math.log2(p90 / p10)).toFixed(1)));
}

/**
 * 4.1. breathing_timer scoring (0..100)
 */
export function scoreBreathingSession(params: {
  completedCycles: number;
  targetCycles: number;
  durationSec: number;
}): SessionMetrics {
  const target = Math.max(1, params.targetCycles);
  const ratio = clamp(params.completedCycles / target, 0, 1);
  const score = Math.round(ratio * 100);

  const actionableTip =
    score >= 100
      ? 'Tuyệt vời! Bạn đã khởi động cơ hoành và thả lỏng cổ họng đúng nhịp, sẵn sàng cho kỹ thuật tiếp theo.'
      : 'Lần tới hãy hoàn thành trọn vẹn số chu kỳ để cơ bụng và cổ họng được làm ấm tối ưu.';

  return {
    score,
    durationSec: Math.max(0, Number(params.durationSec.toFixed(1))),
    actionableTip,
  };
}

/**
 * 4.2. sustained_sound scoring (0..100)
 * Formula (docs/03_curriculum.md):
 * - Duration (60%): min(1, actualDurationSec / targetDurationSec) * 60
 * - Stability (40%): stabilityPct * 0.4
 */
export function scoreSustainedSound(params: {
  actualDurationSec: number;
  targetDurationSec: number;
  stabilityPct: number;
  usedFallbackTimer?: boolean;
}): SessionMetrics {
  const target = Math.max(1, params.targetDurationSec);
  const actual = Math.max(0, params.actualDurationSec);
  const stability = clamp(params.stabilityPct, 0, 100);

  if (params.usedFallbackTimer) {
    const durationScore = clamp(actual / target, 0, 1) * 100;
    const score = Math.round(clamp(durationScore, 0, 100));
    return {
      score,
      durationSec: Number(actual.toFixed(1)),
      usedFallbackTimer: true,
      actionableTip:
        actual < target * 0.7
          ? 'Hơi hơi ngắn, thử thả lỏng vai và đẩy luồng hơi mảnh hơn ở 5 giây đầu.'
          : 'Bạn đã giữ nhịp rất tốt ở chế độ hẹn giờ! Hãy thử bật Micro khi có điều kiện để đo độ ổn định dB.',
    };
  }

  const durationPoints = clamp(actual / target, 0, 1) * 60;
  const stabilityPoints = stability * 0.4;
  const score = Math.round(clamp(durationPoints + stabilityPoints, 0, 100));

  let actionableTip: string;
  if (actual < target * 0.7) {
    actionableTip =
      'Hơi hơi ngắn, thử thả lỏng vai và đẩy luồng hơi mảnh hơn ở 5 giây đầu.';
  } else if (stability < 70) {
    actionableTip =
      'Âm lượng hơi dao động, hãy giữ lực ép cơ bụng đều tay hơn.';
  } else {
    actionableTip =
      'Luồng hơi rất đều và chắc! Bạn sẵn sàng tăng thêm 5 giây ở buổi tới.';
  }

  return {
    score,
    durationSec: Number(actual.toFixed(1)),
    stabilityPct: Math.round(stability),
    actionableTip,
  };
}

/**
 * 4.3. pitch_glide scoring (0..100)
 * Score = % of voiced frames within +-2.5 semitones of target curve.
 */
export function scorePitchGlide(params: {
  matchedFrames: number;
  totalVoicedFrames: number;
  pitchRangeSemitones: number;
  durationSec: number;
  avgPitchHz?: number;
  usedFallbackTimer?: boolean;
}): SessionMetrics {
  const durationSec = Math.max(0, Number(params.durationSec.toFixed(1)));

  if (params.usedFallbackTimer) {
    const score = durationSec >= 6 ? 80 : Math.round(clamp((durationSec / 6) * 80, 0, 80));
    return {
      score,
      durationSec,
      usedFallbackTimer: true,
      actionableTip:
        'Bạn đã luyện trượt giọng theo đường mẫu! Bật Micro ở lần sau để đo độ bám cao độ theo thời gian thực.',
    };
  }

  const total = Math.max(0, params.totalVoicedFrames);
  const matched = clamp(params.matchedFrames, 0, total);
  const matchPct = total > 0 ? Math.round((matched / total) * 100) : 0;
  const score = clamp(matchPct, 0, 100);

  let actionableTip: string;
  if (total === 0) {
    actionableTip =
      'Micro chưa bắt được giọng rõ ràng. Hãy đưa micro gần hơn và ngân âm "Ô" đều hơn.';
  } else if (params.pitchRangeSemitones < 3) {
    actionableTip =
      'Đường giọng còn hơi phẳng (monotone). Hãy thả lỏng cổ và trượt biên độ lên – xuống rộng hơn nữa.';
  } else if (score < 65) {
    actionableTip =
      'Bạn đã có độ trầm bổng nhưng trượt hơi lệch nhịp. Thử giữ hơi bụng đều và bám chậm theo đường nét đứt.';
  } else {
    actionableTip =
      'Kiểm soát trầm bổng rất mượt mà! Giọng nói đã có nhạc tính và độ linh hoạt tự nhiên.';
  }

  return {
    score,
    durationSec,
    pitchMatchPct: matchPct,
    pitchRangeSemitones: Number(Math.max(0, params.pitchRangeSemitones).toFixed(1)),
    avgPitchHz: params.avgPitchHz ? Math.round(params.avgPitchHz) : undefined,
    actionableTip,
  };
}

/**
 * 4.4. reading_karaoke scoring (0..100)
 * Formula (docs/03_curriculum.md):
 * - WPM in [125, 165]: +40 pts (penalized linearly outside range)
 * - Pause ratio in [10%, 25%]: +30 pts (penalized linearly outside range)
 * - Dynamic range >= 8 dB: +30 pts (proportional below 8 dB)
 */
export function scoreReadingKaraoke(params: {
  totalWords: number;
  durationSec: number;
  pauseRatioPct: number;
  dynamicRangeDb: number;
  avgPitchHz?: number;
  pitchRangeSemitones?: number;
  fillerCount?: number;
  selfCheck?: SelfCheckCriteria;
  isImpromptu?: boolean;
  usedFallbackTimer?: boolean;
}): SessionMetrics {
  const durationSec = Math.max(1, params.durationSec);
  const estimatedWpm = params.isImpromptu
    ? undefined
    : Math.round((Math.max(0, params.totalWords) / durationSec) * 60);

  if (params.usedFallbackTimer) {
    const checkCount = params.selfCheck
      ? Number(params.selfCheck.clearArticulation) +
        Number(params.selfCheck.goodPausing) +
        Number(params.selfCheck.expressiveTone)
      : 2;
    const score = clamp(55 + checkCount * 15, 0, 100);
    return {
      score,
      durationSec: Number(durationSec.toFixed(1)),
      estimatedWpm,
      selfCheck: params.selfCheck,
      usedFallbackTimer: true,
      actionableTip:
        'Hoàn thành luyện đọc theo nhịp! Hãy bật Micro khi có thể để thu âm và nghe lại theo vòng lặp Thu – Nghe – Sửa.',
    };
  }

  // 1. Speech rate score (0..40)
  let wpmScore = 40;
  if (!params.isImpromptu && estimatedWpm !== undefined) {
    if (estimatedWpm < 125) {
      wpmScore = clamp(40 - (125 - estimatedWpm) * 0.6, 0, 40);
    } else if (estimatedWpm > 165) {
      wpmScore = clamp(40 - (estimatedWpm - 165) * 0.6, 0, 40);
    }
  } else if (params.isImpromptu) {
    // For impromptu 60s, reward sustaining >= 45s and avoiding fillers
    const sustainPts = clamp(durationSec / 45, 0, 1) * 40;
    const fillerPenalty = (params.fillerCount ?? 0) * 5;
    wpmScore = clamp(sustainPts - fillerPenalty, 0, 40);
  }

  // 2. Pause ratio score (0..30) — ideal 10%..25%
  const pause = clamp(params.pauseRatioPct, 0, 100);
  let pauseScore = 30;
  if (pause < 10) {
    pauseScore = clamp((pause / 10) * 30, 0, 30);
  } else if (pause > 25) {
    pauseScore = clamp(30 - (pause - 25) * 0.8, 0, 30);
  }

  // 3. Dynamic range / emphasis score (0..30) — ideal >= 8 dB
  const dyn = Math.max(0, params.dynamicRangeDb);
  const dynamicScore = clamp((dyn / 8) * 30, 0, 30);

  const score = Math.round(clamp(wpmScore + pauseScore + dynamicScore, 0, 100));

  // Choose single highest-impact actionable tip
  let actionableTip: string;
  if (params.isImpromptu && (params.fillerCount ?? 0) > 2) {
    actionableTip =
      'Còn một vài từ đệm "à, ờ". Khi bí ý, hãy tự tin im lặng 1 giây và lấy hơi bụng thay vì kéo dài tiếng đệm.';
  } else if (!params.isImpromptu && estimatedWpm !== undefined && estimatedWpm > 165) {
    actionableTip = `Tốc độ đọc hơi nhanh (${estimatedWpm} từ/phút). Hãy chậm lại một nhịp ở các dấu "/" để chữ tròn và dễ thấm hơn.`;
  } else if (!params.isImpromptu && estimatedWpm !== undefined && estimatedWpm < 115) {
    actionableTip = `Nhịp đọc còn hơi chậm (${estimatedWpm} từ/phút). Hãy nối các cụm từ mượt hơn và giữ luồng hơi bụng liên tục.`;
  } else if (pause < 10) {
    actionableTip =
      'Bạn đang đọc hơi liền mạch. Hãy dừng rõ 0.3s ở dấu "/" và 0.7s ở dấu "//" để người nghe kịp nắm bắt ý.';
  } else if (dyn < 8) {
    actionableTip =
      'Độ nhấn nhá còn đều đều. Thử đẩy lực hơi bụng mạnh hơn vào các từ khóa in đậm để câu nói có điểm nhấn rõ ràng.';
  } else {
    actionableTip =
      'Nhịp đọc, khoảng nghỉ và độ nhấn nhá rất cân bằng! Hãy nghe lại bản thu để ghi nhớ cảm giác giọng nói tự tin này.';
  }

  return {
    score,
    durationSec: Number(durationSec.toFixed(1)),
    estimatedWpm,
    pauseRatioPct: Math.round(pause),
    dynamicRangeDb: Number(dyn.toFixed(1)),
    avgPitchHz: params.avgPitchHz ? Math.round(params.avgPitchHz) : undefined,
    pitchRangeSemitones: params.pitchRangeSemitones
      ? Number(params.pitchRangeSemitones.toFixed(1))
      : undefined,
    fillerCount: params.fillerCount,
    selfCheck: params.selfCheck,
    actionableTip,
  };
}
