using System;
using System.Collections.Generic;
using CptEvaluationModule.Models;

namespace CptEvaluationModule.Engines
{
    /// <summary>
    /// 主要診斷引擎輸出結果
    /// </summary>
    public record class PrimaryDiagnosisOutput(DiagnosisResult Result, List<string> ReasoningChain);

    /// <summary>
    /// 效度與 ADHD 核心判定規則引擎
    /// </summary>
    public class PrimaryDiagnosisEngine
    {
        /// <summary>
        /// 評估主要診斷結果
        /// </summary>
        /// <param name="profile">CPT 商數檔案</param>
        /// <param name="hasAdhdHistory">是否有 ADHD 相關病史</param>
        /// <returns>主要診斷輸出結果</returns>
        public PrimaryDiagnosisOutput EvaluatePrimary(CptQuotientsProfile profile, bool hasAdhdHistory)
        {
            var reasoningChain = new List<string>();

            // ---------------------------------------------------------
            // 第一步：報告有效性判斷 (Validity)
            // ---------------------------------------------------------
            if (profile.ComprehensionVisual < 70 && profile.ComprehensionAuditory < 70)
            {
                reasoningChain.Add("Validity Check Failed: Both visual and auditory comprehension are below 70.");
                return new PrimaryDiagnosisOutput(DiagnosisResult.Invalid, reasoningChain);
            }
            reasoningChain.Add("Validity Check Passed: Comprehension scores are acceptable.");

            // ---------------------------------------------------------
            // 第二步：ADHD 判斷 (Primary Diagnosis)
            // ---------------------------------------------------------

            // 規則 1：如果綜合控制力或綜合注意力大於 85，視為正常
            if (profile.ComprehensiveControl > 85 || profile.ComprehensiveAttention > 85)
            {
                reasoningChain.Add("Rule 1 Triggered: Comprehensive Control or Attention > 85.");
                return new PrimaryDiagnosisOutput(DiagnosisResult.Normal, reasoningChain);
            }

            // 規則 2：如果綜合控制力或綜合注意力小於 80，支持 ADHD 診斷
            if (profile.ComprehensiveControl < 80 || profile.ComprehensiveAttention < 80)
            {
                reasoningChain.Add("Rule 2 Triggered: Comprehensive Control or Attention < 80.");
                return new PrimaryDiagnosisOutput(DiagnosisResult.ADHD_Supported, reasoningChain);
            }

            // 規則 3：介於 [80, 85] 之間，若多動數值或任一理解力小於 85，支持 ADHD 診斷
            if (profile.HyperactivityValue < 85 || profile.ComprehensionVisual < 85 || profile.ComprehensionAuditory < 85)
            {
                reasoningChain.Add("Rule 3 Triggered: Comprehensive score is borderline [80-85], but sub-comprehension or hyperactivity < 85.");
                return new PrimaryDiagnosisOutput(DiagnosisResult.ADHD_Supported, reasoningChain);
            }

            // 規則 4：如果執行至此，代表 Comprehension 與 HyperactivityValue 皆大於等於 85。
            // 進入下一階段子尺度判斷。

            // 規則 5 (子尺度判斷)：若 Prudence, Consistency, Stamina, Vigilance, Focus, Speed 有任何一個 < 75
            if (profile.Prudence < 75 || profile.Consistency < 75 || profile.Stamina < 75 ||
                profile.Vigilance < 75 || profile.Focus < 75 || profile.Speed < 75)
            {
                reasoningChain.Add($"Rule 5 Triggered: At least one fine-grained subscale (Prudence, Vigilance, etc.) < 75. History present: {hasAdhdHistory}.");
                if (hasAdhdHistory)
                {
                    return new PrimaryDiagnosisOutput(DiagnosisResult.ADHD_Supported, reasoningChain);
                }
                else
                {
                    return new PrimaryDiagnosisOutput(DiagnosisResult.Other_Disorder, reasoningChain);
                }
            }

            // 規則 6：若聽覺/視覺基礎控制力或注意力中有任何一個 < 75
            if (profile.AuditoryControl < 75 || profile.VisualControl < 75 ||
                profile.AuditoryAttention < 75 || profile.VisualAttention < 75)
            {
                reasoningChain.Add("Rule 6 Triggered: Basic sensory control or attention < 75.");
                return new PrimaryDiagnosisOutput(DiagnosisResult.ADHD_Supported, reasoningChain);
            }

            // 預設：若以上所有缺陷條件均未觸發，判斷為正常
            reasoningChain.Add("Default Rule: All diagnostic parameters are within acceptable thresholds.");
            return new PrimaryDiagnosisOutput(DiagnosisResult.Normal, reasoningChain);
        }
    }
}
