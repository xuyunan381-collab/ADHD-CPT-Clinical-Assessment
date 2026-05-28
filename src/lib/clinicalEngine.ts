export type ScaleType = 'ASRS' | 'Vanderbilt' | 'SNAP-IV' | 'CAARS' | 'WURS' | 'BRIEF' | 'OTHER';

export interface PatientContext {
  age: number;
  symptomsOnsetBeforeAge12: boolean;
  multiSettingImpairment: boolean;
}

export interface SubjectiveData {
  scaleType: ScaleType;
  score: number;
  isAbnormal: boolean;
}

export interface ObjectiveData {
  fsaqScore: number;
  fsrcqScore: number;
  fsaqIsAbnormal: boolean;
  fsrcqIsAbnormal: boolean;
}

export interface ClinicalReport {
  warnings: string[];
  redFlags: string[];
  insights: string[];
  subtype: string | null;
  recommendations: string[];
  reportText: string;
}

// Helper to translate scores to clinical severity
function getSeverityLevel(score: number): string {
  if (score > 85) return "在正常范围内 (WNL)";
  if (score >= 80) return "轻度损伤 / 边界状态";
  if (score >= 70) return "中度损伤";
  return "重度损伤";
}

export function generateClinicalReport(
  context: PatientContext,
  subjectiveList: SubjectiveData[],
  objective: ObjectiveData | null
): ClinicalReport {
  const report: ClinicalReport = {
    warnings: [],
    redFlags: [],
    insights: [],
    subtype: null,
    recommendations: [],
    reportText: ""
  };

  // Rule A: Age Validation
  for (const sub of subjectiveList) {
    if (sub.scaleType === 'Vanderbilt' && (context.age < 6 || context.age > 12)) {
      report.warnings.push(`范德堡评估量表适用于 6-12 岁群体（患者年龄：${context.age}）。请谨慎解读结果。`);
    }
    if (sub.scaleType === 'SNAP-IV' && (context.age < 6 || context.age > 18)) {
      report.warnings.push(`SNAP-IV 量表适用于 6-18 岁群体（患者年龄：${context.age}）。`);
    }
    if (sub.scaleType === 'ASRS' && context.age < 18) {
      report.warnings.push(`违反 AAP 指南：ASRS v1.1 量表适用于成人（18岁及以上）。患者年龄为 ${context.age} 岁，建议改用儿童评估量表。`);
    }
  }

  // Rule B: DSM-5-TR Hard Prerequisites
  const meetsDSM5 = context.symptomsOnsetBeforeAge12 && context.multiSettingImpairment;
  if (!meetsDSM5) {
    report.redFlags.push(`患者未能满足 DSM-5-TR 的 Criteria A 硬性前置条件（12岁前起病以及在多场景下的功能受损）。无法明确确立原发性 ADHD 病因学诊断。`);
  }

  // Rule C: Subjective vs. Objective 2x2 Matrix
  const isSubjectiveAbnormal = subjectiveList.length > 0 ? subjectiveList.some(s => s.isAbnormal) : false;
  let crossValidationText = "数据不足，无法进行完整的交叉验证。";
  
  if (objective && subjectiveList.length > 0) {
    const isObjectiveAbnormal = objective.fsaqIsAbnormal || objective.fsrcqIsAbnormal;
    
    if (isSubjectiveAbnormal && !isObjectiveAbnormal) {
      crossValidationText = "注意到显著分歧：患者自评存在严重的症状学表现，然而客观 CPT 指标显示其执行功能完好。这种表型高度提示认知疲劳、高智商补偿、隐匿性焦虑（如广泛性焦虑障碍 GAD）或继发性诈病/夸大，而非原发性神经发育类 ADHD。";
      report.recommendations.push("建议进行 GAD-7（广泛焦虑量表）、PHQ-9（抑郁症筛查量表）评估或开展全面的心境障碍评估。");
    } else if (!isSubjectiveAbnormal && isObjectiveAbnormal) {
      crossValidationText = "注意到显著分歧：客观 CPT 指标显示存在显著的神经认知损伤，然而患者自我报告否认存在主观困扰。这提示患者可能临床洞察力较差、处于高度受支持保护的环境中，或存在自我和谐的症状适应。";
      report.recommendations.push("强制要求获取旁系知情者（如教师/家长/伴侣）的报告，以确立现实生活中的生态环境功能受损情况。");
    } else if (isSubjectiveAbnormal && isObjectiveAbnormal) {
      crossValidationText = "强一致性：主观评定量表的升高与 CPT 的客观神经心理学缺陷高度吻合，呈现出典型且明确的 ADHD 临床表型。";
      report.recommendations.push("启动心理健康教育并讨论多模态治疗干预措施。");
    } else {
      crossValidationText = "强一致性：主观报告和客观指标均在正常范围内，提示不存在原发性执行功能障碍。";
      report.recommendations.push("暂缓 ADHD 诊断。重新评估睡眠卫生、甲状腺功能以及环境压力源。若症状持续，6个月后随访。");
    }
  }

  // Rule D: Subtype Classification
  if (objective) {
    const { fsaqIsAbnormal, fsrcqIsAbnormal } = objective;
    if (fsaqIsAbnormal && !fsrcqIsAbnormal) {
      report.subtype = "F90.0 注意缺陷多动障碍，注意缺陷为主型";
      report.recommendations.push("考虑优先改善持续注意网络的兴奋剂类药物（如哌甲酯制剂）。");
    } else if (!fsaqIsAbnormal && fsrcqIsAbnormal) {
      report.subtype = "F90.1 注意缺陷多动障碍，多动冲动为主型";
      report.recommendations.push("考虑针对运动性冲动的干预措施（如安非他命制剂、盐酸胍法辛）。");
    } else if (fsaqIsAbnormal && fsrcqIsAbnormal) {
      report.subtype = "F90.2 注意缺陷多动障碍，混合型";
      report.recommendations.push("考虑广谱兴奋剂药物治疗以及针对执行功能的密集认知行为治疗 (CBT)。");
    }
  }

  // Constructing the Medical SOAP Report
  const dateStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
  
  let text = `# 精神科综合评估报告\n`;
  text += `**评估日期**: ${dateStr}  \n`;
  text += `**评估方式**: IVA-2 连续操作测试 (CPT) 与临床评估量表联合诊断  \n\n`;
  text += `---\n\n`;
  
  text += `## 1. 主观资料 (临床背景)\n`;
  text += `- **评估时年龄**: ${context.age} 岁\n`;
  text += `- **DSM-5-TR 前置条件 - 早期起病**: ${context.symptomsOnsetBeforeAge12 ? '符合 (< 12 岁)' : '不符合 (可能为成年期起病或归因错误)'}\n`;
  text += `- **DSM-5-TR 前置条件 - 多场景受损**: ${context.multiSettingImpairment ? '符合 (广泛性功能受损)' : '不符合 (仅在特定情境下受损)'}\n`;
  
  if (subjectiveList.length > 0) {
    text += `- **已评估的临床评定量表**:\n`;
    subjectiveList.forEach(s => {
      text += `  - *${s.scaleType}*: 得分 ${s.score} (${s.isAbnormal ? '临床上存在显著升高' : '在正常范围内'})\n`;
    });
  } else {
    text += `- *注：本次评估未提供主观评定量表数据。*\n`;
  }
  text += `\n`;

  text += `## 2. 客观资料 (神经心理学测试)\n`;
  if (objective) {
    const fsaqSeverity = getSeverityLevel(objective.fsaqScore);
    const fsrcqSeverity = getSeverityLevel(objective.fsrcqScore);
    text += `对患者进行了 IVA-2 连续操作测试 (CPT)，以客观测量其核心执行功能、持续注意力和反应抑制能力。\n\n`;
    text += `- **全量表注意力商数 (FSAQ)**: **${objective.fsaqScore}** — *${fsaqSeverity}*\n`;
    text += `- **全量表反应控制商数 (FSRCQ)**: **${objective.fsrcqScore}** — *${fsrcqSeverity}*\n`;
  } else {
    text += `*注：本次评估未提供客观 CPT 数据。*\n`;
  }
  text += `\n`;

  text += `## 3. 临床评估 (综合诊断与交叉验证)\n`;
  if (report.warnings.length > 0) {
    text += `> [!WARNING]\n> **方法学限制**\n`;
    report.warnings.forEach(w => { text += `> - ${w}\n`; });
    text += `\n`;
  }
  if (report.redFlags.length > 0) {
    text += `> [!CAUTION]\n> **诊断禁忌症**\n`;
    report.redFlags.forEach(w => { text += `> - ${w}\n`; });
    text += `\n`;
  }
  
  text += `**神经认知特征综合分析**:\n${crossValidationText}\n\n`;
  
  if (!meetsDSM5) {
    text += `**诊断印象**: 暂缓诊断。未能满足原发性神经发育型 ADHD 的 DSM-5-TR 严格标准。必须排除其他潜在病因。\n\n`;
  } else if (report.subtype) {
    text += `**诊断印象**: 评估结果与 **${report.subtype}** 高度吻合。\n\n`;
  } else {
    text += `**诊断印象**: 阈下临床表现。未能完全满足 ADHD 任何亚型的诊断标准。\n\n`;
  }

  text += `## 4. 干预计划 (诊疗建议与干预措施)\n`;
  if (report.recommendations.length > 0) {
    report.recommendations.forEach(r => { text += `- ${r}\n`; });
  } else {
    text += `- 3-6 个月后重新评估患者。追踪症状和日常功能。\n`;
  }
  text += `- 针对本次测评发现提供临床心理健康教育。\n`;

  text += `\n---\n*免责声明：本报告由临床决策支持系统生成，其诊断印象必须由持有执业许可的医疗专业人员结合临床判断进行关联。*`;

  report.reportText = text;
  return report;
}
