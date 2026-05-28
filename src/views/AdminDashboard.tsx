import React, { useState, useEffect } from 'react';
import { LocalDB } from '../lib/db';
import { User, Role, AuditLog, ApprovalRequest, Patient, CPTTestResult } from '../types';
import { Users, FileJson, Activity, Plus, Server, CheckSquare, Check, X, FolderOpen, Trash2, Edit, Download } from 'lucide-react';

interface AdminDashboardProps {
  user: User;
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'doctors' | 'logs' | 'db' | 'approvals' | 'records'>('doctors');
  const [doctors, setDoctors] = useState<User[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [allPatients, setAllPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [patientResults, setPatientResults] = useState<CPTTestResult[]>([]);

  const [newDocUsername, setNewDocUsername] = useState('');
  const [newDocName, setNewDocName] = useState('');
  const [newDocPass, setNewDocPass] = useState('');

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = () => {
    setDoctors(LocalDB.getUsers().filter(u => u.role === Role.DOCTOR));
    setLogs(LocalDB.getLogs().slice(0, 50)); // Last 50
    setRequests(LocalDB.getRequests().filter(r => r.status === 'PENDING').sort((a,b) => b.requestedAt - a.requestedAt));
    setAllPatients(LocalDB.getPatients());
  };

  const handleSelectPatient = (id: string) => {
    if (selectedPatientId === id) {
        setSelectedPatientId(null);
        setPatientResults([]);
    } else {
        setSelectedPatientId(id);
        setPatientResults(LocalDB.getResults(id));
    }
  };

  const handleAdminDeletePatient = (id: string) => {
    const p = allPatients.find(x => x.id === id);
    const reason = window.prompt(`关键越权操作：请输入删除患者 ${p?.name} (${p?.mrn}) 的合理理由。这将级联删除其所有报告且无法撤销。\n原因：`);
    if (!reason || reason.trim() === '') return;
    LocalDB.deletePatient(user.id, id, reason);
    loadData();
    if (selectedPatientId === id) setSelectedPatientId(null);
  };

  const handleAdminDeleteResult = (id: string) => {
    const reason = window.prompt(`关键越权操作：请输入删除报告 ID ${id} 的合理理由。此操作无法撤销。\n原因：`);
    if (!reason || reason.trim() === '') return;
    LocalDB.deleteResult(user.id, id, reason);
    if (selectedPatientId) handleSelectPatient(selectedPatientId);
  };

  const handleResolveRequest = (requestId: string, action: 'APPROVED' | 'REJECTED') => {
    LocalDB.resolveRequest(user.id, requestId, action);
    loadData();
  };

  const handleAddDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    LocalDB.addUser(user.id, {
      username: newDocUsername,
      name: newDocName,
      passwordHash: newDocPass,
      role: Role.DOCTOR
    });
    setNewDocUsername('');
    setNewDocName('');
    setNewDocPass('');
    loadData();
  };

  const exportDB = async () => {
    const data = await LocalDB.exportDB();
    if (!data) return;
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iva2_backup_${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    LocalDB.logAction(user.id, 'DB_EXPORT', 'Exported local database');
    loadData();
  };

  const handleExportLogsCSV = () => {
    const allLogs = LocalDB.getLogs();
    
    // Headers matching the schema of compliance tracking
    const headers = ['Log ID', 'Timestamp (ISO)', 'Local Date Time', 'Authorized User ID', 'Action Executed', 'Event Details/Justification'];
    
    // Prepare rows safely escaping quotes and commas
    const rows = allLogs.map(log => {
      const isoString = new Date(log.timestamp).toISOString();
      const localString = new Date(log.timestamp).toLocaleString();
      const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
      
      return [
        escape(log.id),
        escape(isoString),
        escape(localString),
        escape(log.userId),
        escape(log.action),
        escape(log.details)
      ];
    });
    
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `adhd_clinical_audit_trail_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    LocalDB.logAction(user.id, 'AUDIT_EXPORT', 'Exported full compliance Audit Trail to CSV file');
    loadData();
  };

  const getDoctorName = (id: string) => doctors.find(d => d.id === id)?.name || id;

  return (
    <div className="space-y-6">
      <div className="flex gap-4 border-b border-gray-200 pb-4 overflow-x-auto">
        <button onClick={() => setActiveTab('doctors')} className={`px-4 py-2 font-bold text-sm rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap ${activeTab === 'doctors' ? 'bg-[#1A365D] text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}>
          <Users size={16} /> 临床医生管理
        </button>
        <button onClick={() => setActiveTab('records')} className={`px-4 py-2 font-bold text-sm rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap ${activeTab === 'records' ? 'bg-[#1A365D] text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}>
          <FolderOpen size={16} /> 临床患者病历
        </button>
        <button onClick={() => setActiveTab('approvals')} className={`px-4 py-2 font-bold text-sm rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap ${activeTab === 'approvals' ? 'bg-[#1A365D] text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}>
          <CheckSquare size={16} /> 数据变更审批 {requests.length > 0 && <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{requests.length}</span>}
        </button>
        <button onClick={() => setActiveTab('logs')} className={`px-4 py-2 font-bold text-sm rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap ${activeTab === 'logs' ? 'bg-[#1A365D] text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}>
          <Activity size={16} /> 审计日志
        </button>
        <button onClick={() => setActiveTab('db')} className={`px-4 py-2 font-bold text-sm rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap ${activeTab === 'db' ? 'bg-[#1A365D] text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}>
          <FileJson size={16} /> 数据库管理
        </button>
      </div>

      {activeTab === 'doctors' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 bg-white border border-gray-200 rounded-2xl shadow-sm p-6 h-fit">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900"><Plus size={18} className="text-[#2B6CB0]" /> 开通医生账户</h3>
            <form onSubmit={handleAddDoctor} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-[#1A365D] mb-1 font-bold">姓名</label>
                <input required type="text" value={newDocName} onChange={e => setNewDocName(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] outline-none transition-colors" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-[#1A365D] mb-1 font-bold">用户名</label>
                <input required type="text" value={newDocUsername} onChange={e => setNewDocUsername(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] outline-none transition-colors" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-[#1A365D] mb-1 font-bold">临时密码</label>
                <input required type="text" value={newDocPass} onChange={e => setNewDocPass(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] outline-none transition-colors" />
              </div>
              <button type="submit" className="w-full bg-[#1A365D] hover:bg-blue-900 shadow-md text-white text-sm font-bold py-2 rounded-lg transition-colors mt-2">创建账户</button>
            </form>
          </div>
          <div className="md:col-span-2">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8F9FA] border-b border-gray-200 text-gray-500 tracking-widest font-bold text-[10px] uppercase">
                  <tr>
                    <th className="px-6 py-4">姓名</th>
                    <th className="px-6 py-4">用户名</th>
                    <th className="px-6 py-4">创建时间</th>
                    <th className="px-6 py-4 text-right">状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {doctors.length === 0 ? (
                    <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500 font-mono text-xs">未开通任何医生账户</td></tr>
                  ) : doctors.map(doc => (
                    <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-900">{doc.name}</td>
                      <td className="px-6 py-4 text-gray-500 font-mono text-xs">{doc.username}</td>
                      <td className="px-6 py-4 text-gray-500 text-xs font-semibold">{new Date(doc.createdAt).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-right"><span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#E6FFFA] text-[#22543D] border border-[#C6F6D5] text-[10px] font-bold uppercase tracking-widest">活跃</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'approvals' && (
        <div className="bg-white border border-gray-200 shadow-sm rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-gray-200 bg-[#F8F9FA]">
            <h3 className="text-sm font-bold text-gray-900">待处理患者数据变更请求</h3>
          </div>
          {requests.length === 0 ? (
            <div className="p-12 text-center text-gray-500 font-mono text-sm">暂无待处理请求。</div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {requests.map(req => (
                <li key={req.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${
                        req.type === 'ADD_PATIENT' ? 'bg-green-100 text-green-700' :
                        req.type === 'DELETE_PATIENT' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {req.type === 'ADD_PATIENT' ? '新建患者' : req.type === 'DELETE_PATIENT' ? '删除患者' : req.type === 'EDIT_PATIENT' ? '编辑患者' : req.type}
                      </span>
                      <span className="text-xs text-gray-500 font-semibold">{new Date(req.requestedAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-gray-900 font-medium">申请人: <span className="font-bold">{getDoctorName(req.requestedBy)}</span></p>
                    {req.type === 'ADD_PATIENT' && req.patientData && (
                      <p className="text-xs text-gray-600 mt-1">姓名: {req.patientData.name} | 病历号 (MRN): {req.patientData.mrn} | 出生日期 (DOB): {req.patientData.dob}</p>
                    )}
                    {req.type === 'EDIT_PATIENT' && req.patientData && (
                      <p className="text-xs text-gray-600 mt-1">目标患者 ID: {req.targetPatientId} | 变更内容: {JSON.stringify(req.patientData)}</p>
                    )}
                    {req.type === 'DELETE_PATIENT' && (
                      <p className="text-xs text-gray-600 mt-1">目标患者 ID: {req.targetPatientId}</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => handleResolveRequest(req.id, 'APPROVED')} className="p-2 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg transition-colors border border-green-200">
                      <Check size={18} />
                    </button>
                    <button onClick={() => handleResolveRequest(req.id, 'REJECTED')} className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors border border-red-200">
                      <X size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'records' && (
        <div className="bg-white border border-gray-200 shadow-sm rounded-2xl overflow-hidden flex flex-col md:flex-row min-h-[600px]">
          {/* Patients List */}
          <div className="w-full md:w-1/3 border-r border-gray-200 bg-gray-50 flex flex-col">
            <div className="p-4 border-b border-gray-200 bg-white shadow-sm z-10 font-bold text-sm text-gray-900 tracking-tight">
              患者登记簿
            </div>
            <div className="overflow-y-auto flex-1 p-3 space-y-2">
              {allPatients.length === 0 ? (
                <div className="text-center text-gray-500 font-mono text-xs py-10 mt-10">未找到任何记录。</div>
              ) : allPatients.map(p => (
                <div key={p.id} className={`p-4 rounded-xl cursor-pointer border transition-all relative group ${selectedPatientId === p.id ? 'bg-[#1A365D] border-blue-900 text-white shadow-md' : 'bg-white border-gray-200 hover:border-[#2B6CB0] hover:shadow-sm'}`} onClick={() => handleSelectPatient(p.id)}>
                  <p className={`font-bold text-base ${selectedPatientId === p.id ? 'text-white' : 'text-gray-900'}`}>{p.name}</p>
                  <p className={`text-xs font-mono mt-1 ${selectedPatientId === p.id ? 'text-blue-200' : 'text-gray-500'}`}>病历号 (MRN): {p.mrn} | {p.gender === 'M' ? '男' : p.gender === 'F' ? '女' : '其他'}</p>
                  <p className={`text-[10px] uppercase tracking-widest mt-2 font-bold ${selectedPatientId === p.id ? 'text-blue-300' : 'text-gray-400'}`}>主治医生: {getDoctorName(p.assignedDoctorId)}</p>
                  
                  {/* Admin Override Delete Button */}
                  <button onClick={(e) => { e.stopPropagation(); handleAdminDeletePatient(p.id); }} className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity p-2 text-red-500 hover:bg-red-100 rounded-lg" title="删除患者档案">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
          
          {/* Patient Details & Reports */}
          <div className="w-full md:w-2/3 flex flex-col bg-white">
            {!selectedPatientId ? (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                <FolderOpen size={48} className="mb-4 text-gray-200" />
                <p className="text-sm font-semibold">请选择一位患者以查看和管理其报告</p>
              </div>
            ) : (
              <>
                <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-[#F8F9FA]">
                  <div>
                    <h2 className="text-xl font-black text-gray-900 tracking-tight mb-1">原始报告数据</h2>
                    <p className="text-xs text-gray-500 font-mono font-semibold uppercase tracking-widest">管理员监督与数据校准</p>
                  </div>
                </div>
                <div className="overflow-y-auto p-6 space-y-4">
                  {patientResults.length === 0 ? (
                    <div className="text-center text-gray-500 font-mono text-xs py-10 border-2 border-dashed border-gray-200 rounded-xl">该患者暂无任何报告。</div>
                  ) : patientResults.map(r => (
                    <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative group">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-3">
                          <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-widest">{r.isPracticeMode ? '练习模式' : '完整测试'}</span>
                          <span className="text-sm font-bold text-gray-700">{new Date(r.timestamp).toLocaleString()}</span>
                        </div>
                        <button onClick={() => handleAdminDeleteResult(r.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200" title="删除报告">
                          <Trash2 size={16} />
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                        <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">FSAQ (注意力指数)</p>
                          <p className="text-lg font-black text-gray-900">{r.scores?.fsaq?.toFixed(0) || 'N/A'}</p>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">FSRCQ (控制力指数)</p>
                          <p className="text-lg font-black text-gray-900">{r.scores?.fsrcq?.toFixed(0) || 'N/A'}</p>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">专注度 (Focus)</p>
                          <p className="text-lg font-black text-gray-900">{r.scores?.focus?.toFixed(0) || 'N/A'}</p>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">反应速度 (Speed)</p>
                          <p className="text-lg font-black text-gray-900">{r.scores?.speed?.toFixed(0) || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="mt-4 break-all bg-gray-50 p-3 rounded-lg border border-gray-100 overflow-hidden h-16 relative">
                         <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1">诊断建议参考</p>
                         <p className="text-[10px] font-mono text-gray-800">{r.diagnosisSuggestion || '无'}</p>
                         <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-gray-50 to-transparent pointer-events-none"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="bg-white border border-gray-200 shadow-sm rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between sm:items-center bg-[#F8F9FA] gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900">21 CFR Part 11 电子记录审计日志</h3>
              <p className="text-[10px] text-[#2B6CB0] font-bold uppercase tracking-widest mt-0.5">临床数据操作完整性审计账簿</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] text-gray-500 font-mono uppercase font-bold tracking-widest bg-gray-100 border border-gray-200 px-2.5 py-1.5 rounded-lg">仅显示最近 50 条记录</span>
              <button 
                onClick={handleExportLogsCSV}
                className="px-3.5 py-1.5 bg-[#1A365D] hover:bg-blue-900 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all active:scale-95 flex items-center gap-1.5"
                title="导出完整的符合合规要求的审计跟踪记录至 CSV 文件"
              >
                <Download size={14} /> 导出 CSV
              </button>
            </div>
          </div>
          <ul className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
            {logs.map(log => (
              <li key={log.id} className="p-4 hover:bg-gray-50 transition-colors flex gap-4">
                <div className="text-[10px] text-gray-500 font-mono w-40 shrink-0 uppercase tracking-wider font-semibold pt-0.5">
                  {new Date(log.timestamp).toLocaleString()}
                </div>
                <div className="flex-1">
                  <span className="inline-block px-2 py-0.5 rounded bg-[#EBF8FF] text-[#2B6CB0] text-[10px] font-mono font-bold border border-[#BEE3F8] mr-3 uppercase tracking-widest">{log.action}</span>
                  <span className="text-sm text-gray-700 font-medium">{log.details}</span>
                </div>
                <div className="text-[10px] text-gray-400 font-mono overflow-hidden text-ellipsis w-32 shrink-0 pt-0.5">
                  {log.userId}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activeTab === 'db' && (
        <div className="bg-white border border-gray-200 shadow-sm rounded-2xl p-8 max-w-2xl text-center">
          <Server size={48} className="mx-auto text-[#1A365D] mb-6" />
          <h3 className="text-xl font-bold mb-2 text-gray-900">本地优先架构 (Local-First)</h3>
          <p className="text-gray-500 text-sm mb-8 leading-relaxed">所有患者隐私敏感数据 (PHI) 均通过 AES 加密模式安全存储于本地浏览器上下文。云端数据同步为手动操作。</p>
          <div className="flex justify-center gap-4 flex-wrap">
            <button onClick={exportDB} className="px-6 py-2 bg-[#1A365D] hover:bg-blue-900 text-white font-bold text-sm rounded-lg shadow-md transition-all flex items-center gap-2">
              <FileJson size={18} /> 导出 JSON 备份
            </button>
            <label className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm rounded-lg shadow-md transition-all flex items-center gap-2 cursor-pointer">
              <FolderOpen size={18} /> 导入 JSON 备份
              <input type="file" accept=".json" className="hidden" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    if (window.confirm('警告：导入备份会覆盖当前所有的数据库记录！是否继续？')) {
                      try {
                        const data = JSON.parse(ev.target?.result as string);
                        LocalDB.importDB(data);
                        LocalDB.logAction(user.id, 'DB_IMPORT_RESTORE', '通过 JSON 备份文件恢复了数据库');
                        alert('数据库恢复成功。应用程序即将重新加载。');
                        window.location.reload();
                      } catch (err) {
                        alert('无效的的 JSON 备份文件。');
                      }
                    }
                  };
                  reader.readAsText(file);
                }
              }} />
            </label>
            <button disabled className="px-6 py-2 bg-gray-100 text-gray-400 font-bold text-sm rounded-lg border border-gray-200 cursor-not-allowed">
              同步到云端 HIS 系统 (离线)
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
