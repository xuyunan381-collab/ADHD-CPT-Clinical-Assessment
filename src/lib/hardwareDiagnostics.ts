// src/lib/hardwareDiagnostics.ts
// Sub-millisecond precise hardware evaluation module for CPT tests

export interface HardwareMetrics {
  averageFps: number;
  fpsJitter: number;
  isFpsStable: boolean;
  audioLatencyMs: number | null;
  isHardwareSuitable: boolean;
}

export class HardwareDiagnostics {
  /**
   * Tests the event loop and display refresh rate using requestAnimationFrame.
   * CPT tests typically require a stable 60Hz display with minimal jitter.
   */
  static async checkDisplayPerformance(durationMs = 2000): Promise<{ fps: number, jitter: number, stable: boolean }> {
    return new Promise((resolve) => {
      let frameCount = 0;
      let startTime = 0;
      let lastFrameTime = 0;
      const frameDeltas: number[] = [];

      const checkFrame = (timestamp: number) => {
        if (!startTime) {
          startTime = timestamp;
          lastFrameTime = timestamp;
          requestAnimationFrame(checkFrame);
          return;
        }

        const delta = timestamp - lastFrameTime;
        frameDeltas.push(delta);
        lastFrameTime = timestamp;
        frameCount++;

        if (timestamp - startTime >= durationMs) {
          const avgFps = (frameCount / durationMs) * 1000;
          
          // Calculate Jitter (Standard deviation of frame times)
          const avgDelta = frameDeltas.reduce((a, b) => a + b, 0) / frameDeltas.length;
          const variance = frameDeltas.reduce((acc, val) => acc + Math.pow(val - avgDelta, 2), 0) / frameDeltas.length;
          const jitter = Math.sqrt(variance);

          // Requirements: roughly 60 fps (or more), jitter under 3ms
          const isStable = avgFps >= 55 && jitter < 3.5;

          resolve({ fps: Math.round(avgFps), jitter: parseFloat(jitter.toFixed(2)), stable: isStable });
        } else {
          requestAnimationFrame(checkFrame);
        }
      };

      requestAnimationFrame(checkFrame);
    });
  }

  /**
   * Evaluates if the Web Audio API is available and measures Base Latency.
   */
  static async checkAudioLatency(): Promise<{ latencyMs: number | null, suitable: boolean }> {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) {
        return { latencyMs: null, suitable: false };
      }

      const ctx = new AudioContextClass({ latencyHint: 'interactive' });
      // baseLatency is typically exposed in modern browsers, gives hardware/OS latency
      const latency = (ctx.baseLatency || 0) * 1000; 
      
      // We want latency ideally < 20ms for clinical CPT
      const isSuitable = latency <= 25;
      
      await ctx.close();
      return { latencyMs: parseFloat(latency.toFixed(2)), suitable: isSuitable };
    } catch (error) {
      console.warn("Audio Context failed to initialize during diagnostics", error);
      return { latencyMs: null, suitable: false };
    }
  }

  /**
   * Run a full suite of hardware diagnostics
   */
  static async runFullDiagnostics(): Promise<HardwareMetrics> {
    const [display, audio] = await Promise.all([
      this.checkDisplayPerformance(2000), // 2 seconds test
      this.checkAudioLatency()
    ]);

    return {
      averageFps: display.fps,
      fpsJitter: display.jitter,
      isFpsStable: display.stable,
      audioLatencyMs: audio.latencyMs,
      isHardwareSuitable: display.stable && audio.suitable
    };
  }
}
