using System;
using CptEvaluationModule.Models;

namespace CptEvaluationModule.Engines
{
    /// <summary>
    /// ADHD 亞型判定引擎
    /// </summary>
    public class ADHDSubTypeEngine
    {
        /// <summary>
        /// 評估 ADHD 亞型
        /// </summary>
        /// <param name="profile">CPT 商數檔案</param>
        /// <returns>ADHD 亞型</returns>
        public ADHDSubType EvaluateSubType(CptQuotientsProfile profile)
        {
            // FSAQ (Full Scale Attention Quotient) 對應 ComprehensiveAttention (綜合注意力)
            // FSRCQ (Full Scale Response Control Quotient) 對應 ComprehensiveControl (綜合控制力)
            
            // 臨床上通常以標準分數小於 85 (低於平均一個標準差) 作為受損指標
            bool inattentiveDeficit = profile.ComprehensiveAttention < 85;
            bool hyperactiveDeficit = profile.ComprehensiveControl < 85;

            // 兩者皆受損 -> 混合型
            if (inattentiveDeficit && hyperactiveDeficit)
            {
                return ADHDSubType.Combined;
            }
            // 僅注意力受損 -> 注意力缺陷為主
            else if (inattentiveDeficit)
            {
                return ADHDSubType.Inattentive;
            }
            // 僅控制力受損 -> 衝動/多動為主
            else if (hyperactiveDeficit)
            {
                return ADHDSubType.Impulsive_Hyperactive;
            }

            // 皆未達顯著受損標準 (可能在此分析未觸發閾值)
            return ADHDSubType.None;
        }
    }
}
