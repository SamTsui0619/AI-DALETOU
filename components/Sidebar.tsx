import React from 'react';
import { LayoutDashboard, FlaskConical, FileText, Settings, Database, ShieldAlert } from 'lucide-react';

interface SidebarProps {
  currentView: string;
  setView: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, setView }) => {
  const menuItems = [
    { id: 'dashboard', label: '控制台', icon: LayoutDashboard },
    { id: 'worktable', label: '分析工坊', icon: FlaskConical },
    { id: 'report', label: '分析报告', icon: FileText },
    { id: 'keys', label: 'API 密钥', icon: Database },
    { id: 'settings', label: '系统设置', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-surface border-r border-slate-200 flex flex-col h-full shrink-0 shadow-sm">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <ShieldAlert className="text-white w-5 h-5" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-slate-800">大乐透AI</h1>
          <p className="text-xs text-slate-500">多智能体分析系统</p>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                isActive 
                  ? 'bg-primary/10 text-primary border border-primary/10' 
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              <Icon size={20} />
              <span className="font-medium text-sm">{item.label}</span>
              {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
            </button>
          );
        })}
      </nav>

      <div className="p-6">
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2">Token 用量</p>
          <div className="w-full bg-slate-200 h-1.5 rounded-full mb-2">
            <div className="bg-accent h-1.5 rounded-full w-[65%]" />
          </div>
          <p className="text-[10px] text-slate-400">已使用 6.5M / 10M</p>
        </div>
      </div>
    </aside>
  );
};