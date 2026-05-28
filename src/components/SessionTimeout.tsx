import React, { useEffect, useState, useCallback } from 'react';
import { Lock } from 'lucide-react';

interface SessionTimeoutProps {
  onTimeout: () => void;
  timeoutMinutes?: number;
}

export function SessionTimeout({ onTimeout, timeoutMinutes = 15 }: SessionTimeoutProps) {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingTime, setRemainingTime] = useState(60); // 60 seconds warning
  const timeoutMs = timeoutMinutes * 60 * 1000;
  const warningMs = 60 * 1000; // Show warning 1 minute before

  const resetTimer = useCallback(() => {
    setShowWarning(false);
    setRemainingTime(60);
  }, []);

  useEffect(() => {
    let warningTimer: NodeJS.Timeout;
    let logoutTimer: NodeJS.Timeout;
    let countdownInterval: NodeJS.Timeout;

    const startTimers = () => {
      clearTimeout(warningTimer);
      clearTimeout(logoutTimer);
      clearInterval(countdownInterval);

      warningTimer = setTimeout(() => {
        setShowWarning(true);
        // Start 60s countdown
        countdownInterval = setInterval(() => {
          setRemainingTime((prev) => {
            if (prev <= 1) {
              clearInterval(countdownInterval);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }, timeoutMs - warningMs);

      logoutTimer = setTimeout(() => {
        onTimeout();
      }, timeoutMs);
    };

    const handleActivity = () => {
      if (!showWarning) {
        startTimers();
      }
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('scroll', handleActivity);

    startTimers();

    return () => {
      clearTimeout(warningTimer);
      clearTimeout(logoutTimer);
      clearInterval(countdownInterval);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('scroll', handleActivity);
    };
  }, [timeoutMs, warningMs, onTimeout, showWarning]);

  if (!showWarning) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-gray-200 overflow-hidden text-center scale-in-center">
        <div className="bg-amber-400 py-6 flex justify-center">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg animate-pulse">
            <Lock size={32} className="text-amber-500" />
          </div>
        </div>
        <div className="p-8">
          <h2 className="text-xl font-black text-gray-900 tracking-tight">登录会话即将过期</h2>
          <p className="text-sm text-gray-600 mt-3 leading-relaxed font-medium">
            出于临床数据安全与合规性要求，由于长时间未操作，您的会话即将自动锁定。
          </p>
          <div className="mt-6 font-mono text-4xl font-black text-amber-500 tracking-tighter">
            0:{remainingTime.toString().padStart(2, '0')}
          </div>
          <button 
            onClick={resetTimer}
            className="mt-8 w-full bg-gray-900 hover:bg-black text-white py-3.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all shadow-md active:scale-95"
          >
            保持登录状态
          </button>
        </div>
      </div>
    </div>
  );
}
