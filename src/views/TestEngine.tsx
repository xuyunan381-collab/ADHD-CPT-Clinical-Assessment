import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LocalDB } from '../lib/db';
import { analyzeTestResults } from '../lib/adhdEngine';
import { CPTStageResult } from '../types';
import { HardwareDiagnostics, HardwareMetrics } from '../lib/hardwareDiagnostics';

interface TestEngineProps {
  doctorId: string;
  patientId: string;
  mode?: 'FULL' | 'PRACTICE';
  onComplete: (reportId: string) => void;
  onCancel: () => void;
}

type Stage = 'INSTRUCTIONS' | 'WARMUP' | 'HIGH_DEMAND' | 'LOW_DEMAND' | 'COOLDOWN' | 'COMPLETED';
type Modality = 'VISUAL' | 'AUDITORY';

// Audio Context Singleton for low-latency beeps
class AudioEngine {
  ctx: AudioContext | null = null;
  
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playBeep(isTarget: boolean) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.type = 'sine';
    // Frequency: Target = 1000Hz (High), Non-Target = 400Hz (Low)
    osc.frequency.setValueAtTime(isTarget ? 1000 : 400, this.ctx.currentTime);
    
    // Quick fade out to prevent clicking noises (500ms duration)
    gainNode.gain.setValueAtTime(1, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
    
    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.5);
  }
}

const audioPlayer = new AudioEngine();

