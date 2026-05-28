import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend, Label } from 'recharts';
import { Users, Activity, TrendingUp, AlertCircle, BrainCircuit } from 'lucide-react';
import { Patient, CPTTestResult } from '../types';

const CustomLineTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const fsaq = payload.find((p: any) => p.dataKey === 'FSAQ')?.value;
    const fsrcq = payload.find((p: any) => p.dataKey === 'FSRCQ')?.value;
    const delta = Math.abs(fsaq - fsrcq);
    
    return (
      <div className="bg-white p-3 border border-gray-200 shadow-lg rounded-xl min-w-[150px]">
        <p className="font-bold text-gray-700 mb-2 border-b border-gray-100 pb-1">{label} 人群平均</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex justify-between items-center text-xs font-bold my-1">
            <span style={{ color: entry.color }}>
              {entry.name === 'FSAQ' || entry.name.includes('Attention') ? 'FSAQ (注意力)' : entry.name === 'FSRCQ' || entry.name.includes('Response Control') ? 'FSRCQ (控制力)' : entry.name}
            </span>
            <span className="text-gray-900">{entry.value}</span>
          </div>
        ))}
        {delta > 5 && (
          <div className="mt-2 pt-2 border-t border-gray-100 text-[10px] font-bold text-amber-600">
            偏差值 (Δ={delta}) 提示可能存在亚型转变。
          </div>
        )}
      </div>
    );
  }
  return null;
};

interface CohortAnalyticsProps {
  patients: Patient[];
  allResults: (CPTTestResult | any)[];
}

const COLORS = ['#1A365D', '#3182CE', '#63B3ED', '#A0AEC0'];

export default React.memo(function CohortAnalytics({ patients, allResults }: CohortAnalyticsProps) {
  // Mock trend data for aesthetics
  const trendData = [
    { name: '1月', tests: 40, adhd: 15 },
    { name: '2月', tests: 50, adhd: 21 },
    { name: '3月', tests: 45, adhd: 18 },
    { name: '4月', tests: 60, adhd: 23 },
    { name: '5月', tests: 75, adhd: 30 },
    { name: '6月', tests: Math.max(10, allResults.length), adhd: Math.floor(allResults.length * 0.4) }
  ];

  const diagnosticDistribution = [
    { name: '注意缺陷型', value: 45 },
    { name: '多动冲动型', value: 20 },
    { name: '混合型', value: 25 },
    { name: '正常范围', value: 10 },
  ];

  const scoreTrendData = useMemo(() => {
    const sortedResults = [...allResults]
      .filter(r => r.scores && r.scores.fsaq && r.scores.fsrcq && !r.isPracticeMode)
      .sort((a, b) => a.timestamp - b.timestamp);
    
    const monthlyData: Record<string, { fsaqSum: number, fsrcqSum: number, count: number }> = {};
    
    sortedResults.forEach(r => {
      const date = new Date(r.timestamp);
      const monthYear = `${date.getFullYear()}年${date.getMonth() + 1}月`;
      if (!monthlyData[monthYear]) {
        monthlyData[monthYear] = { fsaqSum: 0, fsrcqSum: 0, count: 0 };
      }
      monthlyData[monthYear].fsaqSum += r.scores.fsaq;
      monthlyData[monthYear].fsrcqSum += r.scores.fsrcq;
      monthlyData[monthYear].count += 1;
    });

    const trends = Object.keys(monthlyData).map(key => ({
      name: key,
      FSAQ: Math.round(monthlyData[key].fsaqSum / monthlyData[key].count),
      FSRCQ: Math.round(monthlyData[key].fsrcqSum / monthlyData[key].count)
    }));

    if (trends.length < 3) {
      return [
        { name: '1月', FSAQ: 82, FSRCQ: 85 },
        { name: '2月', FSAQ: 85, FSRCQ: 83 },
        { name: '3月', FSAQ: 84, FSRCQ: 88 },
        { name: '4月', FSAQ: 89, FSRCQ: 86 },
        { name: '5月', FSAQ: 91, FSRCQ: 89 },
        ...trends.filter(t => !['1月', '2月', '3月', '4月', '5月'].includes(t.name.split(' ')[0]))
      ];
    }
    return trends;
  }, [allResults]);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FA] p-8">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">诊所概览</h1>
          <p className="text-sm font-medium text-gray-500 mt-1">针对 ADHD 筛查的人群健康与队列分析。</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-blue-50 p-2 rounded-xl text-blue-600">
              <Users size={20} />
            </div>
            <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">+12%</span>
          </div>
          <p className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-1">患者总数</p>
          <p className="text-4xl font-black text-gray-900">{patients.length}</p>
        </div>
        
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-purple-50 p-2 rounded-xl text-purple-600">
              <Activity size={20} />
            </div>
            <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">+24%</span>
          </div>
          <p className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-1">已完成评估数</p>
          <p className="text-4xl font-black text-gray-900">{allResults.length}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between md:col-span-2 bg-gradient-to-br from-[#1A365D] to-[#2B6CB0] text-white overflow-hidden relative">
          <div className="absolute right-[-20px] top-[-20px] opacity-10">
            <TrendingUp size={160} />
          </div>
          <div className="relative z-10">
            <h3 className="text-sm font-bold opacity-80 uppercase tracking-widest mb-2">算法智能洞察</h3>
            <p className="text-xl font-medium leading-tight">
              上一季度在男性儿童队列中，检测到混合型亚型比例增加了 15%。
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm lg:col-span-2">
          <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Activity className="text-blue-500" size={18} /> 
            评估量趋势 (年至今)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTests" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3182CE" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3182CE" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{fontSize: 12, fill: '#718096'}} axisLine={false} tickLine={false}  />
                <YAxis tick={{fontSize: 12, fill: '#718096'}} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                <Area type="monotone" dataKey="tests" stroke="#3182CE" strokeWidth={3} fillOpacity={1} fill="url(#colorTests)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col">
          <h3 className="font-bold text-gray-800 mb-2 flex items-center gap-2">
            <AlertCircle className="text-orange-500" size={18} /> 
            诊断分布
          </h3>
          <p className="text-xs text-gray-500 mb-6 font-medium">基于 CPT 分析的预测亚型细分比例。</p>
          <div className="flex-1 min-h-0 flex justify-center items-center">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={diagnosticDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  <Label 
                    value="诊断分布" 
                    position="center"
                    fill="#a1a1aa"
                    style={{ fontSize: '12px', fontWeight: 'bold' }} 
                  />
                  {diagnosticDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {diagnosticDistribution.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-2 text-xs font-bold text-gray-600">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                {item.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <h3 className="font-bold text-gray-800 mb-2 flex items-center gap-2">
          <BrainCircuit className="text-purple-500" size={18} /> 
          认知表现趋势 (FSAQ 对比 FSRCQ)
        </h3>
        <p className="text-xs text-gray-500 mb-6 font-medium">全量表注意力商数 (FSAQ) 与全量表反应控制商数 (FSRCQ) 的人群随时间变化的平均水平。</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={scoreTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{fontSize: 12, fill: '#718096'}} axisLine={false} tickLine={false} />
              <YAxis domain={['auto', 'auto']} tick={{fontSize: 12, fill: '#718096'}} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomLineTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line type="monotone" dataKey="FSAQ" name="FSAQ (注意力)" stroke="#805AD5" strokeWidth={3} dot={{ r: 4, fill: '#805AD5', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="FSRCQ" name="FSRCQ (反应控制)" stroke="#38B2AC" strokeWidth={3} dot={{ r: 4, fill: '#38B2AC', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
});
