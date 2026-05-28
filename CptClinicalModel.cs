using System;

namespace CptEvaluationModule.Models
{
    /// <summary>
    /// 診斷結果列舉
    /// </summary>
    public enum DiagnosisResult
    {
        /// <summary>
        /// 無效
        /// </summary>
        Invalid,

        /// <summary>
        /// 正常兒童
        /// </summary>
        Normal,

        /// <summary>
        /// 支持ADHD診斷
        /// </summary>
        ADHD_Supported,

        /// <summary>
        /// 考慮其他精神疾病
        /// </summary>
        Other_Disorder
    }

    /// <summary>
    /// ADHD 亞型列舉
    /// </summary>
    public enum ADHDSubType
    {
        /// <summary>
        /// 無
        /// </summary>
        None,

        /// <summary>
        /// 衝動/多動為主
        /// </summary>
        Impulsive_Hyperactive,

        /// <summary>
        /// 注意力缺陷為主
        /// </summary>
        Inattentive,

        /// <summary>
        /// 混合型
        /// </summary>
        Combined
    }

    /// <summary>
    /// CPT 商數檔案 (標準均值為100，標準差為15)
    /// </summary>
    public record class CptQuotientsProfile
    {
        // 效力與屬性

        /// <summary>
        /// 視覺理解力 (Comprehension Visual)
        /// </summary>
        public int ComprehensionVisual { get; init; }

        /// <summary>
        /// 聽覺理解力 (Comprehension Auditory)
        /// </summary>
        public int ComprehensionAuditory { get; init; }

        /// <summary>
        /// 多動數值 (Hyperactivity Value)
        /// </summary>
        public int HyperactivityValue { get; init; }

        /// <summary>
        /// 平衡能力商數 (Balance Score)
        /// </summary>
        public int BalanceScore { get; init; }


        // 綜合商數

        /// <summary>
        /// 綜合控制力 (Comprehensive Control)
        /// </summary>
        public int ComprehensiveControl { get; init; }

        /// <summary>
        /// 綜合注意力 (Comprehensive Attention)
        /// </summary>
        public int ComprehensiveAttention { get; init; }


        // 聽覺/視覺基礎

        /// <summary>
        /// 聽覺控制力 (Auditory Control)
        /// </summary>
        public int AuditoryControl { get; init; }

        /// <summary>
        /// 視覺控制力 (Visual Control)
        /// </summary>
        public int VisualControl { get; init; }

        /// <summary>
        /// 聽覺注意力 (Auditory Attention)
        /// </summary>
        public int AuditoryAttention { get; init; }

        /// <summary>
        /// 視覺注意力 (Visual Attention)
        /// </summary>
        public int VisualAttention { get; init; }


        // 分類尺度 (六大子商數)

        /// <summary>
        /// 謹慎 (Prudence)
        /// </summary>
        public int Prudence { get; init; }

        /// <summary>
        /// 一致性 (Consistency)
        /// </summary>
        public int Consistency { get; init; }

        /// <summary>
        /// 毅力 (Stamina)
        /// </summary>
        public int Stamina { get; init; }

        /// <summary>
        /// 警醒 (Vigilance)
        /// </summary>
        public int Vigilance { get; init; }

        /// <summary>
        /// 注意力集中 (Focus)
        /// </summary>
        public int Focus { get; init; }

        /// <summary>
        /// 速度 (Speed)
        /// </summary>
        public int Speed { get; init; }
    }
}
