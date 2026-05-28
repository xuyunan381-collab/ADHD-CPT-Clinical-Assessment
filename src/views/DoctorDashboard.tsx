import React, { useState, useEffect, Suspense, lazy } from 'react';
import { LocalDB } from '../lib/db';
import { User, Patient, CPTTestResult } from '../types';
import { Users, Activity, LayoutDashboard, ChevronLeft, ClipboardList, Play, Gamepad2 } from 'lucide-react';

const TestEngine = lazy(() => import('./TestEngine'));
const ReportView = lazy(() => import('./ReportView'));
const RehabGame = lazy(() => import('./RehabGame'));
const PenguinExplorerGame = lazy(() => import('./PenguinExplorerGame'));
const TrainingCenter = lazy(() => import('./TrainingCenter'));
const NeuronMadnessGame = lazy(() => import('./NeuronMadnessGame'));
const ScaleManager = lazy(() => import('./ScaleManager'));
const CohortAnalytics = lazy(() => import('../components/CohortAnalytics'));
const PatientRegistry = lazy(() => import('../components/PatientRegistryView'));
const PatientDetailView = lazy(() => import('../components/PatientDetailView').then(module => ({ default: module.PatientDetailView })));

const LoadingModule = () => (
  <div className="flex-1 flex items-center justify-center bg-[#F8F9FA] min-h-[400px]">
    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
  </div>
);

interface DoctorDashboardProps {
  user: User;
}

type GlobalTab = 'OVERVIEW' | 'REGISTRY';

