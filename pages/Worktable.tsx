import React, { useState } from 'react';
import { AGENTS } from '../constants';
import { AgentType, AgentStatus, AnalysisResult, LogEntry } from '../types';
import { callAgentAPI, fetchLotteryDataFromWeb } from '../services/llmService';
import { Play, Cpu, CheckCircle2, Loader2, Globe, AlertTriangle, PenTool } from 'lucide-react';

interface WorktableProps {
  setView: (view: string) => void;
  setAnalysisResult: (result: any) => void;
}

export const Worktable: React.FC<WorktableProps> = ({ setView, setAnalysisResult }) => {
  const [dataInput, setDataInput] = useState("");
  const [userNumbers, setUserNumbers] = useState(""); // New state for manual input
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [agentResults, setAgentResults] = useState<Record<string, AnalysisResult>>({});
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = (source: AgentType, message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [{
      id: Math.random().toString(36),
      timestamp: new Date().toLocaleTimeString(),
      source,
      message,
      type
    }, ...prev]);
  };

  const handleFetchLatest = async () => {
    setIsFetching(true);
    addLog(AgentType.CHIEF, "正在连接 Gemini Pro 搜索工具获取最新大乐透数据...", "info");
    try {
      const data = await fetchLotteryDataFromWeb();
      if (!data || data.includes("无法获取")) {
          throw new Error("Search returned empty");
      }
      setDataInput(data);
      addLog(AgentType.CHIEF, "数据获取成功。请检查格式。", "success");
    } catch (e) {
      addLog(AgentType.CHIEF, "联网搜索不可用，请手动输入或粘贴历史数据。", "error");
    } finally {
      setIsFetching(false);
    }
  };

  const runAnalysis = async () => {
    if (!dataInput.trim() || dataInput.length < 50) {
      alert("请先输入足够的历史数据 (至少30期)");
      return;
    }

    setIsAnalyzing(true);
    setAgentResults({});
    setLogs([]);
    
    // --- Extract Issue Number Logic (Max Value Strategy) ---
    let lastIssue = "未知";
    let targetIssue = "未知";
    try {
      const lines = dataInput.trim().split('\n');
      const foundIssues: number[] = [];

      lines.forEach(line => {
        const looksLikeData = /\d{2}\s+\d{2}/.test(line) || /[\+,\-]\s*\d{2}/.test(line) || /前区/.test(line);

        if (looksLikeData) {
          const match = line.match(/(?:^|[^0-9])(\d{5,7})(?:[^0-9]|$)/);
          if (match) {
             const num = parseInt(match[1], 10);
             if (num > 10000) {
               foundIssues.push(num);
             }
          }
        }
      });

      if (foundIssues.length > 0) {
        const maxIssue = Math.max(...foundIssues);
        lastIssue = maxIssue.toString();
        targetIssue = (maxIssue + 1).toString();
      } else {
        const allNums = dataInput.match(/(?<!\d)\d{5,7}(?!\d)/g);
        if (allNums && allNums.length > 0) {
           const maxVal = Math.max(...allNums.map(n => parseInt(n, 10)));
           lastIssue = maxVal.toString();
           targetIssue = (maxVal + 1).toString();
        }
      }
    } catch (e) {
      console.warn("Issue parsing error", e);
    }
    // ----------------------------------
    
    addLog(AgentType.CHIEF, `多模型协同引擎启动。目标：第 ${targetIssue} 期 (基于历史: ${lastIssue})。`, "info");
    
    // Initialize agents
    const initialResults: Record<string, AnalysisResult> = {};
    AGENTS.forEach(agent => {
      initialResults[agent.id] = {
        agentId: agent.id,
        timestamp: Date.now(),
        rawOutput: "",
        status: AgentStatus.THINKING,
        confidence: 0
      };
    });
    setAgentResults(initialResults);

    const collectedResults: any = {};

    // 1. Sequential Execution of 5 Specialist Agents (To prevent Rate Limiting)
    for (const agent of AGENTS) {
      try {
        addLog(agent.id, `启动 ${agent.name} 任务...`, "info");
        
        // Use a small delay before starting to avoid hammering APIs
        await new Promise(r => setTimeout(r, 500));

        const result = await callAgentAPI(agent.id, dataInput, null);

        if (result.error) {
           // If it returned a structured error object
           setAgentResults(prev => ({
            ...prev,
            [agent.id]: { 
                ...prev[agent.id], 
                status: AgentStatus.ERROR, 
                rawOutput: result.details || "Unknown Error" 
            }
          }));
          addLog(agent.id, `${agent.name} 异常: ${result.details?.substring(0, 50)}...`, "error");
        } else {
            // Success
            if (result._warning) addLog(agent.id, result._warning, "warning");
            collectedResults[agent.id] = result;

            setAgentResults(prev => ({
              ...prev,
              [agent.id]: {
                ...prev[agent.id],
                rawOutput: JSON.stringify(result, null, 2),
                structuredData: result,
                status: AgentStatus.COMPLETED,
                confidence: result.confidence || 0.85,
                usedProvider: result._warning ? 'GEMINI (Fallback)' : agent.modelProvider
              }
            }));
            addLog(agent.id, `${agent.name} 分析完成`, "success");
        }

      } catch (e: any) {
        setAgentResults(prev => ({
          ...prev,
          [agent.id]: { ...prev[agent.id], status: AgentStatus.ERROR, rawOutput: e.message }
        }));
        addLog(agent.id, `${agent.name} 异常: ${e.message}`, "error");
      }
    }
    
    // 2. Chief Agent Synthesis
    addLog(AgentType.CHIEF, "专家分析结束。Chief Analyst 正在进行全维度综合决策...", "info");
    
    try {
      const summaryContext = JSON.stringify(collectedResults);
      
      // Construct prompt with BOTH historical data AND user manual input
      let finalPrompt = `【历史数据】:\n${dataInput}\n\n`;
      finalPrompt += `【专家分析结果】:\n${summaryContext}\n\n`;
      
      if (userNumbers.trim()) {
        finalPrompt += `【用户自选/胆码】 (请重点参考并分析其形态):\n${userNumbers}\n\n`;
        addLog(AgentType.CHIEF, "检测到用户自选号码，正在进行形态校验与扩展...", "warning");
      } else {
        finalPrompt += `【用户自选】: 无。请全权负责计算。\n\n`;
      }
      
      finalPrompt += `当前预测目标期数：${targetIssue}`;
      
      // Allow slight delay for Chief
      await new Promise(r => setTimeout(r, 1000));

      let finalDecision = await callAgentAPI(AgentType.CHIEF, finalPrompt, null);
      
      // Handle potential error from Chief
      if (finalDecision.error) {
          throw new Error(finalDecision.details);
      }

      // Robust checking for result format
      if (!finalDecision || !finalDecision.recommendations) {
         console.warn("Legacy format detected, attempting conversion...");
         // Fallback if model returns old format
         if (finalDecision.recommendation) {
            finalDecision.recommendations = [finalDecision.recommendation.setA, finalDecision.recommendation.setB];
         }
      }

      setAnalysisResult({
        timestamp: Date.now(),
        lastIssue: lastIssue,
        targetIssue: targetIssue,
        agentDetails: agentResults,
        recommendations: finalDecision.recommendations, // List of 5
        user_morphology: finalDecision.user_morphology, // Morphology analysis
        analysis_summary: finalDecision.analysis_summary 
      });
  
      addLog(AgentType.CHIEF, "真实AI推理完成。决策报告已生成。", "success");
      setTimeout(() => {
        setView('report');
      }, 1500);

    } catch (e: any) {
      console.error(e);
      addLog(AgentType.CHIEF, `综合决策生成失败: ${e.message}`, "error");
      // Even if failed, if we have partial results, maybe stay on worktable?
      // Or alert user.
      alert(`决策生成失败，请查看日志。\n错误: ${e.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* Left: Data Input & Controls */}
      <div className="w-1/3 border-r border-slate-200 bg-white flex flex-col min-w-[320px]">
        
        {/* Section 1: Historical Data Source */}
        <div className="flex-1 flex flex-col border-b border-slate-200">
            <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg">database</span>
                历史数据源 (AI基准)
            </h2>
            <p className="text-slate-400 text-[10px] mt-0.5">请粘贴近30期开奖记录</p>
            </div>
            <div className="flex-1 relative p-4">
            <textarea
                value={dataInput}
                onChange={(e) => setDataInput(e.target.value)}
                className="w-full h-full bg-slate-50 border border-slate-200 rounded-lg p-3 font-mono text-xs text-slate-600 focus:ring-2 focus:ring-primary focus:border-transparent resize-none shadow-sm"
                placeholder="23050: 01 02 03 04 05 + 01 02..."
            />
            </div>
        </div>

        {/* Section 2: User Manual Input (Separate) */}
        <div className="h-40 flex flex-col bg-amber-50/30 border-b border-slate-200">
            <div className="p-3 border-b border-amber-100/50 flex justify-between items-center">
            <h2 className="text-sm font-bold text-amber-800 flex items-center gap-2">
                <PenTool size={16} />
                手动指定号码 (可选)
            </h2>
            <span className="text-[10px] px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">AI将扩展计算</span>
            </div>
            <div className="flex-1 p-3">
            <textarea
                value={userNumbers}
                onChange={(e) => setUserNumbers(e.target.value)}
                className="w-full h-full bg-white border border-amber-200 rounded-lg p-3 font-mono text-sm text-slate-700 placeholder:text-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none"
                placeholder="在此输入您的心水号码/胆码...&#10;例如: 05 18 29"
            />
            </div>
        </div>

        {/* Controls */}
        <div className="p-4 bg-white space-y-3">
          <button
            onClick={handleFetchLatest}
            disabled={isFetching || isAnalyzing}
            className="w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-primary disabled:opacity-50"
          >
            {isFetching ? <Loader2 className="animate-spin" size={14}/> : <Globe size={14} />}
            {isFetching ? "搜索中..." : "联网获取历史数据"}
          </button>
          <button
            onClick={runAnalysis}
            disabled={isAnalyzing}
            className={`w-full py-3.5 rounded-xl font-bold text-md flex items-center justify-center gap-2 transition-all shadow-md ${
              isAnalyzing 
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                : 'bg-primary hover:bg-blue-700 text-white shadow-blue-500/25'
            }`}
          >
            {isAnalyzing ? <Loader2 className="animate-spin" /> : <Play fill="currentColor" size={18} />}
            {isAnalyzing ? 'AI集群正在运算...' : '开始运算 (生成5组)'}
          </button>
        </div>
      </div>

      {/* Middle: Agent Grid */}
      <div className="flex-1 p-8 overflow-y-auto bg-slate-50">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Cpu className="text-primary" />
          运算节点状态
        </h2>
        
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {AGENTS.map((agent) => {
            const result = agentResults[agent.id];
            const isThinking = result?.status === AgentStatus.THINKING;
            const isDone = result?.status === AgentStatus.COMPLETED;
            const isError = result?.status === AgentStatus.ERROR;

            return (
              <div 
                key={agent.id}
                className={`rounded-xl border p-5 transition-all duration-300 shadow-sm ${
                  isThinking 
                    ? 'bg-white border-primary/50 shadow-[0_0_15px_rgba(37,99,235,0.1)]' 
                    : isError 
                      ? 'bg-red-50 border-red-200'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-slate-50 ${agent.color}`}>
                      <span className="material-symbols-outlined">{agent.icon}</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{agent.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                           主: {agent.modelProvider}
                        </span>
                        {isDone && result.usedProvider?.includes('GEMINI') && (
                           <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-mono flex items-center gap-1">
                             <AlertTriangle size={10}/> 接管: Gemini
                           </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {isThinking && (
                    <span className="flex items-center gap-2 text-xs font-bold text-primary animate-pulse">
                      <Loader2 size={12} className="animate-spin" /> 运算中...
                    </span>
                  )}
                  {isDone && (
                    <span className="flex items-center gap-1 text-xs font-bold text-success bg-success/10 px-2 py-1 rounded">
                      <CheckCircle2 size={12} /> OK
                    </span>
                  )}
                </div>

                {/* Agent Output Preview */}
                <div className="h-32 bg-slate-50 rounded-lg p-3 overflow-hidden border border-slate-100 relative">
                  {isThinking ? (
                     <div className="w-full h-full flex items-center justify-center">
                       <div className="flex gap-1">
                         <div className="w-1.5 h-6 bg-primary/40 animate-pulse rounded-full"></div>
                         <div className="w-1.5 h-10 bg-primary/60 animate-pulse delay-75 rounded-full"></div>
                         <div className="w-1.5 h-8 bg-primary/80 animate-pulse delay-150 rounded-full"></div>
                       </div>
                     </div>
                  ) : isDone ? (
                    <pre className="text-[10px] text-slate-600 font-mono whitespace-pre-wrap leading-relaxed h-full overflow-y-auto">
                      {result.rawOutput}
                    </pre>
                  ) : isError ? (
                    <div className="text-red-500 text-xs p-2 overflow-y-auto h-full">
                       <span className="font-bold">运算失败:</span>
                       <br/>
                       {result.rawOutput}
                       <div className="mt-2 p-2 bg-red-100 rounded text-[9px] text-red-700">
                         <strong>诊断建议：</strong><br/>
                         1. 检查 API Key 是否配置正确 (API 密钥页面)。<br/>
                         2. 若使用 DeepSeek/OpenAI，请检查浏览器 CORS 限制 (建议在服务端运行或使用代理)。<br/>
                         3. 检查网络连接是否正常。
                       </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-400 text-xs">
                      等待分配任务...
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: System Logs */}
      <div className="w-80 border-l border-slate-200 bg-white flex flex-col min-w-[320px]">
        <div className="p-4 border-b border-slate-200 bg-slate-50">
          <h3 className="font-mono text-xs font-bold text-slate-500 uppercase tracking-wider">内核日志 (Real-Time)</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs">
          {logs.map((log) => (
            <div key={log.id} className="flex gap-2 animate-in fade-in slide-in-from-right-2 duration-300">
              <span className="text-slate-400 shrink-0">[{log.timestamp.split(' ')[0]}]</span>
              <div>
                <span className={`font-bold mr-2 ${
                  log.source === AgentType.CHIEF ? 'text-primary' : 'text-slate-700'
                }`}>
                  {log.source}:
                </span>
                <span className={`
                  ${log.type === 'error' ? 'text-danger' : 
                    log.type === 'success' ? 'text-success' : 
                    log.type === 'warning' ? 'text-amber-600' : 'text-slate-600'}
                `}>
                  {log.message}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};