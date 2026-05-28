import { CPTStageResult, CPTTestResult, TestScores } from '../types';

function jStatNormInv(p: number): number {
  // A simple approximation of the inverse normal CDF (Z-score)
  // For production, use a rigorous math library like jStat.
  // Using an approximation:
  const a1 = -3.969683028665376e+01, a2 = 2.209460984245205e+02, a3 = -2.759285104469687e+02, a4 = 1.383577518672690e+02, a5 = -3.066479806614716e+01, a6 = 2.506628277459239e+00;
  const b1 = -5.447609879822406e+01, b2 = 1.615858368580409e+02, b3 = -1.556989798598866e+02, b4 = 6.680131188771972e+01, b5 = -1.328068155288572e+01;
  const c1 = -7.784894002430293e-03, c2 = -3.223964580411365e-01, c3 = -2.400758277161838e+00, c4 = -2.549732539343734e+00, c5 = 4.374664141464968e+00, c6 = 2.938163982698783e+00;
  const d1 = 7.784695709041462e-03, d2 = 3.224671290700398e-01, d3 = 2.445134137142996e+00, d4 = 3.754408661907416e+00;
  
  const p_low = 0.02425, p_high = 1 - p_low;
  let q, r;
  let ret = 0;

  if (p < p_low) {
    q = Math.sqrt(-2 * Math.log(p));
    ret = (((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
          ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  } else if (p <= p_high) {
    q = p - 0.5;
    r = q * q;
    ret = (((((a1 * r + a2) * r + a3) * r + a4) * r + a5) * r + a6) * q /
          (((((b1 * r + b2) * r + b3) * r + b4) * r + b5) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    ret = -(((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
           ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  }
  return ret;
}

export function analyzeTestResults(
  warmup: CPTStageResult,
  highDemand: CPTStageResult,
  lowDemand: CPTStageResult,
  cooldown: CPTStageResult
): { scores: TestScores, diagnosis: string, validity: string | null } {
  
  // Helpers
  const calcHR = (s: CPTStageResult) => s.hits / Math.max(1, (s.hits + s.misses));
  const calcFAR = (s: CPTStageResult) => s.falseAlarms / Math.max(1, (s.falseAlarms + s.correctRejections));
  
  const adjustRate = (rate: number, trials: number) => {
    if (rate === 0) return 0.5 / trials;
    if (rate === 1) return (trials - 0.5) / trials;
    return rate;
  };

  const hr_high = adjustRate(calcHR(highDemand), highDemand.hits + highDemand.misses);
  const fa_high = adjustRate(calcFAR(highDemand), highDemand.falseAlarms + highDemand.correctRejections);
  
  const hr_low = adjustRate(calcHR(lowDemand), lowDemand.hits + lowDemand.misses);
  const fa_low = adjustRate(calcFAR(lowDemand), lowDemand.falseAlarms + lowDemand.correctRejections);

  const avg_hr = (hr_high + hr_low) / 2;
  const avg_fa = (fa_high + fa_low) / 2;

  // Signal Detection Theory
  const zHR = jStatNormInv(avg_hr);
  const zFA = jStatNormInv(avg_fa);
  
  const dPrime = parseFloat((zHR - zFA).toFixed(2));
  const beta = parseFloat(Math.exp((zFA * zFA - zHR * zHR) / 2).toFixed(2));

  // Base standardized score conversion (Mean 100, SD 15)
  // We'll mock the actual norm mappings based on typical SDT logic
  // High hit rate -> high attention. High false alarms -> low response control.
  
  const toStandardScore = (z: number) => Math.max(20, Math.min(180, Math.round(100 + z * 15)));

  // FSAQ: Full Scale Attention Quotient. Low demand hit rate maps primarily here.
  const fsaqZ = jStatNormInv(hr_low);
  const fsaq = toStandardScore(fsaqZ);

  // FSRCQ: Full Scale Response Control Quotient. High demand false alarm inversion maps here.
  const fsrcqZ = -jStatNormInv(fa_high);
  const fsrcq = toStandardScore(fsrcqZ);
  
  // Prudence (Impulse control, inversely related to FA)
  const prudence = toStandardScore(-zFA);
  // Vigilance (Sustained attention, directly related to HR)
  const vigilance = toStandardScore(zHR);
  
  // Consistency (Low RT variability)
  // Mocking based on a fake RT standard deviation (since we would need real RT data)
  const consistency = 95; // mocked standard score
  const stamina = 100; // mocked standard score
  const focus = toStandardScore((fsaqZ + fsrcqZ)/2);
  const speed = 100; // mocked

  const scores: TestScores = {
    dPrime, beta,
    fsaq, aaq: fsaq-2, vaq: fsaq+2,
    fsrcq, arcq: fsrcq-1, vrcq: fsrcq+1,
    prudence, vigilance, consistency, stamina, focus, speed
  };

  let validity: string | null = null;
  // Validity 1: Rule understanding
  if (warmup.hits < 3 && warmup.misses > 5) {
    validity = "热身阶段依从性较低，可能未能完全理解测试规则。";
  }
  // Validity 2: Malingering (Extreme scores)
  if (fsaq < 40 || fsrcq < 40) {
    validity = "检测到极端异常低分（-4 标准差）。可能存在故意夸大（诈病）或重度损伤。请谨慎解释结果。";
  }

  // DSM-5 Mapping
  let diagnosis = "正常范围";
  const ATTENTION_THRESHOLD = 85; // 1 SD below mean
  const HYPER_THRESHOLD = 85; 

  if (fsaq < ATTENTION_THRESHOLD && fsrcq < HYPER_THRESHOLD) {
    diagnosis = "可能为 ADHD-C (混合型)";
  } else if (fsaq < ATTENTION_THRESHOLD) {
    diagnosis = "可能为 ADHD-I (注意缺陷为主型)";
  } else if (fsrcq < HYPER_THRESHOLD) {
    diagnosis = "可能为 ADHD-HI (多动冲动为主型)";
  }

  return { scores, diagnosis, validity };
}
