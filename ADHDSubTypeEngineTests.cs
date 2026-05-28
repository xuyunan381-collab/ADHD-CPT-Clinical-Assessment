using System;
using Xunit;
using CptEvaluationModule.Models;
using CptEvaluationModule.Engines;

namespace CptEvaluationModule.Tests
{
    public class ADHDSubTypeEngineTests
    {
        private readonly ADHDSubTypeEngine _engine;

        public ADHDSubTypeEngineTests()
        {
            _engine = new ADHDSubTypeEngine();
        }

        [Fact]
        public void EvaluateSubType_ShouldReturnCombined_WhenBothScoresAreBelowThreshold()
        {
            // Arrange
            var profile = new CptQuotientsProfile
            {
                ComprehensiveAttention = 84,
                ComprehensiveControl = 84
            };

            // Act
            var result = _engine.EvaluateSubType(profile);

            // Assert
            Assert.Equal(ADHDSubType.Combined, result);
        }

        [Fact]
        public void EvaluateSubType_ShouldReturnInattentive_WhenOnlyAttentionIsBelowThreshold()
        {
            // Arrange
            var profile = new CptQuotientsProfile
            {
                ComprehensiveAttention = 84,
                ComprehensiveControl = 85
            };

            // Act
            var result = _engine.EvaluateSubType(profile);

            // Assert
            Assert.Equal(ADHDSubType.Inattentive, result);
        }

        [Fact]
        public void EvaluateSubType_ShouldReturnImpulsiveHyperactive_WhenOnlyControlIsBelowThreshold()
        {
            // Arrange
            var profile = new CptQuotientsProfile
            {
                ComprehensiveAttention = 85,
                ComprehensiveControl = 84
            };

            // Act
            var result = _engine.EvaluateSubType(profile);

            // Assert
            Assert.Equal(ADHDSubType.Impulsive_Hyperactive, result);
        }

        [Fact]
        public void EvaluateSubType_ShouldReturnNone_WhenBothScoresAreAtOrAboveThreshold()
        {
            // Arrange
            var profile = new CptQuotientsProfile
            {
                ComprehensiveAttention = 85,
                ComprehensiveControl = 85
            };

            // Act
            var result = _engine.EvaluateSubType(profile);

            // Assert
            Assert.Equal(ADHDSubType.None, result);
        }
    }
}