export default function DoctorDashboard({ user }: DoctorDashboardProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [allResults, setAllResults] = useState<any[]>([]);
  
  const [globalTab, setGlobalTab] = useState<GlobalTab>('OVERVIEW');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientResults, setPatientResults] = useState<CPTTestResult[]>([]);
  const [patientScaleResults, setPatientScaleResults] = useState<any[]>([]);

  // Modals / Overlays
  const [activeTest, setActiveTest] = useState<'NONE' | 'CPT' | 'PRACTICE' | 'SCALE' | 'REHAB' | 'PENGUIN' | 'NEURON' | 'TRAINING_CENTER'>('NONE');
  const [activeReportId, setActiveReportId] = useState<string | null>(null);

  const fetchGlobalData = () => {
    const pts = LocalDB.getPatients();
    setPatients(pts);
    let all: any[] = [];
    pts.forEach(p => {
        all = [...all, ...LocalDB.getResults(p.id), ...LocalDB.getScaleResults(p.id)];
    });
    setAllResults(all);
  };

  useEffect(() => {
    fetchGlobalData();
  }, [activeTest, activeReportId]);

  useEffect(() => {
    if (selectedPatient) {
      setPatientResults(LocalDB.getResults(selectedPatient.id));
      setPatientScaleResults(LocalDB.getScaleResults(selectedPatient.id));
    }
  }, [selectedPatient, activeTest]);

  const handleDeletePatient = () => {
    if (!selectedPatient) return;
    const confirmDelete = window.confirm(`您确定要申请删除患者 ${selectedPatient.name} 的档案吗？`);
    if (confirmDelete) {
      LocalDB.createRequest({
        type: 'DELETE_PATIENT',
        requestedBy: user.id,
        targetPatientId: selectedPatient.id
      });
      alert('删除申请已发送。');
      setSelectedPatient(null);
    }
  };

  return (
    <div className="flex h-full w-full bg-white">
      {/* Sidebar Navigation */}
      <div className="sidebar-print-hide w-[280px] bg-[#111827] text-white flex flex-col shrink-0">
        <div className="p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400 mb-6 font-sans">工作台</h2>
            <nav className="space-y-2">
                <button 
                    onClick={() => {setGlobalTab('OVERVIEW'); setSelectedPatient(null);}} 
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${globalTab === 'OVERVIEW' && !selectedPatient ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                >
                    <LayoutDashboard size={18} />
                    人群分析
                </button>
                <button 
                    onClick={() => {setGlobalTab('REGISTRY'); setSelectedPatient(null);}} 
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${globalTab === 'REGISTRY' && !selectedPatient ? 'bg-blue-600 text-white shadow-md' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                >
                    <Users size={18} />
                    患者登记
                </button>
            </nav>
        </div>
        
        <div className="px-6 mt-2">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3 border-t border-white/10 pt-6">评估中心</h2>
            <nav className="space-y-2">
                <button 
                    onClick={() => { if(selectedPatient) setActiveTest('SCALE'); else alert('请先从患者登记表中选择一名患者。');}} 
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${!selectedPatient ? 'opacity-50 cursor-not-allowed text-gray-500' : 'text-gray-400 hover:bg-white/5 hover:text-purple-400'}`}
                >
                    <ClipboardList size={18} />
                    评估量表
                </button>
                <button 
                    onClick={() => { if(selectedPatient) setActiveTest('PRACTICE'); else alert('请先从患者登记表中选择一名患者。');}} 
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${!selectedPatient ? 'opacity-50 cursor-not-allowed text-gray-500' : 'text-gray-400 hover:bg-white/5 hover:text-[#38A169]'}`}
                >
                    <Play size={18} />
                    练习模式
                </button>
                <button 
                    onClick={() => { if(selectedPatient) setActiveTest('CPT'); else alert('请先从患者登记表中选择一名患者。');}} 
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${!selectedPatient ? 'opacity-50 cursor-not-allowed text-gray-500' : 'text-gray-400 hover:bg-white/5 hover:text-blue-400'}`}
                >
                    <Activity size={18} />
                    完整 CPT 测试
                </button>
                <button 
                    onClick={() => { if(selectedPatient) setActiveTest('TRAINING_CENTER'); else alert('请先从患者登记表中选择一名患者。');}} 
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${!selectedPatient ? 'opacity-50 cursor-not-allowed text-gray-500' : 'text-gray-400 hover:bg-white/5 hover:text-orange-400'}`}
                >
                    <Gamepad2 size={18} />
                    训练中心
                </button>
            </nav>
        </div>

        <div className="flex-1"></div>
        
        <div className="p-6 border-t border-white/5 bg-gray-950/30">
          <div className="flex items-center justify-between text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2.5">
            <span>临床服务器连接</span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
          </div>
          <div className="bg-white/5 border border-white/5 p-3 rounded-xl">
            <div className="text-xs font-bold text-white/95">医院数据库</div>
            <div className="text-[10px] text-gray-400 font-mono mt-1 font-bold uppercase tracking-wider flex items-center gap-1">
              <span className="text-green-400">●</span> 同步链接已启用
            </div>
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col h-full min-w-0 bg-[#F8F9FA]">
        {/* Persistent Candidate Information Banner */}
        {selectedPatient && activeTest !== 'NONE' && (
          <div className="bg-[#111827] border-b border-white/10 px-6 py-3.5 shrink-0 flex flex-col sm:flex-row items-start sm:items-center justify-between shadow-md z-30 font-sans">
            <div className="flex items-center gap-3">
              <div className="bg-[#2B6CB0]/20 border border-[#2B6CB0]/30 text-[#2B6CB0] p-2 rounded-xl flex items-center justify-center">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black tracking-widest text-[#2B6CB0] uppercase">
                    当前活动受测患者 (Active Subject)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                  <span className="text-base font-black text-white tracking-tight">
                    {selectedPatient.name}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-blue-200 bg-white/10 border border-white/5 px-2 py-0.5 rounded-md uppercase tracking-wider">
                    病历号 (MRN/ID): {selectedPatient.mrn}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">
                    ({selectedPatient.gender === 'M' ? '男' : selectedPatient.gender === 'F' ? '女' : '其他'} • {new Date().getFullYear() - new Date(selectedPatient.dob).getFullYear()}岁)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-3 sm:mt-0 bg-white/5 border border-white/10 rounded-xl px-4 py-2 shrink-0">
              <div className="text-[11px] font-medium text-gray-400 font-mono">
                <span className="text-gray-500 font-bold uppercase tracking-wider">评估主治医生:</span>{' '}
                <span className="text-white font-black">{user.name}</span>
              </div>
              <div className="h-4 w-px bg-white/10"></div>
              <div className="text-[11px] font-black text-emerald-400 flex items-center gap-1.5 uppercase tracking-wide">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                身份及评估流程已核验
              </div>
            </div>
          </div>
        )}

        <Suspense fallback={<LoadingModule />}>
          {!selectedPatient && globalTab === 'OVERVIEW' && (
              <CohortAnalytics patients={patients} allResults={allResults} />
          )}
          
          {!selectedPatient && globalTab === 'REGISTRY' && (
              <PatientRegistry 
                  patients={patients} 
                  user={user} 
                  onSelectPatient={setSelectedPatient} 
                  onRefresh={fetchGlobalData}
              />
          )}

          {selectedPatient && activeTest === 'NONE' && !activeReportId && (
              <PatientDetailView 
                  patient={selectedPatient}
                  results={patientResults}
                  scaleResults={patientScaleResults}
                  user={user}
                  onEdit={() => alert('暂不支持通过内联覆盖进行编辑。请使用申请流程。')}
                  onDelete={handleDeletePatient}
                  onLaunchTest={setActiveTest}
                  onViewReport={setActiveReportId}
                  onBack={() => { setSelectedPatient(null); setGlobalTab('REGISTRY'); }}
              />
          )}

          {selectedPatient && (activeTest === 'CPT' || activeTest === 'PRACTICE') && (
              <div className="flex-1 bg-white relative">
                  <TestEngine 
                      doctorId={user.id} 
                      patientId={selectedPatient.id} 
                      mode={activeTest === 'PRACTICE' ? 'PRACTICE' : 'FULL'} 
                      onComplete={(resId) => {
                        setActiveTest('NONE');
                        setActiveReportId(resId);
                      }} 
                      onCancel={() => setActiveTest('NONE')} 
                  />
              </div>
          )}

          {selectedPatient && activeTest === 'SCALE' && (
              <div className="flex-1 overflow-auto bg-white p-4">
                  <ScaleManager 
                      patient={selectedPatient} 
                      doctorId={user.id} 
                      onBack={() => setActiveTest('NONE')}
                      onComplete={(resId) => setActiveTest('NONE')}
                  />
              </div>
          )}

          {selectedPatient && activeTest === 'TRAINING_CENTER' && (
              <div className="flex-1 overflow-auto bg-[#F8F9FA]">
                  <TrainingCenter onBack={() => setActiveTest('NONE')} onSelectGame={setActiveTest} patientName={selectedPatient.name} />
              </div>
          )}

          {selectedPatient && activeTest === 'REHAB' && (
              <div className="flex-1 bg-white relative">
                  <RehabGame onBack={() => setActiveTest('TRAINING_CENTER')} patientName={selectedPatient.name} />
              </div>
          )}

          {selectedPatient && activeTest === 'PENGUIN' && (
              <div className="flex-1 bg-white relative">
                  <PenguinExplorerGame onBack={() => setActiveTest('TRAINING_CENTER')} patientName={selectedPatient.name} />
              </div>
          )}

          {selectedPatient && activeTest === 'NEURON' && (
              <div className="flex-1 bg-white relative">
                  <NeuronMadnessGame onBack={() => setActiveTest('TRAINING_CENTER')} patientName={selectedPatient.name} />
              </div>
          )}

          {activeReportId && (
               <div className="flex-1 overflow-auto bg-[#F8F9FA] p-4">
                   <ReportView reportId={activeReportId} onBack={() => setActiveReportId(null)} />
               </div>
          )}
        </Suspense>
      </div>
    </div>
  );
}
