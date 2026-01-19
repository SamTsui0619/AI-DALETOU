import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Save, CheckCircle, AlertCircle, Loader2, Server, Globe } from 'lucide-react';
import { API_KEYS, saveKeysToStorage } from '../constants';
import { verifyProviderConnection } from '../services/llmService';

interface KeyFormState {
  key: string;
  extra: string;
}

interface VerificationStatus {
  loading: boolean;
  success?: boolean;
  message?: string;
}

export const Keys: React.FC = () => {
  // Local state for form inputs
  const [formState, setFormState] = useState<{ [key: string]: KeyFormState }>({
    GEMINI: { key: '', extra: '' },
    DEEPSEEK: { key: '', extra: '' },
    KIMI: { key: '', extra: '' },
    DOUBAO: { key: '', extra: '' },
    BAIDU: { key: '', extra: '' },
    TENCENT: { key: '', extra: '' },
  });

  const [visibility, setVisibility] = useState<{ [key: string]: boolean }>({});
  const [status, setStatus] = useState<{ [key: string]: VerificationStatus }>({});

  // Initialize from global API_KEYS on mount
  useEffect(() => {
    setFormState({
      GEMINI: { key: API_KEYS.GEMINI, extra: '' },
      DEEPSEEK: { key: API_KEYS.DEEPSEEK, extra: '' },
      KIMI: { key: API_KEYS.KIMI, extra: '' },
      DOUBAO: { key: API_KEYS.DOUBAO, extra: '' },
      BAIDU: { key: API_KEYS.BAIDU_API, extra: API_KEYS.BAIDU_SECRET },
      TENCENT: { key: API_KEYS.TENCENT_KEY, extra: API_KEYS.TENCENT_ID },
    });
  }, []);

  const handleInputChange = (provider: string, field: 'key' | 'extra', value: string) => {
    setFormState(prev => ({
      ...prev,
      [provider]: { ...prev[provider], [field]: value }
    }));
    // Reset status on edit
    if (status[provider]) {
        setStatus(prev => ({ ...prev, [provider]: { loading: false } }));
    }
  };

  const toggleVisibility = (provider: string) => {
    setVisibility(prev => ({ ...prev, [provider]: !prev[provider] }));
  };

  const handleSaveAndVerify = async (provider: string, providerCode: string) => {
    // 1. Update verification UI
    setStatus(prev => ({ ...prev, [providerCode]: { loading: true } }));

    // 2. Perform Verification
    const currentData = formState[providerCode];
    const isConnected = await verifyProviderConnection(providerCode, currentData.key, currentData.extra);

    setStatus(prev => ({ 
        ...prev, 
        [providerCode]: { 
            loading: false, 
            success: isConnected,
            message: isConnected ? "连接成功" : "连接失败，请检查 Key"
        } 
    }));

    // 3. Save ALL keys to storage (to persist the change)
    // We map form state back to the API_KEYS structure
    const newKeys = {
        GEMINI: formState.GEMINI.key,
        DEEPSEEK: formState.DEEPSEEK.key,
        KIMI: formState.KIMI.key,
        DOUBAO: formState.DOUBAO.key,
        BAIDU_API: formState.BAIDU.key,
        BAIDU_SECRET: formState.BAIDU.extra,
        TENCENT_ID: formState.TENCENT.extra,
        TENCENT_KEY: formState.TENCENT.key,
    };
    saveKeysToStorage(newKeys);
  };

  const providers = [
    { code: 'GEMINI', name: 'Google Gemini', desc: '核心兜底 / 联网搜索', icon: Globe, color: 'text-blue-500', bg: 'bg-blue-50' },
    { code: 'DEEPSEEK', name: 'DeepSeek', desc: '主推理模型 (V3)', icon: Server, color: 'text-indigo-500', bg: 'bg-indigo-50' },
    { code: 'KIMI', name: 'Moonshot Kimi', desc: '长文本上下文支持', icon: Server, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { code: 'DOUBAO', name: '豆包 Doubao', desc: '字节跳动火山引擎', icon: Server, color: 'text-red-500', bg: 'bg-red-50' },
    { code: 'BAIDU', name: '百度千帆', desc: '文心一言 3.5/4.0', icon: Server, color: 'text-sky-500', bg: 'bg-sky-50', hasExtra: true, extraLabel: 'Secret Key' },
    { code: 'TENCENT', name: '腾讯云混元', desc: 'HunYuan Pro', icon: Server, color: 'text-purple-500', bg: 'bg-purple-50', hasExtra: true, extraLabel: 'APP ID' },
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto pb-20">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-800">计算节点配置</h2>
        <p className="text-slate-500 mt-2">
          请手动输入各模型的 API Key。配置将保存在您的浏览器本地 (Local Storage)，不会上传至任何服务器。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {providers.map((p) => {
          const st = status[p.code] || { loading: false };
          const isSuccess = st.success === true;
          const isError = st.success === false;
          
          return (
            <div key={p.code} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
              {/* Status Indicator Bar */}
              <div className={`absolute top-0 left-0 w-1.5 h-full transition-colors duration-500 ${
                  isSuccess ? 'bg-success' : isError ? 'bg-danger' : 'bg-slate-200'
              }`} />

              <div className="pl-4">
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${p.bg} ${p.color}`}>
                      <p.icon size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{p.name}</h3>
                      <p className="text-xs text-slate-400">{p.desc}</p>
                    </div>
                  </div>
                  
                  {/* Traffic Light Status */}
                  <div className="flex flex-col items-end">
                    {st.loading ? (
                        <Loader2 className="animate-spin text-primary" size={20} />
                    ) : (
                        <div className={`w-4 h-4 rounded-full shadow-inner border transition-colors duration-500 ${
                            isSuccess ? 'bg-success border-success' : 
                            isError ? 'bg-danger border-danger' : 
                            'bg-slate-200 border-slate-300'
                        }`} />
                    )}
                    {st.message && (
                        <span className={`text-[10px] font-bold mt-1 ${isSuccess ? 'text-success' : 'text-danger'}`}>
                            {isSuccess ? '已连接' : '连接失败'}
                        </span>
                    )}
                  </div>
                </div>

                {/* Inputs */}
                <div className="space-y-3">
                    {/* Extra Field (AppID/Secret) */}
                    {p.hasExtra && (
                        <div className="relative">
                            <input
                                type="text"
                                placeholder={p.extraLabel}
                                value={formState[p.code]?.extra || ''}
                                onChange={(e) => handleInputChange(p.code, 'extra', e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
                            />
                        </div>
                    )}

                    {/* Main Key Field */}
                    <div className="relative">
                        <input
                            type={visibility[p.code] ? "text" : "password"}
                            placeholder={p.code === 'GEMINI' ? "AIzaSy... (必需)" : "sk-..."}
                            value={formState[p.code]?.key || ''}
                            onChange={(e) => handleInputChange(p.code, 'key', e.target.value)}
                            className={`w-full bg-slate-50 border rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-primary/50 outline-none transition-all pr-8 ${
                                isError ? 'border-red-300 bg-red-50/50' : 'border-slate-200'
                            }`}
                        />
                        <button 
                            onClick={() => toggleVisibility(p.code)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            {visibility[p.code] ? <EyeOff size={14}/> : <Eye size={14}/>}
                        </button>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 flex justify-end">
                    <button
                        onClick={() => handleSaveAndVerify(p.code, p.code)}
                        disabled={st.loading}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                            isSuccess 
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-slate-800 text-white hover:bg-slate-900 shadow-lg shadow-slate-200'
                        }`}
                    >
                        {st.loading ? '测试中...' : isSuccess ? '保存并重测' : '保存并验证'}
                        {!st.loading && (isSuccess ? <CheckCircle size={14} /> : <Save size={14} />)}
                    </button>
                </div>

              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 p-4 bg-amber-50 border border-amber-100 rounded-xl flex gap-3 items-start">
         <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={18} />
         <div className="text-xs text-amber-800 leading-relaxed">
            <strong>安全提示：</strong><br/>
            1. 如果 Gemini 连接失败，请确保开启了 VPN (全局模式)。<br/>
            2. DeepSeek 等国内模型通常不需要 VPN，但需要检查 API Key 余额。<br/>
            3. 所有密钥仅保存在您的浏览器中，清除缓存后需要重新输入。
         </div>
      </div>
    </div>
  );
};