import React, { useEffect, useState, useRef } from 'react';
import { LocalDB } from '../lib/db';
import { CPTTestResult, Patient } from '../types';
import { ChevronLeft, Printer, Download, AlertTriangle, CheckCircle, BrainCircuit } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Label } from 'recharts';
import jsPDF from 'jspdf';
import { toJpeg } from 'html-to-image';

const CustomBarTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const score = payload[0].value;
    let status = '在正常范围内';
    let color = '#10b981';
    if (score < 70) {
      status = '显著受损';
      color = '#ef4444';
    } else if (score < 85) {
      status = '轻度至中度受损';
      color = '#f59e0b';
    }
    
    return (
      <div className="bg-white p-3 border border-gray-200 shadow-lg rounded-xl">
        <p className="font-bold text-[#1A365D] mb-1">{label}</p>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-black" style={{ color }}>{score}</span>
          <span className="text-xs font-bold px-2 py-1 rounded bg-gray-50 border border-gray-100" style={{ color }}>{status}</span>
        </div>
      </div>
    );
  }
  return null;
};

interface ReportViewProps {
  reportId: string;
  onBack: () => void;
}

export default function ReportView({ reportId, onBack }: ReportViewProps) {
  const [report, setReport] = useState<CPTTestResult | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [sections, setSections] = useState({
    header: true,
    executiveSummary: true,
    charts: true,
    primaryScales: true,
    text: true
  });
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const res = LocalDB.getResult(reportId);
    if (res) {
      setReport(res);
      setPatient(LocalDB.getPatients().find(p => p.id === res.patientId) || null);
    }
  }, [reportId]);

  const handleExportPDF = async () => {
    if (!reportRef.current || !patient || !report) return;
    setIsExporting(true);
    
    try {
      const element = reportRef.current;
      const dataUrl = await toJpeg(element, { quality: 0.95, pixelRatio: 2 });
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      
      const filename = `CPT报告_${patient.name.replace(/\s+/g, '_')}_${new Date(report.timestamp).toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);
    } catch (error) {
      console.error("生成 PDF 失败", error);
      alert("生成 PDF 失败，请重试。");
    } finally {
      setIsExporting(false);
    }
  };

  if (!report || !patient) return <div className="p-8 text-neutral-400">正在加载报告数据...</div>;

  const dataFSAQ = [
    { name: 'FSAQ (注意力)', score: report.scores.fsaq },
    { name: 'AAQ (听觉注意力)', score: report.scores.aaq },
    { name: 'VAQ (视觉注意力)', score: report.scores.vaq },
  ];

  const dataFSRCQ = [
    { name: 'FSRCQ (控制力)', score: report.scores.fsrcq },
    { name: 'ARCQ (听觉控制力)', score: report.scores.arcq },
    { name: 'VRCQ (视觉控制力)', score: report.scores.vrcq },
  ];

  const dataPrimary = [
    { name: '谨慎力 (Prudence)', score: report.scores.prudence },
    { name: '警觉度 (Vigilance)', score: report.scores.vigilance },
    { name: '一致性 (Consistency)', score: report.scores.consistency },
    { name: '持久力 (Stamina)', score: report.scores.stamina },
    { name: '专注力 (Focus)', score: report.scores.focus },
    { name: '速度 (Speed)', score: report.scores.speed },
  ];

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'url(#colorGreen)'; // Green
    if (score >= 70) return 'url(#colorAmber)'; // Amber
    return 'url(#colorRed)'; // Red
  };

  const getDiagnosisColor = (diag: string) => {
    if (diag === 'NORMAL' || diag === '正常范围') return 'bg-green-950/30 text-green-400 border-green-900';
    return 'bg-amber-950/30 text-amber-400 border-amber-900';
  };

  const hrDemandStats = {
    hrHigh: (report.highDemand.hits / Math.max(1, (report.highDemand.hits + report.highDemand.misses)) * 100).toFixed(1),
    faHigh: (report.highDemand.falseAlarms / Math.max(1, (report.highDemand.falseAlarms + report.highDemand.correctRejections)) * 100).toFixed(1),
    hrLow: (report.lowDemand.hits / Math.max(1, (report.lowDemand.hits + report.lowDemand.misses)) * 100).toFixed(1),
    faLow: (report.lowDemand.falseAlarms / Math.max(1, (report.lowDemand.falseAlarms + report.lowDemand.correctRejections)) * 100).toFixed(1),
  };

  const getExecutiveSummary = () => {
    let summary = `此评估结果指示临床印象为：${report.diagnosisSuggestion}。`;
    summary += `全量表注意力商数 (FSAQ) 为 ${report.scores.fsaq}，该商数主要评估患者在低需求环境下的持续注意力。`;
    summary += `全量表反应控制商数 (FSRCQ) 为 ${report.scores.fsrcq}，该商数评估患者在高需求负荷下的行为抑制控制能力。`;
    
    const deficits = [];
    if (report.scores.fsaq < 85) deficits.push("注意力");
    if (report.scores.fsrcq < 85) deficits.push("反应控制/行为抑制");

    if (deficits.length > 0) {
      summary += `上述得分提示患者在 ${deficits.join(" 和 ")} 方面存在显著功能缺损，需结合临床进行综合诊断评估。`;
    } else {
      summary += `患者的两项核心全局商数指标均在预期正常或以上范围，提示在这些领域内具备典型的认知表现。`;
    }

    return summary;
  };

  return (
    <div className="bg-[#F8F9FA] text-[#2D3436] rounded-2xl min-h-screen flex flex-col h-[calc(100vh-112px)] relative">
      <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center z-10 shrink-0 shadow-sm rounded-t-2xl">
        <button onClick={onBack} className="flex items-center gap-1 text-gray-500 hover:text-[#1A365D] font-bold text-sm transition-colors uppercase tracking-widest">
          <ChevronLeft size={16} /> 返回工作台
        </button>
        <div className="flex gap-4">
          <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-gray-50 rounded-lg font-bold text-sm transition-colors border border-gray-200 text-gray-700 shadow-sm">
            <Printer size={16} /> 打印报告
          </button>
          <button 
            onClick={() => setShowPreviewModal(true)}
            className={`flex items-center gap-2 px-4 py-2 bg-[#1A365D] hover:bg-blue-900 text-white rounded-lg font-bold text-sm transition-colors shadow-sm`}>
            <Download size={16} /> 导出 PDF
          </button>
        </div>
      </div>

      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-800">导出 PDF 选项</h3>
              <button onClick={() => setShowPreviewModal(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-500 mb-4">选择需要包含在生成的 PDF 报告中的章节：</p>
              
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={sections.header} onChange={e => setSections(s => ({...s, header: e.target.checked}))} className="w-4 h-4 text-[#1A365D] rounded" />
                <span className="text-sm font-medium text-gray-700">患者与测试元数据</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={sections.executiveSummary} onChange={e => setSections(s => ({...s, executiveSummary: e.target.checked}))} className="w-4 h-4 text-[#1A365D] rounded" />
                <span className="text-sm font-medium text-gray-700">执行摘要</span>
              </label>
              
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={sections.charts} onChange={e => setSections(s => ({...s, charts: e.target.checked}))} className="w-4 h-4 text-[#1A365D] rounded" />
                <span className="text-sm font-medium text-gray-700">全局商数（条形图）</span>
              </label>
              
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={sections.primaryScales} onChange={e => setSections(s => ({...s, primaryScales: e.target.checked}))} className="w-4 h-4 text-[#1A365D] rounded" />
                <span className="text-sm font-medium text-gray-700">主要指标（雷达图）</span>
              </label>
              
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={sections.text} onChange={e => setSections(s => ({...s, text: e.target.checked}))} className="w-4 h-4 text-[#1A365D] rounded" />
                <span className="text-sm font-medium text-gray-700">辅助医疗诊断说明</span>
              </label>
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
               <button onClick={() => setShowPreviewModal(false)} className="px-4 py-2 font-bold text-sm text-gray-600 hover:text-gray-800 transition-colors">取消</button>
               <button onClick={() => { setShowPreviewModal(false); handleExportPDF(); }} disabled={isExporting} className="px-4 py-2 font-bold text-sm text-white bg-[#1A365D] hover:bg-blue-900 rounded-lg shadow-sm transition-colors flex items-center gap-2">
                 <Download size={16} /> {isExporting ? '正在导出...' : '生成 PDF'}
               </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl w-full mx-auto overflow-y-auto print:p-0 bg-white border-x border-b border-gray-200 shadow-sm min-h-0 flex-1">
        <div ref={reportRef} className="p-8 w-full bg-white">
          {/* Header */}
        {sections.header && (
          <>
            {report.isPracticeMode && (
          <div className="mb-6 bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] p-4 rounded-xl flex items-start gap-3 shadow-sm">
            <AlertTriangle className="shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="font-bold uppercase tracking-widest text-xs mb-1">练习模式评估报告 (24 次刺激) - 仅供参考</h3>
              <p className="text-sm font-medium">仅供参考，不具备临床医疗诊断价值。此评估是在练习模式下进行的，测试次数过短，不适用于正式临床诊断。</p>
            </div>
          </div>
        )}
        <div className="border-b-4 border-[#1A365D] pb-6 mb-8 flex justify-between items-end">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <BrainCircuit className="text-[#2B6CB0]" size={36} />
              <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                {report.isPracticeMode ? '练习评估报告' : 'IVA-2 临床评估报告'}
              </h1>
            </div>
            <p className="text-gray-400 font-bold text-[10px] tracking-widest uppercase">
              {report.isPracticeMode ? '练习模式 - 24 次测试' : '视听整合连续操作测试 (CPT) V3.0'}
            </p>
          </div>
          <div className="text-right">
            <div className={`inline-block px-4 py-1.5 rounded-full border-2 font-bold text-xs tracking-widest uppercase ${getDiagnosisColor(report.diagnosisSuggestion)}`}>
              {report.diagnosisSuggestion}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8 border border-gray-200 rounded-2xl p-6 bg-gray-50/50 shadow-sm">
          <div>
            <h3 className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mb-4">患者信息</h3>
            <div className="grid grid-cols-2 gap-y-3 text-sm">
              <span className="text-gray-500 font-semibold text-xs">姓名:</span><span className="font-bold text-gray-900">{patient.name}</span>
              <span className="text-gray-500 font-semibold text-xs">病历号 (MRN):</span><span className="font-bold font-mono text-[#1A365D] tracking-wider">{patient.mrn}</span>
              <span className="text-gray-500 font-semibold text-xs">出生日期:</span><span className="font-bold text-gray-900">{new Date(patient.dob).toLocaleDateString()}</span>
              <span className="text-gray-500 font-semibold text-xs">性别:</span><span className="font-bold text-gray-900">{patient.gender === 'M' ? '男' : patient.gender === 'F' ? '女' : '其他'}</span>
            </div>
          </div>
          <div>
            <h3 className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mb-4">评估元数据</h3>
            <div className="grid grid-cols-2 gap-y-3 text-sm">
              <span className="text-gray-500 font-semibold text-xs">评估时间:</span><span className="font-bold text-gray-900">{new Date(report.timestamp).toLocaleString()}</span>
              <span className="text-gray-500 font-semibold text-xs">测试时长:</span><span className="font-bold text-gray-900">{report.isPracticeMode ? '约 1 分钟' : '12.5 分钟'}</span>
              <span className="text-gray-500 font-semibold text-xs">评估 ID:</span><span className="font-bold font-mono text-[#1A365D] tracking-wider">{report.id.split('-')[0]}</span>
              <span className="text-gray-500 font-semibold text-xs">评估医生:</span><span className="font-bold font-mono text-[#1A365D] tracking-wider">{report.doctorId.split('-')[0]}</span>
            </div>
          </div>
        </div>
        </>
        )}

        {sections.header && report.validityWarning && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3 text-red-800">
            <AlertTriangle className="shrink-0 text-red-500" />
            <div>
              <h4 className="font-bold mb-1">有效性警示 (夸大/依从性)</h4>
              <p className="text-sm">{report.validityWarning}</p>
            </div>
          </div>
        )}

        {sections.executiveSummary && (
          <div className="mb-8 bg-blue-50/50 border border-blue-100 rounded-xl p-5 shadow-sm">
            <h3 className="font-bold text-[#1A365D] uppercase tracking-widest text-[10px] mb-2 flex items-center gap-2">
              <BrainCircuit size={14} className="text-[#2B6CB0]" /> 执行摘要
            </h3>
            <p className="text-sm text-gray-800 leading-relaxed font-medium">
              {getExecutiveSummary()}
            </p>
          </div>
        )}

        {(sections.charts || sections.primaryScales) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 flex-1 relative">
            {sections.charts && (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h3 className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mb-6">全局商数 (标准分，平均值=100，标准差=15)</h3>
            <div className="space-y-8">
              <div className="h-48">
                <p className="text-xs font-bold mb-2 text-gray-700">FSAQ (注意力 / 注意缺陷)</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dataFSAQ} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorGreen" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#34d399" stopOpacity={0.9}/>
                      </linearGradient>
                      <linearGradient id="colorAmber" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.9}/>
                      </linearGradient>
                      <linearGradient id="colorRed" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#f87171" stopOpacity={0.9}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 160]} ticks={[55, 70, 85, 100, 115, 130, 145]} />
                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                    <ReferenceLine x={85} stroke="#f59e0b" strokeDasharray="3 3">
                      <Label value="85" position="insideTopLeft" fill="#f59e0b" fontSize={10} fontWeight="bold" />
                    </ReferenceLine>
                    <ReferenceLine x={70} stroke="#ef4444" strokeDasharray="3 3">
                      <Label value="70" position="insideTopLeft" fill="#ef4444" fontSize={10} fontWeight="bold" />
                    </ReferenceLine>
                    <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                      {dataFSAQ.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getScoreColor(entry.score)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="h-48 mt-8">
                <p className="text-xs font-bold mb-2 text-gray-700">FSRCQ (反应控制 / 多动)</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dataFSRCQ} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <defs>
                      <linearGradient id="colorGreen" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#34d399" stopOpacity={0.9}/>
                      </linearGradient>
                      <linearGradient id="colorAmber" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.9}/>
                      </linearGradient>
                      <linearGradient id="colorRed" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#f87171" stopOpacity={0.9}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 160]} ticks={[55, 70, 85, 100, 115, 130, 145]} />
                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                    <ReferenceLine x={85} stroke="#f59e0b" strokeDasharray="3 3">
                      <Label value="85" position="insideTopLeft" fill="#f59e0b" fontSize={10} fontWeight="bold" />
                    </ReferenceLine>
                    <ReferenceLine x={70} stroke="#ef4444" strokeDasharray="3 3">
                      <Label value="70" position="insideTopLeft" fill="#ef4444" fontSize={10} fontWeight="bold" />
                    </ReferenceLine>
                    <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                      {dataFSRCQ.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getScoreColor(entry.score)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          )}

          {sections.primaryScales && (
            <div className="flex flex-col gap-8">
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm h-72 flex flex-col items-center">
                <h3 className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mb-2 self-start">主要指标 (雷达图)</h3>
              <div className="flex-1 w-full flex items-center justify-center -ml-6 border border-gray-50 rounded-xl bg-gray-50/30">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={dataPrimary.map(d => ({ ...d, threshold: 85 }))}>
                    <PolarGrid stroke="#e5e7eb" />
                    <PolarAngleAxis dataKey="name" tick={{ fill: '#4b5563', fontSize: 10, fontWeight: 'bold' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 160]} tick={{ fontSize: 10, fill: '#9ca3af' }} />
                    <Tooltip contentStyle={{ borderRadius: '8px' }} />
                    <Radar 
                      name="临床阈值 (85)" 
                      dataKey="threshold" 
                      stroke="#f59e0b" 
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      fill="#fef3c7" 
                      fillOpacity={0.5} 
                    />
                    <Radar 
                      name="患者得分" 
                      dataKey="score" 
                      stroke="#2B6CB0" 
                      strokeWidth={2}
                      fill="#3182CE" 
                      fillOpacity={0.6} 
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

              <div className="bg-[#EBF8FF] border-l-4 border-[#2B6CB0] rounded-r-2xl p-5 shadow-sm">
                <h4 className="font-bold text-[#1A365D] text-xs uppercase tracking-widest mb-3">SDT 信号检测论算法洞察</h4>
                <ul className="text-xs text-[#2B6CB0] space-y-2 font-semibold font-sans">
                  <li><strong className="text-[#1A365D]">击中率 (低需求):</strong> {hrDemandStats.hrLow}% (正常: &gt;95%)。降低提示存在注意缺陷。</li>
                  <li><strong className="text-[#1A365D]">虚报率 (高需求):</strong> {hrDemandStats.faHigh}% (正常: &lt;5%)。升高提示行为冲动。</li>
                  <li><strong className="text-[#1A365D]">敏感度 ($d'$):</strong> {report.scores.dPrime}</li>
                  <li><strong className="text-[#1A365D]">反应偏向 ($\beta$):</strong> {report.scores.beta}</li>
                </ul>
              </div>
            </div>
          )}
        </div>
        )}

        {/* Narrative */}
        {sections.text && (
          <div className="border shadow-sm border-gray-200 rounded-2xl p-6 bg-white">
            <h3 className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mb-4">辅助医疗诊断说明</h3>
          <p className="text-sm leading-relaxed text-gray-700 font-medium">
            基于 ${report.isPracticeMode ? '简短的 24 次刺激练习方案' : '标准的 500 次刺激 IVA-2 CPT 方案'}，该患者的表现定量分类为 <strong className="text-[#1A365D] tracking-wide">${report.diagnosisSuggestion}</strong>。
            全量表注意力商数 (FSAQ) 测得为 <strong className="text-[#1A365D]">${report.scores.fsaq}</strong>，用于评估患者在低需求环境下的持续注意力表现。
            全量表反应控制商数 (FSRCQ) 测得为 <strong className="text-[#1A365D]">${report.scores.fsrcq}</strong>，反映了在高需求认知负荷下抑制冲动反应的行为控制能力。
            {report.scores.fsaq < 85 && <span className="text-[#C53030]"> 注意力指标低于临床阈值 (1个标准差)，提示存在显著的持续注意力受损。</span>}
            {report.scores.fsrcq < 85 && <span className="text-[#C53030]"> 反应控制指标提示显著的冲动及缺乏抑制控制能力。</span>}
            <br/><br/>
            {report.isPracticeMode ? (
              <span className="text-[#B45309] font-bold">此练习报告仅用于平台熟悉与参考，不具备临床或医疗诊断价值。</span>
            ) : (
              "此系统为临床辅助诊断工具。最终诊断结论应结合基于 DSM-5 的结构化临床访谈和行为评定量表（如 SNAP-IV、Conners 等）综合判定。"
              )}
            </p>
          </div>
        )}

        </div>
      </div>
    </div>
  );
}
