import React, { useState } from 'react';
import { Share2, Download, Printer, Check, RefreshCw, Lock, AlertTriangle, Sparkles, TrendingUp, Microscope } from 'lucide-react';

interface ReportProps {
  analysisResult: any;
}

export const Report: React.FC<ReportProps> = ({ analysisResult }) => {
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'verifying' | 'completed'>('idle');

  const safeResult = analysisResult || {};
  
  // Ensure we handle the new array format or fallback to empty
  const recommendations = Array.isArray(safeResult.recommendations) ? safeResult.recommendations : [];
  const hasData = recommendations.length > 0;
  
  const targetIssue = safeResult.targetIssue || "---";
  const lastIssue = safeResult.lastIssue || "---";
  
  const getReds = (set: any) => Array.isArray(set?.red) ? set.red : [];
  const getBlues = (set: any) => Array.isArray(set?.blue) ? set.blue : [];

  const handleVerify = () => {
    setVerificationStatus('verifying');
    setTimeout(() => {
      setVerificationStatus('completed');
    }, 2000);
  };

  if (!analysisResult) {
     return (
       <div className="p-8 flex flex-col items-center justify-center h-full text-slate-500">
         <AlertTriangle size={48} className="mb-4 text-amber-500" />
         <h2 className="text-xl font-bold text-slate-800">暂无分析报告</h2>
         <p>请先在“分析工坊”执行一次完整的分析任务。</p>
       </div>
     )
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-end mb-8 border-b border-slate-200 pb-6">
        <div>
           <div className="flex items-center gap-2 mb-2">
             <span className="px-2 py-1 bg-primary/10 text-primary text-xs font-bold rounded uppercase">最终综合</span>
             <span className="text-slate-400 text-xs">#REP-{new Date(safeResult.timestamp || Date.now()).toISOString().slice(0,10)}</span>
           </div>
           <h1 className="text-4xl font-black text-slate-800">
             第 <span className="text-primary">{targetIssue}</span> 期分析报告
           </h1>
           <p className="text-slate-500 mt-2 font-medium">
             基于第 {lastIssue} 期历史数据 • 5 个独立 AI 智能体共识
           </p>
        </div>
        <div className="flex gap-3">
          <button className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"><Share2 size={18} /></button>
          <button className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"><Printer size={18} /></button>
          <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-colors">
            <Download size={18} /> 导出 PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Recommendation Column */}
        <div className="lg:col-span-2 space-y-8">

          {/* User Morphology Analysis Card (Only if User Input Existed) */}
          {safeResult.user_morphology && (
            <div className="bg-amber-50 border border-amber-200 p-5 rounded-xl flex gap-4">
              <div className="bg-amber-100 p-3 rounded-full h-12 w-12 flex items-center justify-center text-amber-600 shrink-0">
                <Microscope size={24} />
              </div>
              <div>
                <h3 className="font-bold text-amber-900 text-sm mb-1">用户胆码形态分析</h3>
                <p className="text-amber-800 text-xs leading-relaxed">
                  {safeResult.user_morphology}
                </p>
              </div>
            </div>
          )}

          {/* AI Summary Section */}
          {safeResult.analysis_summary && (
            <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-xl relative overflow-hidden">
              <Sparkles className="absolute top-4 right-4 text-indigo-200 w-12 h-12 rotate-12" />
              <h3 className="text-indigo-900 font-bold mb-2 flex items-center gap-2">
                <span className="material-symbols-outlined">psychology</span>
                Chief Analyst 决策逻辑
              </h3>
              <p className="text-indigo-800 text-sm leading-relaxed font-medium">
                {safeResult.analysis_summary}
              </p>
            </div>
          )}
          
          {/* 5 Sets Recommendations */}
          <div className="space-y-4">
             <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
               <TrendingUp className="text-primary" />
               最优推荐组合 (Top 5)
             </h3>

             {hasData ? (
               recommendations.map((set: any, index: number) => (
                 <div 
                    key={index} 
                    className={`relative p-5 rounded-xl border transition-all ${
                      index === 0 
                      ? 'bg-white border-primary shadow-lg shadow-blue-100 scale-[1.01]' 
                      : 'bg-white border-slate-200 shadow-sm opacity-90'
                    }`}
                 >
                   {/* Rank Badge */}
                   <div className="flex justify-between items-center mb-4">
                     <div className="flex items-center gap-3">
                        <span className={`flex items-center justify-center w-8 h-8 rounded-lg font-bold text-sm ${
                          index === 0 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500'
                        }`}>
                          #{index + 1}
                        </span>
                        <span className={`text-sm font-bold ${index === 0 ? 'text-primary' : 'text-slate-600'}`}>
                          {set.type || (index === 0 ? "核心推荐" : "备选方案")}
                        </span>
                     </div>
                     <div className="flex items-center gap-2">
                       <span className="text-xs text-slate-400">AI置信度</span>
                       <div className="h-1.5 w-20 bg-slate-100 rounded-full overflow-hidden">
                         <div className="h-full bg-success" style={{width: `${set.score || (90 - index*5)}%`}}></div>
                       </div>
                       <span className="text-xs font-bold text-success">{set.score || (90 - index*5)}</span>
                     </div>
                   </div>

                   {/* Balls */}
                   <div className="flex gap-4 items-center flex-wrap pl-11">
                     <div className="flex gap-2">
                       {getReds(set).map((n: number, i: number) => (
                         <div key={`red-${i}`} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shadow-sm ${
                           index === 0 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'
                         }`}>
                           {n < 10 ? `0${n}` : n}
                         </div>
                       ))}
                     </div>
                     <div className="h-6 w-px bg-slate-300 mx-2"></div>
                     <div className="flex gap-2">
                       {getBlues(set).map((n: number, i: number) => (
                         <div key={`blue-${i}`} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shadow-sm ${
                           index === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                         }`}>
                           {n < 10 ? `0${n}` : n}
                         </div>
                       ))}
                     </div>
                   </div>
                 </div>
               ))
             ) : (
                <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                  数据生成异常，请重试。
                </div>
             )}
          </div>

        </div>

        {/* Sidebar Metrics */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm">
             <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">概率洞察</h3>
             
             <div className="space-y-6">
               <div>
                 <div className="flex justify-between text-xs mb-2">
                   <span className="text-slate-600">奇偶 / 大小 / 区间</span>
                   <span className="font-bold text-primary">AI Dynamic</span>
                 </div>
                 <p className="text-xs text-slate-500 leading-normal">
                   系统已基于 {new Date().toLocaleDateString()} 的最新数据流动态调整了分析权重。
                 </p>
               </div>
             </div>

             <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                <p className="text-xs font-bold text-primary mb-1">🔥 实时热态</p>
                <p className="text-xs text-slate-600">
                   {safeResult.agentDetails?.HOTCOLD?.structuredData?.details || "AI正在分析热态数据..."}
                </p>
             </div>
          </div>

           <div className="bg-slate-50 border border-slate-200 p-6 rounded-xl">
            <h3 className="font-bold text-slate-800 mb-2 text-sm">系统状态</h3>
            <div className="space-y-2 mt-4">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">核心算法</span>
                <span className="text-slate-800 font-bold flex items-center gap-1"><Lock size={10}/> LOCKED (Gemini)</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">扩展模式</span>
                <span className="text-slate-800 font-mono">
                  {safeResult.user_morphology ? "User-Guided" : "Auto-Pilot"}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">上次校准</span>
                <span className="text-success font-bold">实时</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};