import React from 'react';
import { ChevronLeft, Gamepad2 } from 'lucide-react';

interface TrainingCenterProps {
  onBack: () => void;
  onSelectGame: (gameId: 'REHAB' | 'PENGUIN' | 'NEURON') => void;
  patientName: string;
}

export default function TrainingCenter({ onBack, onSelectGame, patientName }: TrainingCenterProps) {
  return (
    <div className="bg-[#F8F9FA] min-h-[calc(100vh-112px)] p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 transition-colors font-bold text-sm">
            <ChevronLeft size={16} /> 返回工作台
          </button>
          <div className="text-sm font-bold text-gray-500 uppercase tracking-widest bg-white px-3 py-1 rounded-full shadow-sm border border-gray-200">
             受测患者: <span className="text-[#1A365D]">{patientName}</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm mb-8 flex items-center gap-4">
           <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner shrink-0">
             <Gamepad2 size={32} />
           </div>
           <div>
             <h2 className="text-2xl font-bold text-gray-900 tracking-tight">训练中心</h2>
             <p className="text-gray-500 font-medium mt-1">为患者 {patientName} 选择一个游戏化的认知功能康复训练模块。</p>
           </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          <button 
            onClick={() => onSelectGame('REHAB')} 
            className="group bg-white hover:bg-gray-50 border border-gray-200 rounded-3xl p-8 text-center transition-all relative overflow-hidden shadow-sm hover:shadow-md border-t-8 border-t-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200"
          >
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] group-hover:scale-110 transition-transform pointer-events-none">
              <Gamepad2 size={160} className="text-gray-900" />
            </div>
            
            <div className="w-20 h-20 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner group-hover:bg-orange-100 transition-colors">
               <Gamepad2 size={40} />
            </div>
            
            <h3 className="font-bold text-xl text-gray-900 mb-3 tracking-tight">康复游戏</h3>
            <p className="text-gray-500 text-sm font-medium leading-relaxed px-4">
              游戏化的专注力与冲动控制训练。
            </p>
          </button>

          <button 
            onClick={() => onSelectGame('PENGUIN')} 
            className="group bg-white hover:bg-sky-50 border border-gray-200 rounded-3xl p-8 text-center transition-all relative overflow-hidden shadow-sm hover:shadow-md border-t-8 border-t-[#38BDF8] focus:outline-none focus:ring-2 focus:ring-sky-200"
          >
            <div className="absolute inset-0 flex items-center justify-center opacity-10 group-hover:scale-110 transition-transform pointer-events-none text-sky-200">
              <span className="text-[160px] leading-none">🐧</span>
            </div>
            
            <div className="w-20 h-20 bg-sky-100 text-sky-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner group-hover:bg-sky-200 transition-colors">
               <span className="text-[40px] leading-none">🐧</span>
            </div>
            
            <h3 className="font-bold text-xl text-gray-900 mb-3 tracking-tight">企鹅探险家</h3>
            <p className="text-gray-500 text-sm font-medium leading-relaxed px-4">
              冰上抑制控制 (No-Go) 康复训练任务。
            </p>
          </button>

          <button 
            onClick={() => onSelectGame('NEURON')} 
            className="group bg-white hover:bg-cyan-50 border border-gray-200 rounded-3xl p-8 text-center transition-all relative overflow-hidden shadow-sm hover:shadow-md border-t-8 border-t-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-200"
          >
            <div className="absolute inset-0 flex items-center justify-center opacity-10 group-hover:scale-110 transition-transform pointer-events-none text-cyan-200">
              <span className="text-[160px] leading-none">🧠</span>
            </div>
            
            <div className="w-20 h-20 bg-cyan-100 text-cyan-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner group-hover:bg-cyan-200 transition-colors">
               <span className="text-[40px] leading-none">🧠</span>
            </div>
            
            <h3 className="font-bold text-xl text-gray-900 mb-3 tracking-tight">神经元狂热</h3>
            <p className="text-gray-500 text-sm font-medium leading-relaxed px-4">
              聚焦注意力与视觉扫描康复训练。
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
