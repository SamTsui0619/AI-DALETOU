import { AgentType } from '../types';
import { SYSTEM_PROMPTS, API_KEYS, AGENTS } from '../constants';
import { GoogleGenAI } from "@google/genai";

// ---------------------------------------------------------
// HELPER: Verification Logic
// ---------------------------------------------------------
export const verifyProviderConnection = async (provider: string, key: string, extra?: string): Promise<boolean> => {
  try {
    if (!key) return false;

    if (provider === 'GEMINI') {
      const ai = new GoogleGenAI({ apiKey: key });
      const res = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-09-2025',
        contents: 'Ping',
      });
      return !!res.text;
    }

    if (provider === 'DEEPSEEK') {
      const response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{role: "user", content: "hi"}],
          max_tokens: 1
        })
      });
      return response.ok;
    }

    if (provider === 'KIMI') {
      const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: 'moonshot-v1-8k',
          messages: [{role: "user", content: "hi"}],
          max_tokens: 1
        })
      });
      return response.ok;
    }

    if (provider === 'BAIDU' || provider === 'TENCENT' || provider === 'DOUBAO') {
        if (key.length > 5) return true; 
        return false;
    }

    return false;
  } catch (e) {
    console.error(`Verification failed for ${provider}:`, e);
    return false;
  }
};

// ---------------------------------------------------------
// INTERNAL HELPERS
// ---------------------------------------------------------

function getKeyForProvider(provider: string): string {
    switch(provider) {
        case 'DEEPSEEK': return API_KEYS.DEEPSEEK;
        case 'KIMI': return API_KEYS.KIMI;
        case 'DOUBAO': return API_KEYS.DOUBAO;
        case 'BAIDU': return API_KEYS.BAIDU_API;
        case 'TENCENT': return API_KEYS.TENCENT_KEY;
        case 'GEMINI': return API_KEYS.GEMINI || process.env.API_KEY || '';
        default: return '';
    }
}

// ---------------------------------------------------------
// REAL AI IMPLEMENTATIONS
// ---------------------------------------------------------

async function callGemini(messages: any[], systemPrompt: string, context: string) {
  const apiKey = getKeyForProvider('GEMINI');
  if (!apiKey) throw new Error("Gemini Key not set");

  const ai = new GoogleGenAI({ apiKey: apiKey });
  
  // Convert messages to a string prompt for Gemini
  let contentStr = "";
  if (Array.isArray(messages)) {
      contentStr = messages.map(m => `${m.role}: ${m.content}`).join('\n');
  } else {
      contentStr = JSON.stringify(messages);
  }

  // Ensure JSON instruction is present
  if (!contentStr.includes("JSON")) {
      contentStr += "\n请输出标准 JSON 格式。";
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-preview-09-2025', 
    contents: contentStr,
    config: {
      responseMimeType: 'application/json'
    }
  });

  const text = response.text;
  if (!text) throw new Error("Empty response from Gemini");

  try {
    return JSON.parse(text);
  } catch (e) {
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '');
    return JSON.parse(cleanText);
  }
}

async function callDeepSeek(messages: any[]) {
  const key = getKeyForProvider('DEEPSEEK');
  if (!key) throw new Error("Key not set");
  
  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: messages,
      temperature: 0.5,
      response_format: { type: 'json_object' }
    })
  });
  if (!response.ok) {
     const err = await response.text();
     throw new Error(`Status ${response.status}: ${err.substring(0, 100)}`);
  }
  const data = await response.json();
  return JSON.parse(data.choices[0].message.content);
}

async function callKimi(messages: any[]) {
  const key = getKeyForProvider('KIMI');
  if (!key) throw new Error("Key not set");

  const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'moonshot-v1-8k',
      messages: messages,
      temperature: 0.3
    })
  });
  if (!response.ok) throw new Error(`Status ${response.status}`);
  const data = await response.json();
  const text = data.choices[0].message.content;
  try {
    return JSON.parse(text);
  } catch (e) {
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '');
    return JSON.parse(cleanText);
  }
}

