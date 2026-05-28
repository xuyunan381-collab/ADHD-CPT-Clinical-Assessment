import React, { useState } from 'react';
import { LocalDB } from '../lib/db';
import { ShieldCheck, Server, KeyRound, AlertTriangle } from 'lucide-react';

interface SetupViewProps {
  isActivated: boolean;
  onActivate: () => void;
  onSetupComplete: () => void;
}

export default function SetupView({ isActivated, onActivate, onSetupComplete }: SetupViewProps) {
  const [code, setCode] = useState('');
  const [username, setUsername] = useState('superadmin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (LocalDB.activate(code)) {
      onActivate();
      setError('');
    } else {
      setError('激活码无效。请使用 IVA2-PERMA 或 IVA2-7DAY。');
    }
  };

  const handleSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('出于合规性要求，密码长度必须至少为 8 位。');
      return;
    }
    LocalDB.setupSuperAdmin(username, password);
    onSetupComplete();
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center font-sans text-[#2D3436]">
      <div className="max-w-md w-full p-8 bg-white border border-gray-200 rounded-2xl shadow-sm relative overflow-hidden">
        {/* Hardware scan line effect */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:40px_40px]"></div>

        <div className="text-center mb-8 relative">
          <div className="bg-[#1A365D] w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-inner">
            <ShieldCheck className="text-white" size={32} />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">系统初始化</h2>
          <p className="text-[10px] text-gray-400 mt-2 font-mono uppercase tracking-widest font-bold">符合 IEC 62304 / ISO 13485 标准</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3 text-red-800 text-sm">
            <AlertTriangle size={18} className="shrink-0 text-red-600" />
            <p>{error}</p>
          </div>
        )}

        {!isActivated ? (
          <form onSubmit={handleActivate} className="space-y-6 relative">
            <div>
              <label className="block text-xs uppercase tracking-widest text-[#1A365D] font-bold mb-2 font-sans">硬件激活码</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-10 py-3 focus:outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all font-mono"
                  placeholder="请输入 16 位授权许可证密钥"
                  required
                />
              </div>
              <p className="text-[10px] text-gray-500 tracking-wider mt-2 font-bold uppercase">测试验证码: IVA2-PERMA 或 IVA2-7DAY</p>
            </div>
            <button type="submit" className="w-full bg-[#1A365D] hover:bg-blue-900 text-white font-bold py-3 rounded-lg shadow-md transition-colors">
              验证许可证
            </button>
          </form>
        ) : (
          <form onSubmit={handleSetup} className="space-y-6 relative">
            <div className="p-4 bg-[#F0FDF4] border border-green-200 rounded-lg mb-6 text-center">
              <p className="text-green-800 text-sm font-bold">✓ 硬件许可证验证通过</p>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-[#1A365D] font-bold mb-2">超级管理员用户名</label>
              <input
                type="text"
                value={username}
                disabled
                className="w-full bg-gray-100 border border-gray-200 rounded-lg px-4 py-3 text-gray-500 font-mono cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-[#1A365D] font-bold mb-2">超级管理员密码</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 focus:outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all"
                placeholder="最少 8 位字符"
                required
              />
            </div>
            <button type="submit" className="w-full bg-[#1A365D] hover:bg-blue-900 text-white font-bold py-3 rounded-lg shadow-md transition-colors flex items-center justify-center gap-2">
              <Server size={18} />
              初始化安全数据库
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
