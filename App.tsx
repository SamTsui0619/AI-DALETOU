import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Worktable } from './pages/Worktable';
import { Report } from './pages/Report';
import { Keys } from './pages/Keys';
import { loadGlobalConfig } from './constants';
import { Loader2, ShieldCheck } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setView] = useState('dashboard');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isConfigLoaded, setIsConfigLoaded] = useState(false);

  // 在组件挂载时加载并解密配置
  useEffect(() => {
    const initApp = async () => {
      await loadGlobalConfig();
      // 人为延迟一点点，让加载动画不至于一闪而过
      setTimeout(() => setIsConfigLoaded(true), 500);
    };
    initApp();
  }, []);

  if (!isConfigLoaded) {
    return (
      <div className="h-screen w-full bg-slate-50 flex flex-col items-center justify-center text-slate-600 gap-4">
        <div className="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center animate-in fade-in zoom-in duration-300">
           <Loader2 size={40} className="text-primary animate-spin mb-4" />
           <h2 className="text-lg font-bold text-slate-800">正在初始化安全环境...</h2>
           <p className="text-sm text-slate-400 mt-2 flex items-center gap-2">
             <ShieldCheck size={14} />
             正在解密本地配置
           </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-background text-slate-800 overflow-hidden animate-in fade-in duration-500">
      <Sidebar currentView={currentView} setView={setView} />
      <main className="flex-1 h-full overflow-hidden relative">
        
        {/* Dashboard */}
        <div className={`h-full w-full overflow-y-auto ${currentView === 'dashboard' ? 'block' : 'hidden'}`}>
          <Dashboard />
        </div>

        {/* Worktable - Kept mounted to preserve input data and analysis logs */}
        <div className={`h-full w-full ${currentView === 'worktable' ? 'block' : 'hidden'}`}>
          <Worktable setView={setView} setAnalysisResult={setAnalysisResult} />
        </div>

        {/* Report */}
        <div className={`h-full w-full overflow-y-auto ${currentView === 'report' ? 'block' : 'hidden'}`}>
          <Report analysisResult={analysisResult} />
        </div>

        {/* Keys */}
        <div className={`h-full w-full overflow-y-auto ${currentView === 'keys' ? 'block' : 'hidden'}`}>
          <Keys />
        </div>
        
        {/* Settings */}
        <div className={`h-full w-full overflow-y-auto ${currentView === 'settings' ? 'block' : 'hidden'}`}>
           <div className="p-8 max-w-4xl mx-auto">
             <h2 className="text-2xl font-bold mb-4">系统设置</h2>
             <p className="text-slate-500">更多高级配置项即将上线...</p>
           </div>
        </div>

      </main>
    </div>
  );
};

export default App;