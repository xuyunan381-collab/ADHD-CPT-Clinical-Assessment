import React, { useState } from 'react';
import { Patient, User, CPTTestResult } from '../types';
import { Search, Plus, UserCircle, Activity, ClipboardList, Play, Upload, Gamepad2, FileText, Trash2, Edit2, AlertTriangle, CheckCircle, ShieldCheck, ChevronLeft, Printer, X, BrainCircuit } from 'lucide-react';
import { LocalDB } from '../lib/db';
import { CLINICAL_SCALES } from '../data/clinicalScales';
import { AiReportGenerator } from './AiReportGenerator';

interface PatientDetailProps {
  patient: Patient;
  results: CPTTestResult[];
  scaleResults: any[];
  user: User;
  onEdit: () => void;
  onDelete: () => void;
  onLaunchTest: (testType: 'CPT' | 'PRACTICE' | 'SCALE' | 'REHAB' | 'PENGUIN' | 'NEURON' | 'TRAINING_CENTER') => void;
  onViewReport: (id: string) => void;
  onBack: () => void;
}

export const PatientDetailView = React.memo(function PatientDetailView({ patient, results, scaleResults, user, onEdit, onDelete, onLaunchTest, onViewReport, onBack }: PatientDetailProps) {
  const [selectedScaleResult, setSelectedScaleResult] = useState<any | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState(patient.name);
  const [editMrn, setEditMrn] = useState(patient.mrn);
  const [editGender, setEditGender] = useState<'M' | 'F' | 'O'>(patient.gender);
  const [editDob, setEditDob] = useState(patient.dob);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    LocalDB.createRequest({
      type: 'EDIT_PATIENT',
      requestedBy: user.id,
      targetPatientId: patient.id,
      patientData: {
        mrn: editMrn,
        name: editName,
        gender: editGender,
        dob: editDob,
        assignedDoctorId: patient.assignedDoctorId || user.id
      }
    });
    setAlertMessage('临床覆盖申请已发送。管理员将审核此档案修改。');
    setTimeout(() => {
      setShowEditModal(false);
      setAlertMessage(null);
    }, 2800);
  };

  const handleGenerateMockData = () => {
    const confirmGenerate = window.confirm(`是否为 ${patient.name} 生成 5 份模拟评估报告？`);
    if (!confirmGenerate) return;

    for (let i = 0; i < 5; i++) {
      const isPractice = Math.random() < 0.2; // 20% practice chance
      const randStage = () => ({
        hits: Math.floor(Math.random() * 20) + 10,
        misses: Math.floor(Math.random() * 5),
        falseAlarms: Math.floor(Math.random() * 10),
        correctRejections: Math.floor(Math.random() * 20) + 20,
        reactionTimes: Array.from({length: 15}, () => Math.floor(Math.random() * 300) + 300)
      });
      
      LocalDB.saveResult(user.id, {
        patientId: patient.id,
        doctorId: user.id,
        timestamp: Date.now() - Math.floor(Math.random() * 31536000000), // Random time within the last year
        isPracticeMode: isPractice,
        warmup: randStage(),
        highDemand: randStage(),
        lowDemand: randStage(),
        cooldown: randStage(),
        scores: {
          dPrime: Math.random() * 4,
          beta: Math.random() * 2,
          fsaq: Math.floor(Math.random() * 40) + 60,
          aaq: Math.floor(Math.random() * 40) + 60,
          vaq: Math.floor(Math.random() * 40) + 60,
          fsrcq: Math.floor(Math.random() * 40) + 60,
          arcq: Math.floor(Math.random() * 40) + 60,
          vrcq: Math.floor(Math.random() * 40) + 60,
          prudence: Math.floor(Math.random() * 40) + 60,
          vigilance: Math.floor(Math.random() * 40) + 60,
          consistency: Math.floor(Math.random() * 40) + 60,
          stamina: Math.floor(Math.random() * 40) + 60,
          focus: Math.floor(Math.random() * 40) + 60,
          speed: Math.floor(Math.random() * 40) + 60,
        },
        diagnosisSuggestion: Math.random() < 0.3 ? '可能为 ADHD-I (注意缺陷为主型)' : '正常范围',
        validityWarning: Math.random() < 0.1 ? '警告：检测到过度漏报' : null,
      });
    }
    
    window.location.reload();
  };

  if (selectedScaleResult) {
    const scaleDef = Object.values(CLINICAL_SCALES).find(s => s.name === selectedScaleResult.scaleName);
    return (
      <div className="flex-1 flex flex-col h-full bg-[#F8F9FA] p-8 overflow-hidden">
        <div className="mb-6 flex justify-between items-center bg-white border border-gray-200 shadow-sm rounded-2xl p-4">
          <button 
            onClick={() => setSelectedScaleResult(null)} 
            className="flex items-center gap-1.5 text-gray-500 hover:text-[#1A365D] font-bold text-xs uppercase tracking-wider transition-colors"
          >
            <ChevronLeft size={16} /> 返回患者档案
          </button>
          
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 font-mono">ID: {selectedScaleResult.id ? selectedScaleResult.id.slice(0, 8) : 'TEMP'}</span>
            <button 
              onClick={() => window.print()} 
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
            >
              <Printer size={14} /> 打印报告
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          {/* Main clinical info block */}
          <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
            <div className="flex justify-between items-start border-b border-gray-100 pb-6 mb-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1A365D] bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                  评估量表分析结果
                </span>
                <h1 className="text-2xl font-black text-gray-900 mt-3 flex items-center gap-2">
                  <ClipboardList className="text-[#1A365D]" size={26} />
                  {selectedScaleResult.scaleName} 临床测评报告
                </h1>
                <p className="text-gray-500 text-xs font-mono font-bold uppercase mt-1">
                  患者: {patient.name} • 完成时间: {new Date(selectedScaleResult.timestamp).toLocaleString()}
                </p>
              </div>
              
              <div className="text-right">
                <div className="text-[10px] text-gray-400 font-mono font-bold uppercase tracking-widest">总分</div>
                <div className="text-5xl font-black text-[#1A365D] tracking-tight">{selectedScaleResult.totalScore}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-50 col-span-2">
                <h3 className="font-bold text-xs text-blue-900 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <ShieldCheck size={16} /> 临床评估与建议
                </h3>
                <p className="text-gray-800 text-sm font-medium leading-relaxed bg-white border border-blue-100/50 rounded-xl p-4 shadow-sm font-sans">
                  {selectedScaleResult.interpretation || "测评已顺利完成评分。"}
                </p>
              </div>

              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                <h3 className="font-bold text-xs text-gray-700 uppercase tracking-widest mb-4">子量表得分</h3>
                {selectedScaleResult.subScores && Object.keys(selectedScaleResult.subScores).length > 0 ? (
                  <div className="space-y-2">
                    {Object.entries(selectedScaleResult.subScores).map(([name, score]) => (
                      <div key={name} className="flex justify-between items-center bg-white p-3 rounded-xl border border-gray-100 shadow-xs">
                        <span className="text-xs font-bold text-gray-600 truncate mr-2">{name}</span>
                        <span className="text-xs font-black text-[#1A365D]">{score as number}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-xs text-gray-400 font-mono p-4 bg-white rounded-xl border border-dashed border-gray-200">无可用子量表数据</div>
                )}
              </div>
            </div>
          </div>

          {/* Itemized Responses block */}
          <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
            <h3 className="text-lg font-black text-gray-900 border-b border-gray-100 pb-4 mb-6 flex items-center gap-2">
              <ClipboardList size={20} className="text-[#1A365D]" /> 各题回答明细
            </h3>
            {scaleDef ? (
              <div className="space-y-4">
                {scaleDef.questions.map((q, idx) => {
                  const val = selectedScaleResult.responses[idx];
                  return (
                    <div key={idx} className="p-4 rounded-xl border border-gray-50 hover:bg-gray-50 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex-1">
                        <span className="text-xs font-bold text-gray-400 mr-2">Q{idx + 1}</span>
                        <span className="text-sm text-gray-800 font-medium">{q}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        {scaleDef.options.map((opt, optVal) => (
                          <span 
                            key={optVal} 
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all select-none ${
                              val === optVal 
                                ? 'bg-[#1A365D] text-white border-[#1A365D] shadow-sm font-black' 
                                : 'bg-gray-50 text-gray-400 border-gray-100 opacity-60'
                            }`}
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center p-8 text-neutral-400 font-mono text-xs font-bold uppercase tracking-widest bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                未在量表库中找到题目定义。
              </div>
            )}
          </div>

          <div className="flex justify-center pt-4">
            <button 
              onClick={() => setSelectedScaleResult(null)} 
              className="px-12 py-4 bg-[#1A365D] hover:bg-blue-900 text-white font-black text-sm rounded-xl shadow-xl transition-all flex items-center gap-2"
            >
              <ChevronLeft size={16} /> 返回患者档案
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-gray-50">
        <div className="p-8 pb-1 shrink-0">
          <button onClick={onBack} className="flex items-center gap-1.5 text-xs font-bold text-[#1A365D] hover:text-blue-950 transition-colors mb-3">
             <ChevronLeft size={16} /> 返回患者登记表
          </button>
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-blue-50 text-blue-700 rounded-2xl flex flex-col items-center justify-center border border-blue-100 shrink-0">
                  <span className="text-[10px] font-bold uppercase tracking-widest">病历号</span>
                  <span className="font-black tracking-tight">{patient.mrn}</span>
                </div>
                <div>
                  <h2 className="text-3xl font-black text-gray-900 leading-tight mb-1">{patient.name}</h2>
                  <p className="text-sm text-gray-600 font-medium font-mono uppercase tracking-widest">{patient.gender === 'M' ? '男' : patient.gender === 'F' ? '女' : '其他'} • {(new Date().getFullYear() - new Date(patient.dob).getFullYear())} 岁 • 基础心率: 72bpm</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={handleGenerateMockData} className="px-5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-2"><Activity size={14}/> 填充模拟数据</button>
                <button onClick={() => setShowEditModal(true)} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-2"><Edit2 size={14}/> 编辑档案</button>
                <button onClick={onDelete} className="px-5 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-2"><Trash2 size={14}/> 申请删除</button>
              </div>
          </div>
        </div>

        {/* History */}
        <div className="px-8 pb-8 flex-1 overflow-hidden flex flex-col">
          <div className="bg-white border border-gray-200 rounded-2xl flex-1 overflow-hidden flex flex-col shadow-sm">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-[#F8F9FA] shrink-0">
               <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2"><FileText size={16}/> 历史评估记录 ({results.length + scaleResults.length})</h3>
               <button 
                 onClick={() => setShowAiModal(true)}
                 className="px-4 py-2 bg-[#2B6CB0] hover:bg-[#1A365D] text-white text-xs font-bold rounded-lg shadow-md transition-colors flex items-center gap-2"
                 title="通过跨模态 AI 生成综合性临床评估报告"
               >
                 <BrainCircuit size={14} /> AI 临床综合报告
               </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {(results.length === 0 && scaleResults.length === 0) ? (
                  <div className="text-center text-gray-400 font-mono text-xs font-bold uppercase tracking-widest pt-12">该患者尚无评估记录。</div>
                ) : (
                  [...results, ...scaleResults].sort((a,b)=>b.timestamp - a.timestamp).map(res => (
                    'scaleName' in res ? (
                        <div key={res.id} className="bg-white border border-gray-100 rounded-xl p-5 flex justify-between items-center shadow-sm hover:border-purple-200 transition-colors">
                        <div>
                            <div className="font-bold text-sm text-purple-900 mb-1 flex items-center gap-2">
                                <ClipboardList size={16} className="text-purple-500"/> {res.scaleName}
                            </div>
                            <div className="text-xs text-gray-500 font-mono font-medium">日期: {new Date(res.timestamp).toLocaleString()} • 得分: {res.totalScore}</div>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-[10px] px-3 py-1 bg-gray-100 text-gray-700 rounded-full font-bold uppercase tracking-widest border border-gray-200">
                                {res.interpretation ? (res.interpretation.includes('Positive') || res.interpretation.includes('阳性') ? '异常/提示风险' : '正常范围') : '已完成'}
                            </span>
                            <button onClick={() => setSelectedScaleResult(res)} className="px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold rounded-lg border border-purple-100 transition-colors">
                            详情
                            </button>
                        </div>
                        </div>
                    ) : (
                        <div key={res.id} className="bg-white border border-gray-100 rounded-xl p-5 flex justify-between items-center shadow-sm hover:border-blue-200 transition-colors">
                        <div>
                            <div className="font-bold text-sm text-[#1A365D] mb-1 flex items-center gap-2">
                                <Activity size={16} className={res.isPracticeMode ? "text-green-500" : "text-blue-500"}/>
                                {res.isPracticeMode ? '练习模式' : 'IVA-2 CPT 完整评估'}
                            </div>
                            <div className="text-xs text-gray-500 font-mono font-medium">日期: {new Date(res.timestamp).toLocaleString()} • 评估 ID: {res.id.split('-')[0]}</div>
                        </div>
                        <div className="flex items-center gap-4">
                            {res.validityWarning && (
                                <span className="text-[10px] px-2 py-1 bg-red-50 text-red-600 border border-red-200 rounded font-bold uppercase tracking-widest flex items-center gap-1"><AlertTriangle size={12}/> 警告</span>
                            )}
                            <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-widest border flex items-center gap-1 ${res.diagnosisSuggestion === 'NORMAL' || res.diagnosisSuggestion === '正常范围' ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]' : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'}`}>
                            {res.diagnosisSuggestion === 'NORMAL' || res.diagnosisSuggestion === '正常范围' ? <CheckCircle size={12}/> : null}
                            {res.diagnosisSuggestion.replace('POSSIBLE ', '').replace('可能为 ', '')}
                            </span>
                            <button onClick={() => onViewReport(res.id)} className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-100 transition-colors">
                                查看报告
                            </button>
                        </div>
                        </div>
                    )
                  ))
                )}
            </div>
          </div>
        </div>

        {showEditModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full border border-gray-100 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-6 bg-[#1A365D] text-white flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2.5">
                  <Edit2 size={20} className="text-blue-300" />
                  <div>
                    <h3 className="font-black text-lg">修改临床档案</h3>
                    <p className="text-[11px] text-blue-200 font-bold uppercase tracking-widest">医学覆盖授权流程</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowEditModal(false)}
                  className="p-1.5 hover:bg-white/10 rounded-lg text-white/85 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                {alertMessage ? (
                  <div className="p-4 rounded-xl border border-green-200 bg-green-50 text-green-800 text-xs font-medium flex items-center gap-2 animate-bounce">
                    <CheckCircle className="text-green-600 shrink-0" size={16} />
                    <span>{alertMessage}</span>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">病历号 (MRN)</label>
                      <input 
                        required 
                        type="text" 
                        value={editMrn} 
                        onChange={e => setEditMrn(e.target.value)} 
                        className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">患者姓名</label>
                      <input 
                        required 
                        type="text" 
                        value={editName} 
                        onChange={e => setEditName(e.target.value)} 
                        className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">生理性别</label>
                        <select 
                          value={editGender} 
                          onChange={e => setEditGender(e.target.value as any)} 
                          className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all"
                        >
                          <option value="M">男</option>
                          <option value="F">女</option>
                          <option value="O">其他</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">出生日期</label>
                        <input 
                          required 
                          type="date" 
                          value={editDob} 
                          onChange={e => setEditDob(e.target.value)} 
                          className="w-full bg-slate-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all"
                        />
                      </div>
                    </div>

                    <div className="bg-stone-50 border border-stone-200 p-4 rounded-xl text-[11px] text-stone-500 leading-relaxed mt-4">
                      <p className="font-bold text-stone-700 mb-0.5 uppercase tracking-wider flex items-center gap-1">
                        <AlertTriangle size={12} className="text-amber-500" /> 临床记录审计提示
                      </p>
                      对当前受测者进行临床档案修改将触发正式的数字覆盖申请。超级管理员必须核验修改签名以保障研究合规性。
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button 
                        type="button" 
                        onClick={() => setShowEditModal(false)}
                        className="flex-1 bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 rounded-xl text-xs font-bold transition-colors"
                      >
                        取消
                      </button>
                      <button 
                        type="submit" 
                        className="flex-1 bg-[#1A365D] hover:bg-[#122744] text-white py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-md"
                      >
                        提交申请
                      </button>
                    </div>
                  </>
                )}
              </form>
            </div>
          </div>
        )}

        {showAiModal && (
          <AiReportGenerator
            patient={patient}
            results={results}
            scaleResults={scaleResults}
            onClose={() => setShowAiModal(false)}
          />
        )}
    </div>
  );
});
