import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, Target, Award, Play, AlertCircle, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface PenguinExplorerGameProps {
  onBack: () => void;
  patientName: string;
}

type ItemType = 'COIN' | 'BOMB';

interface GameItem {
  id: number;
  type: ItemType;
}

export default function PenguinExplorerGame({ onBack, patientName }: PenguinExplorerGameProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  
  const [currentItem, setCurrentItem] = useState<GameItem | null>(null);
  const [feedback, setFeedback] = useState<'SUCCESS' | 'ERROR' | null>(null);
  
  const itemTimeoutRef = useRef<number | null>(null);
  const feedbackTimeoutRef = useRef<number | null>(null);
  const nextSpawnTimeoutRef = useRef<number | null>(null);
  
  const itemIdCounter = useRef(0);

  const endGame = useCallback(() => {
    setIsPlaying(false);
    setCurrentItem(null);
    setFeedback(null);
    if (score > 10 && mistakes < 5) {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
    }
  }, [score, mistakes]);

  const spawnItem = useCallback(() => {
    setFeedback(null);
    const isBomb = Math.random() < 0.3; // 30% chance of a No-Go (Bomb)
    const newItem: GameItem = {
      id: itemIdCounter.current++,
      type: isBomb ? 'BOMB' : 'COIN'
    };
    setCurrentItem(newItem);

    // Calculate display duration based on score (gets faster)
    const displayTime = Math.max(700, 1500 - (score * 30));

    // What happens if user does nothing
    itemTimeoutRef.current = window.setTimeout(() => {
      if (newItem.type === 'COIN') {
        // Missed a GO target
        setMistakes(prev => prev + 1);
        showFeedback('ERROR');
      } else {
        // Successfully inhibited NO-GO target
        setScore(prev => prev + 1);
        showFeedback('SUCCESS');
      }
      setCurrentItem(null);
      
      const restTime = Math.max(400, 1000 - (score * 20));
      nextSpawnTimeoutRef.current = window.setTimeout(spawnItem, restTime);
    }, displayTime);
  }, [score]);

  useEffect(() => {
    let timer: number;
    
    if (isPlaying && timeLeft > 0) {
      timer = window.setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      
      if (!currentItem && !nextSpawnTimeoutRef.current && !itemTimeoutRef.current && !feedbackTimeoutRef.current) {
        nextSpawnTimeoutRef.current = window.setTimeout(spawnItem, 1000);
      }
    } else if (timeLeft === 0 && isPlaying) {
      endGame();
    }
    
    return () => {
      clearInterval(timer);
    };
  }, [isPlaying, timeLeft, currentItem, spawnItem, endGame]);

  // Cleanup timeouts on unmount or game end
  useEffect(() => {
    if (!isPlaying) {
      if (itemTimeoutRef.current) clearTimeout(itemTimeoutRef.current);
      if (nextSpawnTimeoutRef.current) clearTimeout(nextSpawnTimeoutRef.current);
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
      itemTimeoutRef.current = null;
      nextSpawnTimeoutRef.current = null;
      feedbackTimeoutRef.current = null;
    }
  }, [isPlaying]);

  const showFeedback = (type: 'SUCCESS' | 'ERROR') => {
    setFeedback(type);
    if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    feedbackTimeoutRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 400);
  };

  const handleAction = () => {
    if (!isPlaying || !currentItem) return;
    
    if (itemTimeoutRef.current) clearTimeout(itemTimeoutRef.current);
    itemTimeoutRef.current = null;
    
    if (currentItem.type === 'COIN') {
      // Correct GO response
      setScore(prev => prev + 1);
      showFeedback('SUCCESS');
    } else {
      // Failed NO-GO response (impulsive)
      setMistakes(prev => prev + 1);
      showFeedback('ERROR');
    }
    
    setCurrentItem(null);
    
    const restTime = Math.max(400, 1000 - (score * 20));
    nextSpawnTimeoutRef.current = window.setTimeout(spawnItem, restTime);
  };

  const startGame = () => {
    setScore(0);
    setMistakes(0);
    setTimeLeft(60);
    setIsPlaying(true);
    setCurrentItem(null);
    setFeedback(null);
    itemIdCounter.current = 0;
  };

  // Keyboard support (Space to catch)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPlaying && (e.code === 'Space' || e.key === ' ')) {
         e.preventDefault();
         handleAction();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, currentItem, handleAction]);

  return (
    <div className="bg-[#E0F2FE] min-h-[calc(100vh-112px)] flex flex-col items-center">
      <div className="w-full max-w-3xl flex justify-between items-center p-4">
        <button onClick={onBack} className="flex items-center gap-2 text-[#0369a1] hover:text-[#0c4a6e] transition-colors font-bold text-sm">
          <ChevronLeft size={16} /> 返回工作台
        </button>
        <div className="text-sm font-bold text-[#0369a1] uppercase tracking-widest bg-white/80 px-3 py-1 rounded-full shadow-sm border border-blue-200">
           探险家: <span className="text-[#0c4a6e]">{patientName}</span>
        </div>
      </div>

      <div className="flex-1 w-full flex flex-col items-center justify-center p-6">
        <div className="bg-gradient-to-b from-sky-400 to-[#E0F2FE] rounded-[40px] shadow-[0_20px_60px_-15px_rgba(2,132,199,0.3)] border-4 border-white p-2 w-full max-w-3xl relative overflow-hidden flex flex-col">
          
          {/* Inner Ice Card */}
          <div className="bg-white/95 rounded-[32px] p-6 h-[500px] flex flex-col relative overflow-hidden backdrop-blur-sm">
            
            <div className="flex justify-between items-center z-20 bg-white/80 p-4 rounded-2xl shadow-sm border border-sky-100 mb-4 tracking-tight">
               <div className="flex flex-col items-center flex-1">
                   <span className="text-[10px] uppercase font-bold text-sky-400 tracking-widest mb-1">剩余时间</span>
                   <span className={`text-4xl font-black font-mono ${timeLeft <= 10 && timeLeft > 0 ? 'text-red-500 animate-pulse' : 'text-sky-900'}`}>
                       {timeLeft}秒
                   </span>
               </div>
               
               <div className="w-px h-12 bg-sky-100 mx-4" />
               
               <div className="flex flex-col items-center flex-1">
                   <span className="text-[10px] uppercase font-bold text-sky-400 tracking-widest mb-1 flex items-center gap-1">
                      <Target size={12} /> 得分
                   </span>
                   <span className="text-4xl font-black text-[#0ea5e9]">{score}</span>
               </div>
               
               <div className="w-px h-12 bg-sky-100 mx-4" />
               
               <div className="flex flex-col items-center flex-1">
                   <span className="text-[10px] uppercase font-bold text-sky-400 tracking-widest mb-1 flex items-center gap-1">
                      <AlertCircle size={12} /> 错误
                   </span>
                   <span className="text-4xl font-black text-[#e11d48]">{mistakes}</span>
               </div>
            </div>

            {/* Screens */}
            {!isPlaying && timeLeft === 60 && (
               <div className="absolute inset-0 z-30 bg-sky-900/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center rounded-[32px] m-6 text-white animate-in fade-in duration-200">
                  <div className="text-6xl mb-4 animate-bounce">🐧</div>
                  <h2 className="text-4xl font-black text-white mb-2 tracking-tight">企鹅探险家</h2>
                  <div className="bg-sky-800/50 p-4 rounded-2xl mb-8 max-w-sm border border-sky-400/30">
                    <p className="text-sky-100 font-medium mb-3">在冰面上滑行，收集金币！</p>
                    <div className="flex justify-center gap-4 text-left font-bold text-sm">
                       <div><span className="text-2xl mr-2">🪙</span>= 收集 (点击 / 空格键)</div>
                       <div><span className="text-2xl mr-2">💣</span>= <b>忽略</b> (请勿点击)</div>
                    </div>
                  </div>
                  <button 
                    onClick={startGame}
                    className="bg-white text-sky-900 hover:bg-sky-50 font-black py-4 px-12 rounded-full shadow-[0_0_40px_rgba(255,255,255,0.4)] transition-transform hover:scale-105 active:scale-95 text-xl uppercase tracking-wider"
                  >
                     开始冒险
                  </button>
               </div>
            )}
            
            {!isPlaying && timeLeft === 0 && (
               <div className="absolute inset-0 z-30 bg-sky-900/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center rounded-[32px] m-6 text-white">
                  <div className="w-24 h-24 bg-sky-100 text-sky-600 rounded-full flex items-center justify-center mb-6 shadow-xl">
                     <Award size={48} />
                  </div>
                  <h2 className="text-3xl font-black text-white mb-2 tracking-tight">探险已完成！</h2>
                  <p className="text-sky-200 mb-8 font-medium">您获得了 <strong className="text-white text-xl">{score}</strong> 分，犯了 <strong className="text-white text-xl">{mistakes}</strong> 次错误。</p>
                  <button 
                    onClick={startGame}
                    className="bg-white text-sky-900 hover:bg-sky-50 font-black py-4 px-12 rounded-full shadow-[0_0_40px_rgba(255,255,255,0.4)] transition-transform hover:scale-105 active:scale-95 text-xl uppercase tracking-wider"
                  >
                     再玩一次
                  </button>
               </div>
            )}

            {/* Game Stage Area */}
            <div className="flex-1 relative flex flex-col items-center justify-end pb-8"
                 style={{
                    background: 'radial-gradient(circle at 50% 100%, #e0f2fe 0%, #ffffff 100%)'
                 }}
                 onClick={handleAction} // Also allow tapping the whole stage
            >
                {/* Ice path */}
                <div className="absolute bottom-0 w-64 h-[80%] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHBhdGggZD0iTTAgMGg0MHY0MEgweiIgZmlsbD0ibm9uZSIvPjxwYXRoIGQ9Ik0wIDBoNDB2NDBIMHoiIGZpbGw9IiNiYWU2ZmQiIGZpbGwtb3BhY2l0eT0iLjIiLz48cGF0aCBkPSJNMCAwbDQwIDQwIiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iMiIvPjxwYXRoIGQ9Ik00MCAwbC00MCA0MCIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiLz48L3N2Zz4=')] perspective-[800px] z-0 opacity-40 animate-[slide_2s_linear_infinite]" 
                     style={{ transform: 'perspective(400px) rotateX(60deg)' }} />

                {/* Feedback Splash */}
                {feedback && (
                  <div className={`absolute top-0 w-full p-4 text-center z-20 animate-in fade-in slide-in-from-top-4 duration-300 font-black text-3xl tracking-widest uppercase ${feedback === 'SUCCESS' ? 'text-green-500 drop-shadow-[0_0_15px_rgba(34,197,94,0.5)]' : 'text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]'}`}>
                    {feedback === 'SUCCESS' ? '太棒了！' : '哎呀！'}
                  </div>
                )}

                {/* Spawned Item (Coin or Bomb) */}
                <div className="flex-1 w-full flex items-center justify-center relative z-10">
                   {currentItem && (
                      <div 
                         key={currentItem.id}
                         className="absolute animate-[ping-pong_0.25s_ease-in-out_infinite,scale-up_0.2s_ease-out_forwards] flex flex-col items-center"
                         style={{
                            animation: 'slideDown 0.8s ease-out forwards'
                         }}
                      >
                         <div className="text-8xl drop-shadow-2xl">
                           {currentItem.type === 'COIN' ? '🪙' : '💣'}
                         </div>
                      </div>
                   )}
                </div>

                {/* Penguin avatar */}
                <div className="z-20 text-7xl mt-4 drop-shadow-[0_10px_10px_rgba(0,0,0,0.2)]">
                   🐧
                </div>
                
                {/* Visual Action Hint */}
                {isPlaying && (
                  <div className="absolute bottom-4 z-30 opacity-50 text-sky-800 text-xs font-bold uppercase tracking-widest animate-pulse pointer-events-none">
                    点击屏幕或按空格键收集
                  </div>
                )}
            </div>
            
          </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideDown {
          0% { transform: translateY(-50px) scale(0.5); opacity: 0; }
          100% { transform: translateY(80px) scale(1); opacity: 1; }
        }
        @keyframes slide {
          0% { background-position: 0 0; }
          100% { background-position: 0 80px; }
        }
      `}} />
    </div>
  );
}
