import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, Target, Award, Play, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

interface RehabGameProps {
  onBack: () => void;
  patientName: string;
}

type TargetType = 'GO' | 'NOGO' | 'NONE';

export default function RehabGame({ onBack, patientName }: RehabGameProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  
  // Game state
  const [activeCell, setActiveCell] = useState<{ index: number, type: TargetType } | null>(null);
  
  const gridSize = 9; // 3x3 grid
  
  const endGame = useCallback(() => {
    setIsPlaying(false);
    setActiveCell(null);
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
    let spawnTimer: number;
    
    if (isPlaying && timeLeft > 0) {
      timer = window.setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      
      const spawnTarget = () => {
        // Random cell
        const nextCell = Math.floor(Math.random() * gridSize);
        // 70% GO (Target), 30% NOGO (Distractor)
        const type: TargetType = Math.random() > 0.3 ? 'GO' : 'NOGO';
        
        setActiveCell({ index: nextCell, type });
        
        // Hide after some time based on current score (gets faster)
        const displayTime = Math.max(600, 1500 - (score * 50));
        
        setTimeout(() => {
           setActiveCell(null);
        }, displayTime - 100);

        spawnTimer = window.setTimeout(spawnTarget, displayTime + 300);
      };
      
      spawnTimer = window.setTimeout(spawnTarget, 1000);
      
    } else if (timeLeft === 0 && isPlaying) {
      endGame();
    }
    
    return () => {
      clearInterval(timer);
      clearTimeout(spawnTimer);
    };
  }, [isPlaying, timeLeft, score, endGame]);

  const startGame = () => {
    setScore(0);
    setMistakes(0);
    setTimeLeft(60);
    setIsPlaying(true);
    setActiveCell(null);
  };

  const handleCellClick = (index: number) => {
    if (!isPlaying) return;
    
    if (activeCell && activeCell.index === index) {
      if (activeCell.type === 'GO') {
        setScore(prev => prev + 1);
        setActiveCell(null); // hide immediately on success
      } else {
        setMistakes(prev => prev + 1);
        setActiveCell(null);
      }
    } else {
       // clicked an empty cell or missed
       setMistakes(prev => prev + 1);
    }
  };

  return (
    <div className="bg-[#F8F9FA] min-h-[calc(100vh-112px)] flex flex-col items-center">
      <div className="w-full max-w-3xl flex justify-between items-center p-4">
        <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 transition-colors font-bold text-sm">
          <ChevronLeft size={16} /> 返回工作台
        </button>
        <div className="text-sm font-bold text-gray-500 uppercase tracking-widest bg-white px-3 py-1 rounded-full shadow-sm border border-gray-200">
           受测患者: <span className="text-[#1A365D]">{patientName}</span>
        </div>
      </div>

      <div className="flex-1 w-full flex flex-col items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 w-full max-w-2xl relative overflow-hidden">
          
          <div className="flex justify-between items-center mb-8 border-b border-gray-100 pb-6">
             <div className="flex flex-col items-center">
                 <span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest mb-1">剩余时间</span>
                 <span className={`text-4xl font-extrabold font-mono ${timeLeft <= 10 && timeLeft > 0 ? 'text-red-500 animate-pulse' : 'text-[#1A365D]'}`}>
                     {timeLeft}秒
                 </span>
             </div>
             
             <div className="flex flex-col items-center">
                 <span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest mb-1 flex items-center gap-1">
                    <Target size={12} /> 得分
                 </span>
                 <span className="text-4xl font-extrabold text-[#38A169]">{score}</span>
             </div>
             
             <div className="flex flex-col items-center">
                 <span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest mb-1 flex items-center gap-1">
                    <AlertCircle size={12} /> 错误
                 </span>
                 <span className="text-4xl font-extrabold text-[#E53E3E]">{mistakes}</span>
             </div>
          </div>

          {!isPlaying && timeLeft === 60 && (
             <div className="absolute inset-0 z-10 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center rounded-3xl">
                <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
                   <Play size={40} className="ml-1" />
                </div>
                <h2 className="text-2xl font-bold text-[#1A365D] mb-2 tracking-tight">专注力强化训练</h2>
                <p className="text-gray-600 mb-8 max-w-md font-medium text-sm leading-relaxed">点击绿色圆圈（目标刺激）！忽略红色圆圈（No-Go 干扰项）。用以改善注意力和冲动抑制控制能力。</p>
                <button 
                  onClick={startGame}
                  className="bg-[#1A365D] hover:bg-blue-900 text-white font-bold py-4 px-12 rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 text-lg"
                >
                   开始训练
                </button>
             </div>
          )}
          
          {!isPlaying && timeLeft === 0 && (
             <div className="absolute inset-0 z-10 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center rounded-3xl">
                <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
                   <Award size={48} />
                </div>
                <h2 className="text-3xl font-bold text-[#1A365D] mb-2 tracking-tight">训练完成！</h2>
                <p className="text-gray-600 mb-8 font-medium">您获得了 {score} 分，犯了 {mistakes} 次错误。</p>
                <button 
                  onClick={startGame}
                  className="bg-[#1A365D] hover:bg-blue-900 text-white font-bold py-4 px-12 rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 text-lg"
                >
                   再玩一次
                </button>
             </div>
          )}

          {/* Game Grid */}
          <div className="grid grid-cols-3 gap-4 mx-auto max-w-md">
             {Array.from({ length: 9 }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => handleCellClick(i)}
                  className="aspect-square bg-gray-50 border-2 border-gray-100 rounded-2xl flex items-center justify-center transition-all relative overflow-hidden focus:outline-none"
                >
                   {activeCell?.index === i && (
                      <div 
                        className={`w-4/5 h-4/5 rounded-full shadow-inner transform transition-transform animate-in zoom-in duration-150 ${activeCell.type === 'GO' ? 'bg-[#38A169]' : 'bg-[#E53E3E]'}`}
                      />
                   )}
                </button>
             ))}
          </div>
          
        </div>
      </div>
    </div>
  );
}
