import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, Target, Award, Play, AlertCircle, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';

interface NeuronMadnessGameProps {
  onBack: () => void;
  patientName: string;
}

type Color = 'text-red-500' | 'text-blue-500' | 'text-green-500' | 'text-yellow-500';
const COLORS: Color[] = ['text-red-500', 'text-blue-500', 'text-green-500', 'text-yellow-500'];

type IconType = '⚛️' | '🦠' | '💠' | '🌀';
const ICONS: IconType[] = ['⚛️', '🦠', '💠', '🌀'];

interface Neuron {
  id: number;
  color: Color;
  icon: IconType;
  isTarget: boolean;
  isFound: boolean;
}

export default function NeuronMadnessGame({ onBack, patientName }: NeuronMadnessGameProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [level, setLevel] = useState(1);
  
  const [targetConfig, setTargetConfig] = useState<{ color: Color, icon: IconType } | null>(null);
  const [neurons, setNeurons] = useState<Neuron[]>([]);
  const [feedback, setFeedback] = useState<'SUCCESS' | 'ERROR' | null>(null);
  
  const feedbackTimeoutRef = useRef<number | null>(null);
  const shakeRef = useRef<HTMLDivElement>(null);

  const generateBoard = useCallback((currentLevel: number) => {
    // Increase difficulty by increasing grid size or density
    const numNeurons = Math.min(16 + (currentLevel * 4), 64);
    
    // Pick random target
    const tColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    const tIcon = ICONS[Math.floor(Math.random() * ICONS.length)];
    setTargetConfig({ color: tColor, icon: tIcon });
    
    // Decide how many targets to spawn (1 to 3)
    const numTargets = Math.floor(Math.random() * 3) + 1;
    
    let tempNeurons: Neuron[] = [];
    for (let i = 0; i < numNeurons; i++) {
        tempNeurons.push({
            id: i,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            icon: ICONS[Math.floor(Math.random() * ICONS.length)],
            isTarget: false,
            isFound: false
        });
    }
    
    // Guarantee no accidental targets in distractors
    tempNeurons = tempNeurons.map(n => {
        if (n.color === tColor && n.icon === tIcon) {
            // Change something to make it not a target
            n.color = COLORS[(COLORS.indexOf(tColor) + 1) % COLORS.length];
        }
        return n;
    });

    // Insert targets
    const targetIndices = new Set<number>();
    while(targetIndices.size < numTargets) {
        targetIndices.add(Math.floor(Math.random() * numNeurons));
    }
    
    targetIndices.forEach(idx => {
        tempNeurons[idx] = {
            id: idx,
            color: tColor,
            icon: tIcon,
            isTarget: true,
            isFound: false
        };
    });
    
    setNeurons(tempNeurons);
  }, []);

  const endGame = useCallback(() => {
    setIsPlaying(false);
    if (score > 10 && mistakes < 5) {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
    }
  }, [score, mistakes]);

  useEffect(() => {
    let timer: number;
    if (isPlaying && timeLeft > 0) {
      timer = window.setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isPlaying) {
      endGame();
    }
    return () => clearInterval(timer);
  }, [isPlaying, timeLeft, endGame]);

  const showFeedback = (type: 'SUCCESS' | 'ERROR') => {
    setFeedback(type);
    if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    feedbackTimeoutRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 400);
  };

  const triggerShake = () => {
    if (shakeRef.current) {
        shakeRef.current.classList.remove('animate-wiggle');
        void shakeRef.current.offsetWidth; // trigger reflow
        shakeRef.current.classList.add('animate-wiggle');
    }
  };

  const handleNeuronClick = (neuron: Neuron) => {
    if (!isPlaying || neuron.isFound) return;
    
    if (neuron.isTarget) {
        setScore(prev => prev + 1);
        showFeedback('SUCCESS');
        
        // Mark as found
        const updatedNeurons = neurons.map(n => n.id === neuron.id ? { ...n, isFound: true } : n);
        setNeurons(updatedNeurons);
        
        // Check if all targets found
        const allTargetsFound = updatedNeurons.every(n => !n.isTarget || n.isFound);
        if (allTargetsFound) {
            setLevel(prev => prev + 1);
            generateBoard(level + 1);
        }
    } else {
        setMistakes(prev => prev + 1);
        showFeedback('ERROR');
        triggerShake();
    }
  };

  const startGame = () => {
    setScore(0);
    setMistakes(0);
    setTimeLeft(60);
    setLevel(1);
    setIsPlaying(true);
    setFeedback(null);
    generateBoard(1);
  };

  const getColorName = (c: Color) => {
      if(c.includes('red')) return '红色';
      if(c.includes('blue')) return '蓝色';
      if(c.includes('green')) return '绿色';
      return '黄色';
  };

  return (
    <div className="bg-[#f0fdff] min-h-[calc(100vh-112px)] flex flex-col items-center">
      <div className="w-full max-w-4xl flex justify-between items-center p-4">
        <button onClick={onBack} className="flex items-center gap-2 text-[#0891b2] hover:text-[#164e63] transition-colors font-bold text-sm">
          <ChevronLeft size={16} /> 返回工作台
        </button>
        <div className="text-sm font-bold text-[#0891b2] uppercase tracking-widest bg-white/80 px-3 py-1 rounded-full shadow-sm border border-cyan-200">
           患者玩家: <span className="text-[#164e63]">{patientName}</span>
        </div>
      </div>

      <div className="flex-1 w-full flex flex-col items-center justify-center p-6">
        <div ref={shakeRef} className="bg-white rounded-[40px] shadow-[0_20px_60px_-15px_rgba(8,145,178,0.3)] border-4 border-cyan-100 p-2 w-full max-w-4xl relative overflow-hidden flex flex-col">
          
          <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-[32px] p-6 h-[600px] flex flex-col relative overflow-hidden">
            
            <div className="flex justify-between items-center z-20 bg-white/95 p-4 rounded-2xl shadow-lg border-b-4 border-cyan-200 mb-4 tracking-tight">
               <div className="flex flex-col items-center flex-1">
                   <span className="text-[10px] uppercase font-bold text-cyan-600 tracking-widest mb-1">剩余时间</span>
                   <span className={`text-4xl font-black font-mono ${timeLeft <= 10 && timeLeft > 0 ? 'text-red-500 animate-pulse' : 'text-cyan-900'}`}>
                       {timeLeft}秒
                   </span>
               </div>
               
               <div className="w-px h-12 bg-gray-200 mx-4" />
               
               <div className="flex flex-col items-center flex-1">
                   <span className="text-[10px] uppercase font-bold text-cyan-600 tracking-widest mb-1 flex items-center gap-1">
                      <Target size={12} /> 得分
                   </span>
                   <span className="text-4xl font-black text-[#0ea5e9]">{score}</span>
               </div>
               
               <div className="w-px h-12 bg-gray-200 mx-4" />
 
               <div className="flex flex-col items-center flex-1">
                   <span className="text-[10px] uppercase font-bold text-cyan-600 tracking-widest mb-1 flex items-center gap-1">
                      <AlertCircle size={12} /> 错误
                   </span>
                   <span className="text-4xl font-black text-[#e11d48]">{mistakes}</span>
               </div>
            </div>

            {/* Screens */}
            {!isPlaying && timeLeft === 60 && (
               <div className="absolute inset-0 z-30 bg-cyan-900/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center rounded-[32px] m-6 text-white animate-in fade-in duration-200">
                  <div className="flex gap-2 mb-4">
                      <span className="text-5xl animate-bounce" style={{animationDelay: '0ms'}}>⚛️</span>
                      <span className="text-5xl animate-bounce" style={{animationDelay: '100ms'}}>🦠</span>
                      <span className="text-5xl animate-bounce" style={{animationDelay: '200ms'}}>💠</span>
                  </div>
                  <h2 className="text-5xl font-black text-white mb-2 tracking-tight drop-shadow-lg">神经元狂热</h2>
                  <div className="bg-white/10 p-6 rounded-3xl mb-8 border border-white/20 backdrop-blur-sm shadow-xl">
                    <p className="text-cyan-100 font-bold mb-4 text-xl">在混乱的干扰项中寻找特定的靶标！</p>
                    <p className="text-cyan-200 font-semibold text-sm">此任务旨在训练聚焦注意力、视觉扫描和行为抑制控制能力。</p>
                  </div>
                  <button 
                    onClick={startGame}
                    className="bg-yellow-400 text-yellow-900 hover:bg-yellow-300 font-black py-4 px-12 rounded-full shadow-[0_0_40px_rgba(250,204,21,0.5)] transition-transform hover:scale-105 active:scale-95 text-xl uppercase tracking-wider border-b-4 border-yellow-500 hover:border-yellow-400"
                  >
                     开始挑战！
                  </button>
               </div>
            )}
            
            {!isPlaying && timeLeft === 0 && (
               <div className="absolute inset-0 z-30 bg-cyan-900/95 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center rounded-[32px] m-6 text-white">
                  <div className="w-24 h-24 bg-yellow-400 text-yellow-900 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(250,204,21,0.5)]">
                     <Award size={48} />
                  </div>
                  <h2 className="text-4xl font-black text-white mb-2 tracking-tight">挑战已完成！</h2>
                  <p className="text-cyan-200 mb-2 font-medium text-lg">您达到了 <strong className="text-white">第 {level} 关</strong></p>
                  <p className="text-cyan-200 mb-8 font-medium">得分: <strong className="text-white text-2xl">{score}</strong> &nbsp;|&nbsp; 错误: <strong className="text-white text-2xl">{mistakes}</strong></p>
                  <button 
                    onClick={startGame}
                    className="bg-white text-cyan-900 hover:bg-cyan-50 font-black py-4 px-12 rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 text-xl uppercase tracking-wider"
                  >
                     再玩一次
                  </button>
               </div>
            )}

            {/* Game Stage Area */}
            {isPlaying && targetConfig && (
              <div className="flex-1 flex flex-col">
                <div className="bg-white/95 rounded-2xl p-4 mb-4 text-center shadow-lg border border-white/40 flex flex-col items-center">
                    <span className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-2">需寻找的靶标：</span>
                    <div className="flex items-center gap-3">
                        <span className={`text-4xl filter drop-shadow-md ${targetConfig.color}`}>{targetConfig.icon}</span>
                        <span className="font-black text-2xl text-gray-800 tracking-tight">
                            {getColorName(targetConfig.color)} 神经元
                        </span>
                    </div>
                </div>

                <div className="flex-1 relative bg-cyan-900/20 rounded-3xl p-4 flex content-start flex-wrap gap-2 justify-center overflow-hidden border-2 border-cyan-400/30">
                    {/* Feedback Splash */}
                    {feedback && (
                      <div className={`absolute inset-0 bg-white/20 backdrop-blur-[2px] flex items-center justify-center z-20 animate-in fade-in duration-200 pointer-events-none`}>
                         <div className={`text-7xl shadow-2xl rounded-full p-8 font-black tracking-widest ${feedback === 'SUCCESS' ? 'text-green-400 drop-shadow-[0_0_20px_rgba(74,222,128,1)]' : 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,1)]'}`}>
                             {feedback === 'SUCCESS' ? '✓' : '✗'}
                         </div>
                      </div>
                    )}

                    {neurons.map(neuron => (
                        <button
                           key={neuron.id}
                           onClick={() => handleNeuronClick(neuron)}
                           disabled={neuron.isFound}
                           className={`w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center text-4xl filter drop-shadow-lg transition-transform hover:scale-110 active:scale-90 focus:outline-none animate-in zoom-in duration-300 ${neuron.color} ${neuron.isFound ? 'opacity-0 scale-50 pointer-events-none' : 'opacity-100'}`}
                           style={{ animationDelay: `${neuron.id * 10}ms` }}
                        >
                            {neuron.icon}
                        </button>
                    ))}
                </div>
              </div>
            )}
            
          </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes wiggle {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          50% { transform: translateX(10px); }
          75% { transform: translateX(-10px); }
        }
        .animate-wiggle {
          animation: wiggle 0.3s ease-in-out;
        }
      `}} />
    </div>
  );
}
