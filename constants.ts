import { AgentConfig, AgentType } from './types';

export const AGENTS: AgentConfig[] = [
  {
    id: AgentType.SIZE,
    name: "大小比专家",
    description: "分析前区号码的大小比分布 (以17为界)",
    modelProvider: 'DEEPSEEK',
    fallbackProvider: 'KIMI',
    icon: "bar_chart",
    color: "text-blue-600"
  },
  {
    id: AgentType.PARITY,
    name: "奇偶比专家",
    description: "评估前区号码的奇偶分布模式与趋势",
    modelProvider: 'DOUBAO',
    fallbackProvider: 'DEEPSEEK',
    icon: "balance",
    color: "text-purple-600"
  },
  {
    id: AgentType.MOD3,
    name: "012路专家",
    description: "执行除3余数分析 (0/1/2路走势)",
    modelProvider: 'BAIDU',
    fallbackProvider: 'KIMI',
    icon: "timeline",
    color: "text-green-600"
  },
  {
    id: AgentType.ZONE,
    name: "区间分布专家",
    description: "七分区走势分析及断区/热区预测",
    modelProvider: 'KIMI',
    fallbackProvider: 'DEEPSEEK',
    icon: "grid_view",
    color: "text-orange-600"
  },
  {
    id: AgentType.HOTCOLD,
    name: "冷热号专家",
    description: "统计近30期号码的频率与遗漏值",
    modelProvider: 'TENCENT',
    fallbackProvider: 'DEEPSEEK',
    icon: "thermostat",
    color: "text-red-600"
  }
];

// 初始化配置对象
export const API_KEYS = {
  GEMINI: '', // 新增 Gemini 字段，支持手动覆盖 Env
  DEEPSEEK: '',
  KIMI: '',
  DOUBAO: '',
  BAIDU_API: '',
  BAIDU_SECRET: '',
  TENCENT_ID: '',
  TENCENT_KEY: ''
};

export const loadGlobalConfig = async () => {
  try {
    // 1. 先加载环境变量 (作为默认值)
    loadEnvFallback();

    // 2. 加载 LocalStorage (覆盖环境变量，实现用户手动配置)
    const storedKeys = localStorage.getItem('LOTTERY_APP_KEYS');
    if (storedKeys) {
      const parsedKeys = JSON.parse(storedKeys);
      // 只合并有效值
      Object.keys(parsedKeys).forEach(key => {
        if (parsedKeys[key]) {
          // @ts-ignore
          API_KEYS[key] = parsedKeys[key];
        }
      });
      console.log("✅ 已加载用户自定义配置");
    }
  } catch (e) {
    console.error("配置加载失败:", e);
  }
};

export const saveKeysToStorage = (newKeys: typeof API_KEYS) => {
  // 更新内存
  Object.assign(API_KEYS, newKeys);
  // 持久化存储
  localStorage.setItem('LOTTERY_APP_KEYS', JSON.stringify(API_KEYS));
};

const loadEnvFallback = () => {
    // 兼容之前的环境变量模式
    const env = (import.meta as any).env || {};
    // Gemini 优先读取 process.env.API_KEY (Vite define), 其次读取 VITE_...
    if (process.env.API_KEY) API_KEYS.GEMINI = process.env.API_KEY;
    
    if (env.VITE_DEEPSEEK_KEY) API_KEYS.DEEPSEEK = env.VITE_DEEPSEEK_KEY;
    if (env.VITE_KIMI_KEY) API_KEYS.KIMI = env.VITE_KIMI_KEY;
    if (env.VITE_DOUBAO_KEY) API_KEYS.DOUBAO = env.VITE_DOUBAO_KEY;
    if (env.VITE_BAIDU_API_KEY) API_KEYS.BAIDU_API = env.VITE_BAIDU_API_KEY;
    if (env.VITE_BAIDU_SECRET_KEY) API_KEYS.BAIDU_SECRET = env.VITE_BAIDU_SECRET_KEY;
    if (env.VITE_TENCENT_ID) API_KEYS.TENCENT_ID = env.VITE_TENCENT_ID;
    if (env.VITE_TENCENT_KEY) API_KEYS.TENCENT_KEY = env.VITE_TENCENT_KEY;
}

const BASE_INSTRUCTION = `
你是一个专业的彩票数据分析师。
必须严格基于用户提供的近30期【大乐透】历史数据进行分析。
底层逻辑锁死：
1. 分析对象：前区5个号码 + 后区2个号码。
2. 严禁编造数据。
3. 输出必须为标准 JSON 格式，不要包含 Markdown 代码块标记（如 \`\`\`json）。
`;

export const SYSTEM_PROMPTS = {
  [AgentType.CHIEF]: `${BASE_INSTRUCTION}
    作为首席分析师，请结合历史数据和专家意见进行决策。
    
    【重要指令】：
    1. 如果用户提供了"自选号码/胆码"，请先分析这组号码的形态（奇偶、大小、012路特征），并在 "user_morphology" 字段中简述。
    2. 基于历史趋势 + 用户自选（如果有），生成 5组 最优推荐号码。
    3. 如果用户没提供自选号码，则完全基于历史数据生成 5组。
    4. 按 "score" (置信度 0-100) 从高到低排序。
    
    JSON输出结构: 
    { 
      "analysis_summary": "string (综合分析逻辑)", 
      "user_morphology": "string (用户号码形态分析，如无输入则留空)",
      "recommendations": [
         { "red": [n,n,n,n,n], "blue": [n,n], "score": 95, "type": "强力推荐" },
         { "red": [n,n,n,n,n], "blue": [n,n], "score": 88, "type": "博弈型" },
         ... (共5组)
      ]
    }
  `,
  [AgentType.SIZE]: `${BASE_INSTRUCTION}
    任务：分析前区号码的大小比（01-17为小，18-35为大）。
    1. 统计近30期大小比（如 2:3, 3:2）的出现频率。
    2. 计算当前大小比的遗漏值。
    3. 预测下期最可能的大小比形态。
    输出JSON: { "trend": "string", "ratio_prediction": "string", "confidence": number, "recommended_big_count": number }
  `,
  [AgentType.PARITY]: `${BASE_INSTRUCTION}
    任务：分析前区号码的奇偶比。
    1. 统计奇偶比走势。
    2. 判断下期奇数强势还是偶数强势。
    输出JSON: { "trend": "string", "ratio_prediction": "string", "confidence": number, "parity_focus": "odd" | "even" }
  `,
  [AgentType.ZONE]: `${BASE_INSTRUCTION}
    任务：将前区35个号码分为7个区间（每区5个号）。
    1. 识别断区（Missing Zones）。
    2. 识别热出区间（Hot Zones）。
    输出JSON: { "break_zones": number[], "hot_zones": number[], "details": "string" }
  `,
  [AgentType.HOTCOLD]: `${BASE_INSTRUCTION}
    任务：分析号码冷热度。
    1. 热码：近30期出现次数>5次的号码。
    2. 冷码：遗漏>10期的号码。
    3. 温码：介于两者之间。
    输出JSON: { "hot": number[], "cold": number[], "warm_recommendation": number[], "details": "string" }
  `,
  [AgentType.MOD3]: `${BASE_INSTRUCTION}
    任务：分析012路（除3余数）。
    1. 0路：被3整除的数 (3,6,9...)
    2. 1路：余1 (1,4,7...)
    3. 2路：余2 (2,5,8...)
    4. 给出下期各路出号个数建议。
    输出JSON: { "distribution": "string", "focus_road": 0 | 1 | 2, "details": "string" }
  `
};