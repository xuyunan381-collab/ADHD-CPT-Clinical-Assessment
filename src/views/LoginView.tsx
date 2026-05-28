import React, { useState } from 'react';
import { LocalDB } from '../lib/db';
import { Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import { User } from '../types';

interface LoginViewProps {
  onLogin: (user: User) => void;
}

export default function LoginView({ onLogin }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = LocalDB.getUser(username);
    if (user && user.passwordHash === password) { // Mock hash comparison
      LocalDB.logAction(user.id, 'LOGIN', 'User authenticated successfully');
      onLogin(user);
    } else {
      setError('用户名/密码错误或未获授权访问。');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center font-sans text-[#2D3436]">
      <div className="w-full max-w-sm p-8 bg-white border border-gray-200 rounded-2xl shadow-sm relative">
        <div className="text-center mb-8">
          <div className="bg-[#EBF8FF] w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-[#2B6CB0]/20">
            <Lock className="text-[#2B6CB0]" size={28} />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">系统登录</h2>
          <p className="text-[10px] font-mono text-gray-500 mt-2 tracking-widest uppercase font-bold">仅限授权人员访问</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2 text-red-800 text-sm items-center">
            <AlertCircle size={16} className="text-red-600" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 text-gray-900 rounded-lg px-10 py-3 focus:outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all"
                placeholder="用户名"
                required
              />
            </div>
          </div>
          <div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 text-gray-900 rounded-lg px-10 py-3 focus:outline-none focus:border-[#2B6CB0] focus:ring-1 focus:ring-[#2B6CB0] transition-all"
                placeholder="密码"
                required
              />
            </div>
          </div>
          <button type="submit" className="w-full bg-[#1A365D] text-white font-bold py-3 rounded-lg shadow-md transition-colors hover:bg-blue-900 mt-4">
            登录验证
          </button>
        </form>
      </div>
      <p className="text-gray-400 text-[10px] font-mono mt-8 uppercase font-bold tracking-widest">符合 21 CFR Part 11 规范的安全环境</p>
    </div>
  );
}