export default function TestEngine({ doctorId, patientId, mode = 'FULL', onComplete, onCancel }: TestEngineProps) {
  const [debugMode, setDebugMode] = useState(false);
  const [stage, setStage] = useState<Stage>('INSTRUCTIONS');
  const [stimulus, setStimulus] = useState<{ num: number, mod: Modality } | null>(null);
  
  // Hardware Diagnostics State
  const [isCheckingHardware, setIsCheckingHardware] = useState(false);
  const [hardwareWarning, setHardwareWarning] = useState<HardwareMetrics | null>(null);
  
  // Test parameters
  const ISI = 1500; // 1.5 seconds Inter-Stimulus Interval
  
  // Results structures
  const defaultStageResult = (): CPTStageResult => ({ hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0, reactionTimes: [] });
  
  const [warmupRes, setWarmupRes] = useState<CPTStageResult>(defaultStageResult());
  const [highRes, setHighRes] = useState<CPTStageResult>(defaultStageResult());
  const [lowRes, setLowRes] = useState<CPTStageResult>(defaultStageResult());
  const [coolRes, setCoolRes] = useState<CPTStageResult>(defaultStageResult());

  // Ref for active state
  const currentStageInfo = useRef({
    stage: 'INSTRUCTIONS' as Stage,
    totalTrials: 0,
    currentTrial: 0,
    isTarget: false,
    modality: 'VISUAL' as Modality,
    responded: false,
    stimulusStartTime: 0,
    targetRatio: 0.5
  });

  const timerRef = useRef<number | null>(null);

  const startStage = useCallback((newStage: Stage) => {
    // Ensure audio context is ready on first click
    audioPlayer.init();
    
    setStage(newStage);
    currentStageInfo.current.stage = newStage;
    let targetRatio = 0.5;
    let total = 50;

    if (mode === 'PRACTICE') {
      total = 6; // 6 * 4 stages = 24 trials total
    } else {
      if (newStage === 'WARMUP') { total = debugMode ? 4 : 20; }
      else if (newStage === 'HIGH_DEMAND') { total = debugMode ? 10 : 80; }
      else if (newStage === 'LOW_DEMAND') { total = debugMode ? 10 : 80; }
      else if (newStage === 'COOLDOWN') { total = debugMode ? 4 : 20; }
    }

    if (newStage === 'WARMUP') { targetRatio = 0.5; }
    else if (newStage === 'HIGH_DEMAND') { targetRatio = 0.8; }
    else if (newStage === 'LOW_DEMAND') { targetRatio = 0.2; }
    else if (newStage === 'COOLDOWN') { targetRatio = 0.5; }
    
    currentStageInfo.current = {
      ...currentStageInfo.current,
      stage: newStage,
      totalTrials: total,
      currentTrial: 0,
      isTarget: false,
      responded: false,
      stimulusStartTime: 0,
      targetRatio
    };

    if (newStage !== 'COMPLETED' && newStage !== 'INSTRUCTIONS') {
      runTrial();
    }
  }, [debugMode, mode]);

  const initiateTest = async () => {
    setIsCheckingHardware(true);
    setHardwareWarning(null);
    try {
      const metrics = await HardwareDiagnostics.runFullDiagnostics();
      if (!metrics.isHardwareSuitable && !debugMode) {
        setHardwareWarning(metrics);
        setIsCheckingHardware(false);
        return;
      }
      setIsCheckingHardware(false);
      startStage('WARMUP');
    } catch (e) {
      console.error(e);
      setIsCheckingHardware(false);
      startStage('WARMUP'); // Fallback
    }
  };

  const runTrial = () => {
    const info = currentStageInfo.current;
    if (info.currentTrial >= info.totalTrials) {
      if (info.stage === 'WARMUP') startStage('HIGH_DEMAND');
      else if (info.stage === 'HIGH_DEMAND') startStage('LOW_DEMAND');
      else if (info.stage === 'LOW_DEMAND') startStage('COOLDOWN');
      else if (info.stage === 'COOLDOWN') finishTest();
      return;
    }

    info.currentTrial++;
    info.responded = false;
    info.isTarget = Math.random() < info.targetRatio;
    info.modality = Math.random() > 0.5 ? 'VISUAL' : 'AUDITORY';
    
    // For Auditory, play beep
    if (info.modality === 'AUDITORY') {
      audioPlayer.playBeep(info.isTarget);
      setStimulus({ num: info.isTarget ? 1 : 2, mod: 'AUDITORY' });
    } else {
      setStimulus({ num: info.isTarget ? 1 : 2, mod: 'VISUAL' });
    }
    
    info.stimulusStartTime = performance.now();

    // Clear visual stimulus after 500ms
    setTimeout(() => {
      setStimulus(null);
    }, 500);

    timerRef.current = window.setTimeout(() => {
      // Time is up, Evaluate non-responses
      if (!info.responded) {
        if (info.isTarget) recordResult('miss');
        else recordResult('correctRejection');
      }
      runTrial();
    }, ISI);
  };

  const getActiveSetter = () => {
    const s = currentStageInfo.current.stage;
    if (s === 'WARMUP') return setWarmupRes;
    if (s === 'HIGH_DEMAND') return setHighRes;
    if (s === 'LOW_DEMAND') return setLowRes;
    if (s === 'COOLDOWN') return setCoolRes;
    return null;
  };

  const recordResult = (type: 'hit' | 'miss' | 'falseAlarm' | 'correctRejection', rt?: number) => {
    const setter = getActiveSetter();
    if (!setter) return;
    
    setter(prev => {
      const newRes = { ...prev };
      if (type === 'hit') { newRes.hits++; if(rt) newRes.reactionTimes = [...newRes.reactionTimes, rt]; }
      if (type === 'miss') newRes.misses++;
      if (type === 'falseAlarm') { newRes.falseAlarms++; if(rt) newRes.reactionTimes = [...newRes.reactionTimes, rt]; }
      if (type === 'correctRejection') newRes.correctRejections++;
      return newRes;
    });
  };

  const finishTest = () => {
    setStage('COMPLETED');
    currentStageInfo.current.stage = 'COMPLETED';
  };

  useEffect(() => {
    if (stage === 'COMPLETED') {
      const { scores, diagnosis, validity } = analyzeTestResults(warmupRes, highRes, lowRes, coolRes);
      
      const reportId = LocalDB.saveResult(doctorId, {
        patientId,
        doctorId,
        timestamp: Date.now(),
        warmup: warmupRes,
        highDemand: highRes,
        lowDemand: lowRes,
        cooldown: coolRes,
        scores,
        diagnosisSuggestion: diagnosis,
        validityWarning: validity,
        isPracticeMode: mode === 'PRACTICE'
      });

      const timeout = setTimeout(() => {
        onComplete(reportId);
      }, 2000);

      return () => clearTimeout(timeout);
    }
  }, [stage]);

  // Mouse click handler
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const s = currentStageInfo.current.stage;
      if (s === 'INSTRUCTIONS' || s === 'COMPLETED') return;
      
      const info = currentStageInfo.current;
      if (info.responded) return; // Multiple clicks ignored
      
      info.responded = true;
      const rt = performance.now() - info.stimulusStartTime;

      if (info.isTarget) {
        recordResult('hit', rt);
      } else {
        recordResult('falseAlarm', rt);
      }
    };

    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [warmupRes, highRes, lowRes, coolRes]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const getStageLabel = (s: Stage) => {
    if (s === 'INSTRUCTIONS') return '测试说明';
    if (s === 'WARMUP') return '热身阶段';
    if (s === 'HIGH_DEMAND') return '高需求阶段';
    if (s === 'LOW_DEMAND') return '低需求阶段';
    if (s === 'COOLDOWN') return '冷却收尾阶段';
    if (s === 'COMPLETED') return '测试完成';
    return s;
  };

  if (stage === 'INSTRUCTIONS') {
    return (
      <div className="w-full h-full bg-[#F8F9FA] flex flex-col items-center justify-center font-sans text-[#2D3436] p-8 relative">
        <label className="absolute top-4 right-4 text-[10px] font-bold tracking-widest uppercase font-mono text-gray-400 flex items-center gap-2 cursor-pointer hover:text-gray-600 transition-colors">
          <input type="checkbox" checked={debugMode} onChange={e=>setDebugMode(e.target.checked)} className="accent-[#1A365D]" /> 快速开发调试模式
        </label>
        
        <div className="max-w-3xl w-full text-center bg-white p-12 border border-gray-200 rounded-3xl shadow-sm">
          <div className="bg-[#1A365D] w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-inner">
            <span className="text-white font-black text-2xl">CPT</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-gray-900">视听整合连续操作测试 (CPT)</h1>
          {mode === 'PRACTICE' && (
            <p className="text-orange-600 font-bold tracking-widest uppercase text-xs mb-6 px-4 py-1.5 bg-orange-50 rounded-full inline-block border border-orange-200">练习模式 (24 次刺激)</p>
          )}
          {mode !== 'PRACTICE' && <div className="mb-8" />}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700 text-left mb-10">
            <div className="p-6 rounded-2xl bg-blue-50/50 border border-blue-100 font-medium">
              <p className="font-bold text-[10px] uppercase tracking-widest text-[#2B6CB0] mb-3 flex items-center gap-2">👀 视觉通道</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <span className="bg-[#1A365D] text-white px-2 py-0.5 rounded text-xs font-mono">1</span> 
                  <span><strong>靶标刺激：</strong> 看到数字“1”时，请立即点击鼠标。</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="bg-gray-200 text-gray-800 px-2 py-0.5 rounded text-xs font-mono">2</span> 
                  <span><strong>非靶标刺激：</strong> 看到数字“2”时，请不要点击。</span>
                </li>
              </ul>
            </div>
            
            <div className="p-6 rounded-2xl bg-purple-50/50 border border-purple-100 font-medium">
              <p className="font-bold text-[10px] uppercase tracking-widest text-purple-600 mb-3 flex items-center gap-2">🎧 听觉通道</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <span className="bg-purple-600 text-white px-2 py-0.5 rounded text-xs font-mono">高音蜂鸣</span> 
                  <span><strong>靶标刺激：</strong> 听到高音蜂鸣时，请立即点击鼠标。</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="bg-gray-200 text-gray-800 px-2 py-0.5 rounded text-xs font-mono">低音蜂鸣</span> 
                  <span><strong>非靶标刺激：</strong> 听到低音蜂鸣时，请不要点击。</span>
                </li>
              </ul>
            </div>
          </div>
          {hardwareWarning && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-left">
              <h3 className="text-red-800 font-bold mb-2 flex items-center gap-2">⚠️ 硬件精细度诊断未通过</h3>
              <p className="text-sm text-red-700 mb-2">当前计算机设备的响应指标不满足正式 CPT 测试对亚毫秒级精度的要求。</p>
              <ul className="text-xs text-red-600 list-disc pl-5 mb-4">
                <li>帧率: {hardwareWarning.averageFps} (要求 &ge; 55)</li>
                <li>抖动率: {hardwareWarning.fpsJitter}ms (要求 &le; 3.5ms)</li>
                <li>音频延迟: {hardwareWarning.audioLatencyMs || '未获取'}ms (要求 &le; 25ms)</li>
              </ul>
              <div className="flex gap-3">
                <button onClick={() => setHardwareWarning(null)} className="px-4 py-2 bg-red-100 text-red-800 rounded font-bold text-xs uppercase hover:bg-red-200">取消测试</button>
                <button onClick={() => { setHardwareWarning(null); startStage('WARMUP'); }} className="px-4 py-2 bg-red-800 text-white rounded font-bold text-xs uppercase hover:bg-red-900">强制启动（不推荐）</button>
              </div>
            </div>
          )}

          <div className="flex justify-center gap-4">
            <button 
              onClick={initiateTest} 
              disabled={isCheckingHardware}
              className="px-8 py-3 bg-[#1A365D] hover:bg-[#122744] rounded-xl text-white font-bold shadow-md transition-all uppercase tracking-wide text-xs disabled:opacity-50 flex items-center gap-2"
            >
              {isCheckingHardware ? (
                <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> 正在检测硬件...</>
              ) : (
                '开始热身测试'
              )}
            </button>
            <button onClick={onCancel} className="px-8 py-3 bg-white hover:bg-gray-50 border border-gray-200 text-gray-600 rounded-xl font-bold transition-all uppercase tracking-wide text-xs">取消测试</button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'COMPLETED') {
    return (
      <div className="fixed inset-0 bg-black z-50 flex items-center justify-center font-sans text-white p-8">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-t-blue-500 border-neutral-800 rounded-full animate-spin mx-auto mb-6"></div>
          <h2 className="text-2xl font-medium">正在综合分析多模态数据...</h2>
          <p className="text-neutral-500 mt-2 font-mono">正在运行 SDT 信号检测论算法并生成全量表商数</p>
        </div>
      </div>
    );
  }

  // Active Test UI
  return (
    <div className="fixed inset-0 bg-neutral-900 z-50 flex items-center justify-center cursor-crosshair select-none">
      <div className="absolute top-4 left-4 text-xs font-mono text-neutral-500">
        当前阶段: {getStageLabel(stage)} | 测试次数: {currentStageInfo.current.currentTrial}/{currentStageInfo.current.totalTrials}
        {debugMode && ' [调试模式]'}
      </div>
      
      {/* Central Crosshair (Always visible implicitly or explicitly) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-8 h-8 opacity-20 border-t border-l border-white relative before:absolute before:right-0 before:-top-px before:w-3 before:h-px before:bg-white after:absolute after:-left-px after:bottom-0 after:h-3 after:w-px after:bg-white"></div>
      </div>

      {stimulus !== null && stimulus.mod === 'VISUAL' && (
        <div className="text-[240px] font-bold text-white leading-none tracking-tighter">
          {stimulus.num}
        </div>
      )}
      
      {/* For Auditory, we don't show the number, the beep handles it */}
    </div>
  );
}
