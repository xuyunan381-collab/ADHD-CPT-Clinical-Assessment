import { generateClinicalReport, PatientContext, SubjectiveData, ObjectiveData } from './clinicalEngine';

describe('Clinical Engine Rules', () => {

  // Edge Case 1: Age Mismatch
  test('Edge Case 1 (Age Mismatch): An 8-year-old evaluated using ASRS', () => {
    const ctx: PatientContext = { age: 8, symptomsOnsetBeforeAge12: true, multiSettingImpairment: true };
    const subj: SubjectiveData[] = [{ scaleType: 'ASRS', score: 50, isAbnormal: true }];
    const obj: ObjectiveData = { fsaqScore: 100, fsrcqScore: 100, fsaqIsAbnormal: false, fsrcqIsAbnormal: false };
    
    const report = generateClinicalReport(ctx, subj, obj);
    expect(report.warnings.some(w => w.includes('ASRS') && w.includes('adults (18+)') && w.includes('contraindicated'))).toBe(true);
  });

  // Edge Case 2: Malingering/Anxiety Pattern
  test('Edge Case 2 (Malingering/Anxiety Pattern): Adult with severe ASRS but normal CPT', () => {
    const ctx: PatientContext = { age: 25, symptomsOnsetBeforeAge12: true, multiSettingImpairment: true };
    const subj: SubjectiveData[] = [{ scaleType: 'ASRS', score: 65, isAbnormal: true }];
    const obj: ObjectiveData = { fsaqScore: 95, fsrcqScore: 98, fsaqIsAbnormal: false, fsrcqIsAbnormal: false };

    const report = generateClinicalReport(ctx, subj, obj);
    expect(report.insights.some(i => i.includes('Subjective Abnormal + Objective Normal'))).toBe(true);
    expect(report.recommendations.some(r => r.includes('GAD-7 and PHQ-9'))).toBe(true);
  });

  // Edge Case 3: Masked/Lack of Insight
  test('Edge Case 3 (Masked/Lack of Insight): Low subjective but terrible objective', () => {
    const ctx: PatientContext = { age: 20, symptomsOnsetBeforeAge12: true, multiSettingImpairment: true };
    const subj: SubjectiveData[] = [{ scaleType: 'ASRS', score: 10, isAbnormal: false }];
    const obj: ObjectiveData = { fsaqScore: 60, fsrcqScore: 65, fsaqIsAbnormal: true, fsrcqIsAbnormal: true };

    const report = generateClinicalReport(ctx, subj, obj);
    expect(report.insights.some(i => i.includes('Subjective Normal + Objective Abnormal'))).toBe(true);
    expect(report.recommendations.some(r => r.includes('collateral informant reports'))).toBe(true);
  });

  // Edge Case 4: Failed DSM-5 Prerequisites
  test('Edge Case 4 (Failed DSM-5 Prerequisites): Abnormal scores but no multi-setting impairment', () => {
    const ctx: PatientContext = { age: 22, symptomsOnsetBeforeAge12: true, multiSettingImpairment: false };
    const subj: SubjectiveData[] = [{ scaleType: 'ASRS', score: 60, isAbnormal: true }];
    const obj: ObjectiveData = { fsaqScore: 50, fsrcqScore: 50, fsaqIsAbnormal: true, fsrcqIsAbnormal: true };

    const report = generateClinicalReport(ctx, subj, obj);
    expect(report.redFlags.some(r => r.includes('does not meet DSM-5-TR hard prerequisites'))).toBe(true);
    expect(report.redFlags.some(r => r.includes('trauma, mood disorder, or environmental mismatch'))).toBe(true);
  });

});
