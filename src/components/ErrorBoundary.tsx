import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
  }

  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in application UI:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-red-100">
            <div className="bg-red-50 p-8 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600 shadow-sm">
                <AlertOctagon size={32} />
              </div>
              <h2 className="text-xl font-black text-gray-900 tracking-tight">系统异常</h2>
              <p className="text-sm text-gray-500 mt-2 font-medium">
                临床工作台环境遇到未预期的运行时错误。您的数据记录已妥善保存在本地缓存中。
              </p>
            </div>
            <div className="p-6 bg-white space-y-4">
               <div className="bg-gray-100 rounded-xl p-4 text-xs font-mono text-gray-600 overflow-x-auto whitespace-pre-wrap border border-gray-200 shadow-inner">
                 {this.state.error?.message || "未知应用程序故障"}
               </div>
               <button 
                 onClick={() => window.location.reload()}
                 className="w-full flex items-center justify-center gap-2 bg-[#1A365D] hover:bg-blue-900 text-white rounded-xl py-3 text-sm font-bold uppercase tracking-wider transition-colors shadow-md active:scale-95"
               >
                 <RotateCcw size={16} />
                 重启工作区
               </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
