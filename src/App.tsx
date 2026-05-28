import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { LocalDB } from './lib/db';
import { Role, User } from './types';
import { SessionTimeout } from './components/SessionTimeout';
import { Stethoscope, ShieldCheck } from 'lucide-react';

// Lazy loaded views to reduce initial bundle size
const SetupView = lazy(() => import('./views/SetupView'));
const LoginView = lazy(() => import('./views/LoginView'));
const AdminDashboard = lazy(() => import('./views/AdminDashboard'));
const DoctorDashboard = lazy(() => import('./views/DoctorDashboard'));
const SystemDiagnostics = lazy(() => import('./views/SystemDiagnostics'));

// Fallback Spinner for Suspense
const LoadingSpinner = () => (
  <div className="flex h-screen w-screen items-center justify-center bg-[#F8F9FA]">
    <div className="flex flex-col items-center">
      <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
      <p className="mt-4 text-sm text-gray-500 font-mono tracking-widest uppercase">模块加载中...</p>
    </div>
  </div>
);

export default function App() {
  const [isActivated, setIsActivated] = useState(false);
  const [isSetup, setIsSetup] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    LocalDB.init().then(() => {
      setIsActivated(LocalDB.isActivated());
      setIsSetup(LocalDB.isSuperAdminSetup());
      setCurrentUser(LocalDB.getSession());
      setDbReady(true);
    });

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled Promise Rejection:', event.reason);
      event.preventDefault();
    };
    const handleGlobalError = (event: ErrorEvent) => {
      console.error('Global Error:', event.error);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleGlobalError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleGlobalError);
    };
  }, []);

  const handleActivation = () => {
    setIsActivated(true);
  };

  const handleSetupComplete = () => {
    setIsSetup(true);
  };

  const handleLogin = (user: User) => {
    LocalDB.setSession(user);
    setCurrentUser(user);
  };

  const handleLogout = useCallback(() => {
    if (currentUser) {
      LocalDB.logAction(currentUser.id, 'LOGOUT', 'User session terminated manually or automatically');
    }
    LocalDB.clearSession();
    setCurrentUser(null);
  }, [currentUser]);

  if (!isActivated || !isSetup) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <SetupView 
          isActivated={isActivated} 
          onActivate={handleActivation} 
          onSetupComplete={handleSetupComplete} 
        />
      </Suspense>
    );
  }

  if (!dbReady) {
    return <LoadingSpinner />;
  }

  if (!currentUser) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <LoginView onLogin={handleLogin} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#2D3436] font-sans selection:bg-[#EBF8FF]">
      <SessionTimeout onTimeout={handleLogout} timeoutMinutes={15} />
      <header className="no-print h-16 bg-[#1A365D] text-white flex items-center justify-between px-6 shrink-0 border-b-4 border-[#2C5282]">
        <div className="flex items-center gap-4">
          <div className="p-2 bg-white rounded">
            <Stethoscope className="text-[#1A365D]" size={20} />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-lg tracking-tight">ADHD 临床评估平台</span>
            <span className="text-[10px] uppercase tracking-widest opacity-80 font-semibold">临床级筛查与诊断评估系统</span>
          </div>
        </div>
        <div className="flex items-center gap-8">
          <button 
            onClick={() => setShowDiagnostics(true)}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-blue-900/40 hover:bg-blue-800/60 border border-blue-500/50 rounded transition-colors"
            title="系统自检"
          >
            <ShieldCheck size={16} className="text-blue-300" />
            <span className="text-xs font-mono uppercase font-bold text-blue-100">系统就绪</span>
          </button>
          <div className="flex items-center gap-3 border-l border-white/20 pl-6">
            <div className="text-right">
              <p className="text-sm font-semibold">{currentUser.name}</p>
              <p className="text-[10px] opacity-70 uppercase font-semibold">
                {currentUser.role === Role.SUPER_ADMIN ? '超级管理员' : currentUser.role === Role.DOCTOR ? '临床医生' : currentUser.role}
              </p>
            </div>
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center font-bold text-sm shadow-inner uppercase">
              {currentUser.name.slice(0, 2)}
            </div>
            <button 
              onClick={handleLogout}
              className="ml-4 px-4 py-2 bg-white text-[#1A365D] hover:bg-gray-100 rounded-md text-xs font-bold transition-colors shadow-sm"
            >
              退出登录
            </button>
          </div>
        </div>
      </header>
      
      <main className="w-full h-[calc(100vh-64px)]">
        <Suspense fallback={<LoadingSpinner />}>
          {currentUser.role === Role.SUPER_ADMIN ? (
            <div className="p-6 max-w-7xl mx-auto w-full h-full overflow-y-auto">
              <AdminDashboard user={currentUser} />
            </div>
          ) : (
            <DoctorDashboard user={currentUser} />
          )}
        </Suspense>
      </main>

      {showDiagnostics && (
        <Suspense fallback={<LoadingSpinner />}>
          <SystemDiagnostics onClose={() => setShowDiagnostics(false)} />
        </Suspense>
      )}
    </div>
  );
}
