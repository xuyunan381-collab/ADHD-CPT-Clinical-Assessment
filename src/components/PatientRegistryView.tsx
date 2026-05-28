import React, { useState } from 'react';
import { User, Patient } from '../types';
import { 
  Search, 
  Plus, 
  UserPlus, 
  Upload, 
  ChevronRight, 
  RefreshCw, 
  Cloud, 
  AlertTriangle, 
  CheckCircle, 
  Database, 
  Server, 
  HelpCircle, 
  Clock, 
  X, 
  CheckCircle2, 
  Flame, 
  ArrowRightLeft 
} from 'lucide-react';
import { LocalDB } from '../lib/db';

interface PatientRegistryProps {
  patients: Patient[];
  user: User;
  onSelectPatient: (patient: Patient) => void;
  onRefresh: () => void;
}

export const PatientRegistry = React.memo(function PatientRegistry({ patients, user, onSelectPatient, onRefresh }: PatientRegistryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  
  // adding states
  const [mrn, setMrn] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'M' | 'F' | 'O'>('M');
  const [dob, setDob] = useState('');

  // Sync state managers
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncStep, setSyncStep] = useState('');
  const [syncReport, setSyncReport] = useState<{
    syncedCount: number;
    conflictCount: number;
    resolved: Array<{ patientName: string; resolution: string; timestampDiff: number }>;
  } | null>(null);

  // Simulation state
  const [selectedPatForConflict, setSelectedPatForConflict] = useState('');
  const [simulationAlert, setSimulationAlert] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  const filteredPatients = patients.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.mrn.includes(searchTerm));

  const handleAddPatient = (e: React.FormEvent) => {
    e.preventDefault();
    LocalDB.createRequest({
      type: 'ADD_PATIENT',
      requestedBy: user.id,
      patientData: {
        mrn, name, gender, dob, assignedDoctorId: user.id
      }
    });
    alert('患者登记医学覆盖申请已提交，等待管理员审核。');
    setShowAdd(false);
    setMrn(''); setName(''); setDob('');
    onRefresh();
  };

  const handleStartManualSync = async () => {
    setSyncing(true);
    setSyncProgress(5);
    setSyncStep('正在初始化安全端口连接...');
    setSyncReport(null);
    setSimulationAlert(null);

    try {
      const report = await LocalDB.syncOfflineData((progress, step) => {
        // Map steps to Chinese for sync protocol simulation
        let cnStep = step;
        if (step.includes('Initializing')) cnStep = '正在初始化安全端口连接...';
        else if (step.includes('Validating')) cnStep = '正在验证本地签名与比对数据差异...';
        else if (step.includes('Reconciling')) cnStep = '正在应用最新修改冲突合并规则...';
        else if (step.includes('Finalizing')) cnStep = '同步已完成，正在刷新数据库缓存...';
        
        setSyncProgress(progress);
        setSyncStep(cnStep);
      });
      setSyncReport(report);
      onRefresh();
    } catch (err) {
      setSyncStep('系统同步因连接错误失败。');
    } finally {
      setSyncing(false);
    }
  };

  const handleTriggerConflictSimulation = () => {
    if (!selectedPatForConflict) {
      alert('请选择要应用模拟远程修改的目标患者。');
      return;
    }
    const target = patients.find(p => p.id === selectedPatForConflict);
    if (!target) return;

    // Mutate cloud to trigger conflict
    LocalDB.createMockCloudConflict(selectedPatForConflict, `${target.name} (模拟云端修改)`);
    setSimulationAlert({
      type: 'success',
      text: `冲突模拟已就绪。已向远程医院数据库写入更新的模拟修改，本地记录将被指定为具有独立的本地差异修改。${target.name} 状态现在为“冲突”。`
    });
    onRefresh();
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FA] p-8 flex flex-col">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            临床患者登记处
          </h1>
          <p className="text-sm font-medium text-gray-500 mt-1">管理临床受测者，追踪本地缓存，并同步离线到云端的遥测数据。</p>
        </div>
        <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => {
                setShowSyncModal(true);
                setSyncReport(null);
                setSyncProgress(0);
                setSyncStep('');
                setSimulationAlert(null);
              }} 
              className="px-4 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-sm font-black flex items-center gap-2 shadow-sm transition-all active:scale-95"
            >
                <RefreshCw size={15} className="text-[#1A365D]" /> 
                手动同步状态
            </button>
            <button 
              onClick={() => setShowAdd(!showAdd)} 
              className="px-4 py-2 border border-blue-600 bg-[#1A365D] hover:bg-[#122744] text-white rounded-xl text-sm font-black flex items-center gap-2 shadow-sm transition-all active:scale-95"
            >
                <UserPlus size={16} /> 患者登记
            </button>
        </div>
      </div>

      {simulationAlert && (
        <div className="mb-6 p-4 rounded-xl border border-[#2B6CB0]/20 bg-blue-50/50 flex justify-between items-start">
          <div className="flex gap-2 text-sm text-blue-900 font-medium">
            <CheckCircle className="shrink-0 text-blue-600" size={18} />
            <span>{simulationAlert.text}</span>
          </div>
          <button onClick={() => setSimulationAlert(null)} className="text-blue-500 hover:text-blue-800">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col flex-1 min-h-0">
        <div className="p-4 border-b border-gray-100 flex gap-4 bg-gray-50/50 rounded-t-2xl items-center justify-between">
            <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input 
                    type="text" 
                    placeholder="通过病历号 (MRN) 或姓名搜索活动受测者..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-medium transition-shadow shadow-sm"
                />
            </div>
            
            <div className="text-right flex items-center gap-3">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                <Database size={12} className="text-gray-500" />
                本地缓存大小: <b className="text-gray-800">{patients.length} 条记录</b>
              </span>
            </div>
        </div>

        {showAdd && (
          <div className="p-6 border-b border-gray-100 bg-blue-50/30">
             <h3 className="text-sm font-bold text-gray-900 mb-4">登记新临床受测者</h3>
            <form onSubmit={handleAddPatient} className="flex gap-4 items-end">
              <div className="flex-1">
                 <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">病历号 (MRN/ID)</label>
                 <input required type="text" value={mrn} onChange={e=>setMrn(e.target.value)} className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#2B6CB0]" />
              </div>
              <div className="flex-[2]">
                 <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">姓名</label>
                 <input required type="text" value={name} onChange={e=>setName(e.target.value)} className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#2B6CB0]" />
              </div>
              <div className="flex-1">
                 <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">生理性别</label>
                 <select value={gender} onChange={e=>setGender(e.target.value as any)} className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#2B6CB0]">
                   <option value="M">男</option>
                   <option value="F">女</option>
                   <option value="O">其他</option>
                 </select>
              </div>
              <div className="flex-1">
                 <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">出生日期</label>
                 <input required type="date" value={dob} onChange={e=>setDob(e.target.value)} className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#2B6CB0]" />
              </div>
              <div className="flex gap-2 w-48">
                 <button type="submit" className="flex-1 bg-[#1A365D] text-white py-2 rounded-lg text-xs font-bold hover:bg-blue-900">提交</button>
                 <button type="button" onClick={()=>setShowAdd(false)} className="flex-1 bg-white border border-gray-200 text-gray-600 py-2 rounded-lg text-xs font-bold">取消</button>
              </div>
            </form>
          </div>
        )}

        <div className="flex-1 overflow-y-auto w-full">
            <table className="w-full text-left border-collapse">
                <thead className="bg-[#F8F9FA] sticky top-0 border-b border-gray-100 z-10">
                    <tr>
                        <th className="py-3 px-6 text-xs font-bold uppercase tracking-widest text-gray-400">病历号 (MRN)</th>
                        <th className="py-3 px-6 text-xs font-bold uppercase tracking-widest text-gray-400">患者姓名</th>
                        <th className="py-3 px-6 text-xs font-bold uppercase tracking-widest text-gray-400">基本信息</th>
                        <th className="py-3 px-6 text-xs font-bold uppercase tracking-widest text-gray-400">云同步状态</th>
                        <th className="py-3 px-6 text-xs font-bold uppercase tracking-widest text-gray-400">最近同步时间</th>
                        <th className="py-3 px-6 text-xs font-bold uppercase tracking-widest text-gray-400 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredPatients.map((p, i) => (
                        <tr key={p.id} onClick={() => onSelectPatient(p)} className={`group hover:bg-blue-50/50 cursor-pointer transition-colors border-b border-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                            <td className="py-4 px-6 font-mono text-sm text-[#1A365D] font-bold">{p.mrn}</td>
                            <td className="py-4 px-6 font-bold text-gray-900">{p.name}</td>
                            <td className="py-4 px-6 text-sm text-gray-600">
                                {p.gender === 'M' ? '男' : p.gender === 'F' ? '女' : '其他'} • {(new Date().getFullYear() - new Date(p.dob).getFullYear())}岁
                            </td>
                            <td className="py-4 px-6 text-sm">
                                <div className="flex items-center gap-3">
                                  {p.syncStatus === 'synced' ? (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-green-50 text-green-700 font-mono text-[10px] font-black uppercase tracking-widest border border-green-200">
                                        <Cloud size={12} className="text-green-600" /> 已同步
                                    </span>
                                  ) : p.syncStatus === 'pending' ? (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-amber-50 text-amber-700 font-mono text-[10px] font-black uppercase tracking-widest border border-amber-200 animate-pulse">
                                        <RefreshCw size={12} className="text-amber-500 animate-spin-slow" /> 待同步
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-rose-50 text-rose-700 font-mono text-[10px] font-black uppercase tracking-widest border border-rose-200">
                                        <AlertTriangle size={12} className="text-rose-500 animate-pulse" /> 冲突
                                    </span>
                                  )}

                                  <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-tight flex items-center gap-1">
                                    <Clock size={11} /> 
                                    {p.updatedAt ? new Date(p.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '初始记录'}
                                  </span>
                                </div>
                            </td>
                            <td className="py-4 px-6 text-sm" onClick={(e) => e.stopPropagation()}>
                                <div className="relative group/tooltip inline-block">
                                  <span className="cursor-help border-b border-dashed border-gray-300 font-mono text-xs font-bold text-gray-700 hover:text-[#1A365D] transition-colors flex items-center gap-1">
                                    <Cloud size={12} className="text-gray-400" />
                                    {p.syncedAt ? (
                                      (() => {
                                        const diff = Date.now() - p.syncedAt;
                                        if (diff < 1000 * 5) return '刚刚';
                                        if (diff < 1000 * 60) return `${Math.floor(diff / 1000)}秒前`;
                                        if (diff < 1000 * 60 * 60) return `${Math.floor(diff / (1000 * 60))}分钟前`;
                                        return new Date(p.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                      })()
                                    ) : (
                                      '未同步'
                                    )}
                                  </span>
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/tooltip:block bg-gray-900 border border-gray-800 text-white text-[10px] py-2 px-3 rounded-xl shadow-xl z-50 whitespace-nowrap font-mono tracking-tight text-center">
                                    <div className="font-bold text-gray-400 mb-0.5 uppercase tracking-widest text-[9px]">最近云端同步时间</div>
                                    <div className="font-black text-white">{p.syncedAt ? new Date(p.syncedAt).toLocaleString() : '从未同步'}</div>
                                    {p.syncedAt && (
                                      <div className="text-[9px] text-[#2B6CB0] font-bold mt-1 uppercase tracking-tight">时间戳: {p.syncedAt}</div>
                                    )}
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 border-r border-b border-gray-800 rotate-45"></div>
                                  </div>
                                </div>
                            </td>
                            <td className="py-4 px-6 text-right">
                                <ChevronRight className="inline-block text-gray-300 group-hover:text-blue-500 transition-colors" size={20} />
                            </td>
                        </tr>
                    ))}
                    {filteredPatients.length === 0 && (
                        <tr>
                            <td colSpan={6} className="py-12 text-center text-gray-400 font-medium bg-gray-50/50">
                                未找到符合条件的记录。
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>

      {/* MANUAL SYNC CONFIGURATION PANEL (MODAL CAPABILITIES) */}
      {showSyncModal && (
        <div className="fixed inset-0 bg-[#111827]/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-gray-100 shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
            {/* Header */}
            <div className="p-6 bg-[#1A365D] text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2.5">
                <Database size={22} className="text-blue-300" />
                <div>
                  <h3 className="font-black text-lg">医院数据遥测同步引擎</h3>
                  <p className="text-[11px] text-blue-200 font-bold uppercase tracking-widest font-sans">离线至云端数据完整性通道</p>
                </div>
              </div>
              <button 
                onClick={() => setShowSyncModal(false)}
                className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors"
                disabled={syncing}
              >
                <X size={20} />
              </button>
            </div>

            {/* Content area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Architecture Info card */}
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 text-xs text-gray-600 leading-relaxed">
                <p className="font-bold text-gray-900 mb-1 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                  <HelpCircle size={14} className="text-[#1A365D]" /> 基于时间戳的同步协议 (V4.1)
                </p>
                当医院内网或本地服务器信号中断时，患者登记文件、病历修改和临床医生的评估调整数据将在本地进行解析缓存。点击同步命令将触发高粒度重构比对，将本地数据结构与医院中心服务器同步。重构器使用标准的 <span className="font-mono font-bold text-gray-800 bg-gray-200/50 px-1 py-0.5 rounded">最新修改优先</span> 时间戳指标来清晰解决交易冲突。
              </div>

              {/* Sync Action Area */}
              <div className="border border-gray-100 rounded-2xl p-5 shadow-xs flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-blue-50 text-[#1A365D] rounded-full flex items-center justify-center mb-4 border border-blue-100">
                  <Cloud size={30} className={syncing ? 'animate-bounce text-blue-600' : ''} />
                </div>
                
                {syncing ? (
                  <div className="w-full space-y-3">
                    <p className="text-sm font-bold text-gray-800">{syncStep}</p>
                    <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <div 
                        className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${syncProgress}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-mono text-gray-400 font-black">已完成 {syncProgress}%</span>
                  </div>
                ) : (
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 mb-1">建立云端互联互通连接</h4>
                    <p className="text-xs text-gray-500 mb-4">验证记录数字签名，并将数据块与中心医院数据库同步。</p>
                    <button 
                      onClick={handleStartManualSync}
                      className="px-8 py-3 bg-[#1A365D] text-white hover:bg-blue-900 rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all active:scale-95 flex items-center gap-2 mx-auto"
                    >
                      <RefreshCw size={14} /> 启动核心同步序列
                    </button>
                  </div>
                )}
              </div>

              {/* Conflict Simulator Tool / Diagnostic Sandbox */}
              <div className="border border-dashed border-gray-300 rounded-2xl p-5 bg-stone-50/50">
                <h4 className="text-xs font-black text-gray-700 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Flame size={14} className="text-rose-500" /> 冲突管理诊断实验室
                </h4>
                <p className="text-xs text-gray-500 leading-relaxed mb-4">
                  模拟所选临床受测者的外部修改，以测试和检查基于时间戳的冲突解决机制。
                </p>
                <div className="flex flex-col sm:flex-row items-end gap-3">
                  <div className="flex-1">
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-500 mb-1">目标患者受测档案</label>
                    <select 
                      value={selectedPatForConflict} 
                      onChange={e => setSelectedPatForConflict(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium outline-none text-gray-700 focus:border-[#1A365D]"
                    >
                      <option value="">-- 选择受测患者 --</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.mrn})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button 
                    onClick={handleTriggerConflictSimulation}
                    className="whitespace-nowrap px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-[11px] font-black uppercase border border-rose-200 shrink-0 transition-colors flex items-center gap-1.5"
                  >
                    <ArrowRightLeft size={13} /> 触发冲突状态
                  </button>
                </div>
              </div>

              {/* Sync Report Result Log */}
              {syncReport && (
                <div className="bg-green-50/50 border border-green-100 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-green-800 font-bold text-xs uppercase tracking-wider border-b border-green-100/60 pb-2">
                    <CheckCircle2 size={16} className="text-green-600" /> 同步事务已完成
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="bg-white p-3 rounded-xl border border-green-100 shadow-3xs">
                      <div className="text-[10px] text-gray-400 font-bold uppercase">已同步条目</div>
                      <div className="text-2xl font-black text-[#1A365D] mt-0.5">{syncReport.syncedCount}</div>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-green-100 shadow-3xs">
                      <div className="text-[10px] text-gray-400 font-bold uppercase">已解决的冲突</div>
                      <div className="text-2xl font-black text-rose-700 mt-0.5">{syncReport.conflictCount}</div>
                    </div>
                  </div>

                  <div className="space-y-1.5 mt-4">
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-2">冲突解决审计追踪</div>
                    {syncReport.resolved.length > 0 ? (
                      <div className="max-h-[160px] overflow-y-auto space-y-1 border border-green-100/50 rounded-xl p-2 bg-white/50">
                        {syncReport.resolved.map((res, i) => (
                          <div key={i} className="text-[11px] p-2 bg-white border border-gray-100 rounded-lg flex flex-col gap-1">
                            <span className="font-bold text-gray-800">{res.patientName}</span>
                            <span className="text-gray-500 font-medium leading-relaxed">{res.resolution}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-gray-500 font-mono text-center p-3 bg-white border border-gray-100 rounded-xl">
                        未发现版本分歧差异。本地账本已与医院服务器数据核对一致。
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end shrink-0">
              <button 
                onClick={() => setShowSyncModal(false)}
                className="px-5 py-2.5 bg-gray-150 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all"
                disabled={syncing}
              >
                关闭引擎面板
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default PatientRegistry;