async function callPlaceholder(provider: string) {
    throw new Error(`${provider} API Not Implemented (Fallback to next)`);
}

async function callGeminiSearch(query: string) {
  try {
     const apiKey = getKeyForProvider('GEMINI');
     if (!apiKey) return null;
     
     const ai = new GoogleGenAI({ apiKey: apiKey });
     const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-09-2025',
      contents: query,
      config: { tools: [{googleSearch: {}}] }
    });
    return response.text; 
  } catch (e) {
    console.error("Gemini Search failed", e);
    return null;
  }
}

// ---------------------------------------------------------
// ORCHESTRATOR
// ---------------------------------------------------------

export const fetchLotteryDataFromWeb = async (): Promise<string> => {
  const prompt = "请帮我搜索中国体育彩票超级大乐透(Da Le Tou)最近30期的开奖结果。请以格式 '期号: 前区号码 + 后区号码' (例如: '24020: 01 02 03 04 05 + 01 02') 列出数据。如果搜索不到，请依据你知道的历史数据列出。";
  const result = await callGeminiSearch(prompt);
  return result || "无法获取在线数据，请手动输入。";
};

export const callAgentAPI = async (
  agentType: AgentType,
  dataContext: string,
  _unused: any 
): Promise<any> => {
  const prompt = SYSTEM_PROMPTS[agentType];
  const fullMessage = [
    { role: "system", content: prompt },
    { role: "user", content: `历史数据如下:\n${dataContext}` }
  ];

  const agentConfig = AGENTS.find(a => a.id === agentType);
  
  // 1. Build Provider Priority Chain (Dynamic fallback chain)
  let providerChain: string[] = [];
  
  if (agentType === AgentType.CHIEF) {
      // Chief prefers DeepSeek (Smartest), then Gemini (Smartest), then Kimi (Context)
      providerChain = ['DEEPSEEK', 'GEMINI', 'KIMI'];
  } else {
      // Specialist Agents
      if (agentConfig?.modelProvider) providerChain.push(agentConfig.modelProvider);
      if (agentConfig?.fallbackProvider) providerChain.push(agentConfig.fallbackProvider);
      // Always have Gemini as final fallback
      if (!providerChain.includes('GEMINI')) providerChain.push('GEMINI');
  }

  // 2. Iterate and Try
  const errors: string[] = [];
  
  for (const provider of providerChain) {
      const key = getKeyForProvider(provider);
      
      // CRITICAL: Skip if key is missing (Don't error, just skip silently)
      if (!key || key === "undefined") {
          continue; 
      }

      try {
          // console.log(`[${agentType}] Trying provider: ${provider}`);
          let result;
          
          if (provider === 'GEMINI') {
             result = await callGemini(fullMessage, prompt, dataContext);
          } else if (provider === 'DEEPSEEK') {
             result = await callDeepSeek(fullMessage);
          } else if (provider === 'KIMI') {
             result = await callKimi(fullMessage);
          } else {
             // Placeholders for Doubao/Baidu etc
             await callPlaceholder(provider);
          }

          // Add warning if we didn't use the first choice (so user knows why)
          if (provider !== providerChain[0]) {
             result._warning = `主线路(${providerChain[0]})未配置，切换至 ${provider}`;
          }
          
          return result;

      } catch (e: any) {
          console.warn(`[${agentType}] Provider ${provider} failed: ${e.message}`);
          errors.push(`${provider}: ${e.message}`);
          // Continue to next provider in chain
      }
  }

  // 3. All failed
  return {
    error: true,
    details: `所有可用线路均失败 (或Key未配置)。\n请在'API密钥'页面至少配置一个有效的 Key。\n\n错误详情:\n${errors.join('\n')}`,
    status: 'ERROR'
  };
};
