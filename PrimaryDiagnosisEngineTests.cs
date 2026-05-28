using System;
using Xunit;
using CptEvaluationModule.Models;
using CptEvaluationModule.Engines;

namespace CptEvaluationModule.Tests
{
    public class PrimaryDiagnosisEngineTests
    {
        private readonly PrimaryDiagnosisEngine _engine;

        public PrimaryDiagnosisEngineTests()
        {
            _engine = new PrimaryDiagnosisEngine();
        }

        /// <summary>
        /// 建立基準商數檔案，此檔案會通過所有規則的檢查並最終觸發 Default(Normal) 分支
        /// 此基準將 ComprehensiveControl 和 ComprehensiveAttention 設為介於 [80, 85] 之間，以避免觸發第一與第二條規則
        /// </summary>
        private CptQuotientsProfile GetBaseProfile()
        {
            return new CptQuotientsProfile
            {
                // 通過有效性檢查 (必須 >= 70)
                ComprehensionVisual = 100,
                ComprehensionAuditory = 100,

                // 綜合商數介於 [80, 85] (避開 Rule 1: > 85, 以及 Rule 2: < 80)
                ComprehensiveControl = 83,
                ComprehensiveAttention = 83,

                // 避開 Rule 3: < 85 
                HyperactivityValue = 100,

                // 六大子商數 避開 Rule 5: < 75
                Prudence = 100,
                Consistency = 100,
                Stamina = 100,
                Vigilance = 100,
                Focus = 100,
                Speed = 100,

                // 感覺器官注意力與控制力 避開 Rule 6: < 75
                AuditoryControl = 100,
                VisualControl = 100,
                AuditoryAttention = 100,
                VisualAttention = 100,

                // 未被診斷引用的其他欄位
                BalanceScore = 100
            };
        }

        [Fact]
        public void EvaluatePrimary_Step1_Validity_ShouldReturnInvalid_WhenBothComprehensionsUnder70()
        {
            // Arrange
            var profile = GetBaseProfile() with
            {
                ComprehensionVisual = 69,
                ComprehensionAuditory = 69
            };

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: false);

            // Assert
            Assert.Equal(DiagnosisResult.Invalid, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Validity Check Failed")));
        }

        [Fact]
        public void EvaluatePrimary_Step2_Rule1_ShouldReturnNormal_WhenControlGreaterThan85()
        {
            // Arrange
            var profile = GetBaseProfile() with
            {
                ComprehensiveControl = 86 // > 85 觸發 Rule 1
            };

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: false);

            // Assert
            Assert.Equal(DiagnosisResult.Normal, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Rule 1 Triggered")));
        }

        [Fact]
        public void EvaluatePrimary_Step2_Rule2_ShouldReturnADHD_WhenAttentionLessThan80()
        {
            // Arrange
            var profile = GetBaseProfile() with
            {
                ComprehensiveAttention = 79 // < 80 觸發 Rule 2
            };

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: false);

            // Assert
            Assert.Equal(DiagnosisResult.ADHD_Supported, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Rule 2 Triggered")));
        }

        [Fact]
        public void EvaluatePrimary_Step2_Rule3_ShouldReturnADHD_WhenHyperactivityLessThan85() // 區間內
        {
            // Arrange
            var profile = GetBaseProfile() with
            {
                HyperactivityValue = 84 // < 85 觸發 Rule 3
            };

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: false);

            // Assert
            Assert.Equal(DiagnosisResult.ADHD_Supported, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Rule 3 Triggered")));
        }

        [Fact]
        public void EvaluatePrimary_Step2_Rule5_ShouldReturnADHD_WhenAnySubScaleLow_AndHasHistory()
        {
            // Arrange: 測試其中一個子商數 < 75 且有病史
            var profile = GetBaseProfile() with
            {
                Prudence = 74 
            };

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: true);

            // Assert
            Assert.Equal(DiagnosisResult.ADHD_Supported, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Rule 5 Triggered")));
        }

        [Fact]
        public void EvaluatePrimary_Step2_Rule5_ShouldReturnOtherDisorder_WhenAnySubScaleLow_AndNoHistory()
        {
            // Arrange: 測試其中一個子商數 < 75 且無病史
            var profile = GetBaseProfile() with
            {
                Stamina = 74 
            };

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: false);

            // Assert
            Assert.Equal(DiagnosisResult.Other_Disorder, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Rule 5 Triggered")));
        }

        [Fact]
        public void EvaluatePrimary_Step2_Rule6_ShouldReturnADHD_WhenSensoryBaseLow()
        {
            // Arrange: 測試基礎注意力 < 75 
            var profile = GetBaseProfile() with
            {
                VisualAttention = 74 
            };

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: false);

            // Assert
            Assert.Equal(DiagnosisResult.ADHD_Supported, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Rule 6 Triggered")));
        }

        [Fact]
        public void EvaluatePrimary_Default_ShouldReturnNormal_WhenNoDeficitsDetected()
        {
            // Arrange
            var profile = GetBaseProfile();

            // Act
            var result = _engine.EvaluatePrimary(profile, hasAdhdHistory: false);

            // Assert
            Assert.Equal(DiagnosisResult.Normal, result.Result);
            Assert.True(result.ReasoningChain.Exists(s => s.Contains("Default Rule")));
        }
    }
}
