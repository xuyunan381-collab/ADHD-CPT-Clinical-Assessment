import React, { useState } from 'react';
import { Patient, ScaleResult } from '../types';
import { LocalDB } from '../lib/db';
import { ChevronLeft, ClipboardList, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { CLINICAL_SCALES, ScaleDefinition } from '../data/clinicalScales';

interface ScaleManagerProps {
  patient: Patient;
  doctorId: string;
  onBack: () => void;
  onComplete: (reportId: string) => void;
}

export default function ScaleManager({ patient, doctorId, onBack, onComplete }: ScaleManagerProps) {
  const [activeScaleId, setActiveScaleId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const activeScale = activeScaleId ? CLINICAL_SCALES[activeScaleId] : null;

  const handleSelectScale = (id: string) => {
    setActiveScaleId(id);
    const initialAnswers: Record<string, number> = {};
    CLINICAL_SCALES[id].questions.forEach((_, idx) => {
      initialAnswers[idx] = -1;
    });
    setAnswers(initialAnswers);
  };

  const calculateScore = (scale: ScaleDefinition, currentAnswers: Record<string, number>) => {
    const rawScores = Object.values(currentAnswers);
    const sum = rawScores.reduce((a, b) => a + (b === -1 ? 0 : b), 0);
    
    let interpretation = "评估已完成。";
    let subScores: Record<string, number> = {};

    if (scale.id === 'asrs') {
      // Specific ASRS Screener logic (Part A: 1-6)
      const partA = [0, 1, 2, 3, 4, 5].reduce((acc, idx) => {
        const val = currentAnswers[idx];
        if (idx < 3 && val >= 2) return acc + 1;
        if (idx >= 3 && val >= 3) return acc + 1;
        return acc;
      }, 0);
      interpretation = partA >= 4 ? `筛查阳性 (${partA}/6)。建议做进一步临床评估。` : "筛查阴性。";
      subScores = { screenerPartA: partA };
    } else if (scale.scoringType === 'sum') {
      interpretation = `总分: ${sum}。`;
      if (scale.thresholds) {
        const met = scale.thresholds.filter(t => sum >= t.min).pop();
        if (met) interpretation += ` ${met.interpretation}`;
      }
    } else if (scale.scoringType === 'subscales' && scale.subscales) {
      interpretation = "子量表分析: ";
      scale.subscales.forEach(sub => {
        const subSum = sub.indices.reduce((acc, idx) => acc + (currentAnswers[idx] === -1 ? 0 : currentAnswers[idx]), 0);
        const avg = subSum / sub.indices.length;
        subScores[sub.name] = parseFloat(avg.toFixed(2));
        interpretation += `${sub.name}: ${avg.toFixed(2)} ${sub.threshold && avg >= sub.threshold ? '(显著升高) ' : ''}`;
      });
    }

    return { sum, interpretation, subScores };
  };

  const handleSubmit = () => {
    if (!activeScale) return;
    if (Object.values(answers).includes(-1)) return alert("请在提交前回答所有问题。");

    const { sum, interpretation, subScores } = calculateScore(activeScale, answers);

    const resultId = LocalDB.saveScaleResult(doctorId, {
      patientId: patient.id,
      doctorId: doctorId,
      timestamp: Date.now(),
      scaleName: activeScale.name,
      totalScore: sum,
      subScores,
      responses: answers,
      interpretation
    });

    onComplete(resultId);
  };

  if (activeScale) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xl min-h-[600px] flex flex-col">
        <div className="bg-[#1A365D] text-white p-6 flex items-center justify-between shadow-lg z-10">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-3">
              <ClipboardList className="text-blue-300" /> {activeScale.name}
            </h2>
            <p className="text-blue-200 text-xs mt-1 font-mono uppercase tracking-widest">{patient.name} • {activeScale.target}评估</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setActiveScaleId(null)} className="px-4 py-2 border border-blue-400 text-blue-100 hover:bg-blue-800 rounded-lg text-xs font-bold transition-colors">
              更改量表
            </button>
            <button onClick={onBack} className="px-4 py-2 bg-red-600/30 hover:bg-red-600 border border-red-500 text-red-100 hover:text-white rounded-lg text-xs font-bold transition-colors">
              返回患者档案
            </button>
          </div>
        </div>

        <div className="flex-1 p-8 overflow-y-auto bg-gray-50/50">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white border border-blue-100 p-6 rounded-2xl shadow-sm mb-8">
              <h4 className="text-sm font-bold text-blue-900 uppercase tracking-wider mb-2">填写说明</h4>
              <p className="text-gray-600 text-sm leading-relaxed">{activeScale.instructions}</p>
            </div>

            <div className="space-y-4">
              {activeScale.questions.map((q, idx) => (
                <div key={idx} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:border-blue-200 transition-all">
                  <p className="text-gray-900 font-medium mb-5">{idx + 1}. {q}</p>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {activeScale.options.map((opt, val) => (
                      <button
                        key={val}
                        onClick={() => setAnswers(prev => ({ ...prev, [idx]: val }))}
                        className={`px-3 py-3 rounded-xl text-xs font-bold transition-all border ${
                          answers[idx] === val 
                            ? 'bg-[#1A365D] text-white border-[#1A365D] shadow-md scale-[1.02]' 
                            : 'bg-gray-50 text-gray-500 border-gray-100 hover:bg-gray-100 hover:border-gray-300'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 bg-white flex justify-between items-center sticky bottom-0 z-10 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
          <button onClick={() => setActiveScaleId(null)} className="px-5 py-3 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5">
            <ChevronLeft size={16} /> 返回选择量表
          </button>
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-gray-900 rounded-xl text-xs font-bold transition-colors">
              取消并退出
            </button>
            <button onClick={handleSubmit} className="px-8 py-3 bg-[#1A365D] text-white rounded-xl font-bold shadow-md hover:bg-blue-900 transition-all flex items-center gap-2 text-xs">
              提交并保存 <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xl min-h-[600px] flex flex-col">
      <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-[#F8F9FA]">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
            <ClipboardList className="text-[#1A365D]" /> 临床评估量表
          </h2>
          <p className="text-xs text-gray-500 font-mono font-bold uppercase tracking-widest mt-1">针对 {patient.name} 的诊断评估问卷</p>
        </div>
        <button onClick={onBack} className="p-3 border border-gray-200 hover:bg-gray-100 rounded-xl text-gray-600 transition-colors shadow-sm" title="返回工作台">
          <ChevronLeft size={24} />
        </button>
      </div>

      <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 bg-gray-50 overflow-y-auto">
        {Object.values(CLINICAL_SCALES).map(s => (
          <div 
            key={s.id} 
            onClick={() => handleSelectScale(s.id)} 
            className="group bg-white p-6 rounded-3xl border border-gray-200 hover:border-[#1A365D] hover:shadow-xl cursor-pointer transition-all flex flex-col justify-between relative overflow-hidden"
          >
            <div className="absolute right-[-20px] top-[-20px] opacity-[0.02] group-hover:scale-110 transition-transform">
              <ClipboardList size={140} className="text-[#1A365D]" />
            </div>
            
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-black text-xl text-gray-900 group-hover:text-[#1A365D] transition-colors leading-tight">{s.name}</h3>
                <span className={`text-[10px] uppercase font-black tracking-widest px-3 py-1 rounded-full border ${
                  s.target.includes('成人') || s.target.includes('Adult')
                    ? 'bg-purple-50 text-purple-700 border-purple-100' 
                    : 'bg-green-50 text-green-700 border-green-100'
                }`}>
                  {s.target}
                </span>
              </div>
              <p className="text-sm text-gray-500 font-medium leading-relaxed mb-6">{s.description}</p>
            </div>

            <div className="relative z-10 flex justify-between items-center">
              <div className="flex -space-x-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-gray-100 flex items-center justify-center text-[8px] font-bold text-gray-400">?</div>
                ))}
              </div>
              <span className="text-xs font-black text-[#1A365D] bg-blue-50 px-4 py-2 rounded-xl group-hover:bg-[#1A365D] group-hover:text-white transition-all flex items-center gap-2">
                开始评估问卷 <ArrowRight size={14} />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

