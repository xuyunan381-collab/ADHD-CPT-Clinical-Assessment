import React, { useState } from 'react';
import { Patient, CPTTestResult } from '../types';
import { BrainCircuit, Loader2, X, ChevronRight, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import Markdown from 'react-markdown';
import { generateClinicalReport, SubjectiveData, ObjectiveData } from '../lib/clinicalEngine';

interface AiReportGeneratorProps {
  patient: Patient;
  results: CPTTestResult[];
  scaleResults: any[];
  onClose: () => void;
}

export function AiReportGenerator({ patient, results, scaleResults, onClose }: AiReportGeneratorProps) {
  const [report, setReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [symptomsOnsetBeforeAge12, setSymptomsOnsetBeforeAge12] = useState(true);
  const [multiSettingImpairment, setMultiSettingImpairment] = useState(true);

  const handleGenerate = () => {
    setLoading(true);
    setError(null);

    try {
      // Find the most recent non-practice CPT
      const latestCpt = [...results].filter(r => !r.isPracticeMode).sort((a, b) => b.timestamp - a.timestamp)[0];
      const recentScales = [...scaleResults].sort((a, b) => b.timestamp - a.timestamp).slice(0, 3); // top 3 recent

      const patientAge = new Date().getFullYear() - new Date(patient.dob).getFullYear();

      // Simulate a small delay for UX purposes
      setTimeout(() => {
        const subjectiveList: SubjectiveData[] = recentScales.map(s => {
          let scaleType = s.scaleName.split(' ')[0].toUpperCase();
          if (scaleType.includes('SNAP') || s.scaleName.includes('SNAP')) scaleType = 'SNAP-IV';
          else if (!['ASRS', 'VANDERBILT', 'SNAP-IV', 'CAARS', 'WURS', 'BRIEF'].includes(scaleType)) {
             scaleType = 'OTHER';
          }
          return {
            scaleType: scaleType as any,
            score: s.totalScore || 0,
            isAbnormal: s.interpretation && (s.interpretation.includes('Elevation') || s.interpretation.includes('Symptomatic') || s.interpretation.includes('Significant') || s.interpretation.includes('升高') || s.interpretation.includes('筛查阳性') || s.interpretation.includes('异常'))
          }
        });

        const objective: ObjectiveData | null = latestCpt ? {
          fsaqScore: latestCpt.scores.fsaq || 100,
          fsrcqScore: latestCpt.scores.fsrcq || 100,
          fsaqIsAbnormal: (latestCpt.scores.fsaq || 100) < 85,
          fsrcqIsAbnormal: (latestCpt.scores.fsrcq || 100) < 85,
        } : null;

        const reportObj = generateClinicalReport(
          { age: patientAge, symptomsOnsetBeforeAge12, multiSettingImpairment },
          subjectiveList,
          objective
        );

        setReport(reportObj.reportText);
        setLoading(false);
      }, 1500);
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || '本地报告生成引擎发生错误。');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-4xl w-full max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-5 bg-[#1A365D] text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-xl text-blue-200">
              <BrainCircuit size={24} />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">AI 临床综合评估 (离线引擎)</h2>
              <p className="text-[11px] text-blue-200 font-bold uppercase tracking-widest mt-0.5">本地临床心理决策支持系统</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-gray-50 p-8">
          {!report && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
              <BrainCircuit size={64} className="text-[#1A365D]/20 mb-6" />
              <h3 className="text-xl font-black text-gray-900 mb-2">初始化 AI 临床评估</h3>
              <p className="text-sm text-gray-500 mb-8 leading-relaxed font-medium">
                我们的本地决策支持引擎将快速对最新的 IVA-2 CPT 客观测试结果与任何可用的主观评定量表进行交叉验证，并根据 DSM-5 标准自动生成一份全面的临床评估报告，整个过程无需网络连接。
              </p>
              
              <div className="w-full bg-white border border-gray-200 rounded-2xl p-5 mb-8 text-left shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4 border-b border-gray-100 pb-2">包含的数据集</h4>
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-3">
                    <CheckCircle size={16} className={results.some(r => !r.isPracticeMode) ? "text-green-500" : "text-gray-300"} />
                    <span className="text-sm font-bold text-gray-700">CPT 客观测试数据</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {scaleResults.length > 0 ? (
                       <CheckCircle size={16} className="text-green-500" />
                    ) : (
                       <AlertTriangle size={16} className="text-amber-500" />
                    )}
                    <span className="text-sm font-bold text-gray-700">临床自评量表 (找到 {scaleResults.length} 个)</span>
                  </div>
                </div>

                <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4 border-b border-gray-100 pb-2">DSM-5-TR 前置诊断条件</h4>
                <div className="space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" className="mt-1 w-4 h-4 text-[#1A365D] rounded focus:ring-[#1A365D]" checked={symptomsOnsetBeforeAge12} onChange={(e) => setSymptomsOnsetBeforeAge12(e.target.checked)} />
                    <span className="text-sm font-bold text-gray-700">相关行为症状显现于 12 岁以前</span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" className="mt-1 w-4 h-4 text-[#1A365D] rounded focus:ring-[#1A365D]" checked={multiSettingImpairment} onChange={(e) => setMultiSettingImpairment(e.target.checked)} />
                    <span className="text-sm font-bold text-gray-700">社会功能损害存在于 2 个或以上场景 (如：家庭、学校、工作场所)</span>
                  </label>
                </div>
              </div>

              <button 
                onClick={handleGenerate}
                className="w-full py-4 bg-[#1A365D] hover:bg-blue-900 text-white rounded-xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95"
              >
                综合生成评估报告 <ChevronRight size={18} />
              </button>
            </div>
          )}

          {loading && (
            <div className="h-full flex flex-col items-center justify-center space-y-6">
              <div className="relative">
                <div className="w-24 h-24 border-4 border-gray-200 rounded-full"></div>
                <div className="w-24 h-24 border-4 border-[#1A365D] rounded-full border-t-transparent animate-spin absolute inset-0"></div>
                <BrainCircuit size={32} className="text-[#1A365D] absolute inset-0 m-auto animate-pulse" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-black text-gray-900">正在综合分析临床数据...</h3>
                <p className="text-xs text-gray-500 font-mono mt-2 animate-pulse">正在跨通道运行交叉验证分析逻辑</p>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 p-6 rounded-2xl flex flex-col items-center justify-center text-center">
              <AlertTriangle size={32} className="text-red-500 mb-4" />
              <h3 className="text-red-900 font-black mb-2">生成失败</h3>
              <p className="text-sm text-red-700 font-medium font-mono">{error}</p>
              <button 
                onClick={() => setError(null)}
                className="mt-6 px-6 py-2 bg-white text-red-600 border border-red-200 rounded-lg text-sm font-bold hover:bg-red-50 transition-colors"
              >
                重新尝试
              </button>
            </div>
          )}

          {report && !loading && (
             <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
               <div className="p-6 border-b border-gray-100 bg-[#F8F9FA] flex justify-between items-center">
                 <div className="flex items-center gap-3">
                   <FileText className="text-[#2B6CB0]" size={20} />
                   <h3 className="font-black text-gray-900">已生成的临床评估诊断意见</h3>
                 </div>
                 <div className="flex gap-2">
                   <button onClick={() => window.print()} className="px-4 py-2 bg-white border border-gray-200 text-gray-700 font-bold text-xs rounded-lg hover:bg-gray-50 transition-colors">
                     打印报告
                   </button>
                 </div>
               </div>
               <div className="p-8 prose prose-blue prose-sm max-w-none prose-headings:font-black prose-headings:tracking-tight prose-a:text-blue-600 marker:text-blue-500 markdown-body">
                 <Markdown>{report}</Markdown>
               </div>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
