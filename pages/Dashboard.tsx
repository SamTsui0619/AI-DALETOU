import React from 'react';
import { Activity, Server, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';

export const Dashboard: React.FC = () => {
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 mb-2">API 概览</h2>
          <p className="text-slate-500">实时监控您的 AI 服务提供商状态。</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-sm font-medium transition-colors shadow-sm">
            <RefreshCw size={16} /> 刷新状态
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-blue-700 rounded-lg text-white text-sm font-medium transition-colors shadow-md shadow-blue-500/20">
            <Server size={16} /> 添加服务商
          </button>
        </div>
      </div>

      {/* Security Alert */}
      <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-danger">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h4 className="text-danger font-bold">安全警报：建议轮换密钥</h4>
            <p className="text-slate-600 text-sm">您的 OpenAI 密钥活跃时间已超过 90 天。</p>
          </div>
        </div>
        <button className="px-4 py-2 bg-white border border-red-200 text-danger hover:bg-red-50 text-sm font-bold rounded-lg transition-colors">
          轮换密钥
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="p-6 bg-surface border border-slate-200 rounded-xl shadow-sm">
          <p className="text-slate-500 text-sm font-medium">总调用次数 (24h)</p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-3xl font-bold text-slate-800">842.5k</p>
            <span className="text-success text-sm font-bold">+12.5%</span>
          </div>
        </div>
        <div className="p-6 bg-surface border border-slate-200 rounded-xl shadow-sm">
          <p className="text-slate-500 text-sm font-medium">活跃智能体</p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-3xl font-bold text-slate-800">5</p>
            <span className="text-slate-400 text-sm font-bold">运行平稳</span>
          </div>
        </div>
        <div className="p-6 bg-surface border border-slate-200 rounded-xl shadow-sm">
          <p className="text-slate-500 text-sm font-medium">平均延迟</p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-3xl font-bold text-slate-800">142ms</p>
            <span className="text-success text-sm font-bold">-5.2%</span>
          </div>
        </div>
      </div>

      {/* Providers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { name: 'DeepSeek', usage: 45, color: 'bg-blue-500', status: '在线', iconColor: 'text-blue-600' },
          { name: 'KIMI (Moonshot)', usage: 12, color: 'bg-emerald-500', status: '在线', iconColor: 'text-emerald-600' },
          { name: '豆包 (Doubao)', usage: 88, color: 'bg-red-500', status: '限流中', iconColor: 'text-red-600' }
        ].map((provider, idx) => (
          <div key={idx} className="bg-surface border border-slate-200 rounded-xl p-6 hover:border-primary/50 transition-colors group cursor-pointer shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-lg ${provider.color} bg-opacity-10 flex items-center justify-center`}>
                  <Activity className={provider.iconColor} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800">{provider.name}</h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className={`w-2 h-2 rounded-full ${provider.usage > 80 ? 'bg-red-500' : 'bg-success animate-pulse'}`}></span>
                    <span className={`text-xs font-bold uppercase ${provider.usage > 80 ? 'text-red-600' : 'text-success'}`}>{provider.status}</span>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold mb-2">
                <span className="text-slate-500 uppercase">Token 使用率</span>
                <span className={provider.usage > 80 ? 'text-red-600' : 'text-slate-700'}>{provider.usage}%</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${provider.usage > 80 ? 'bg-red-500' : 'bg-primary'}`} 
                  style={{ width: `${provider.usage}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};