export enum AgentType {
  CHIEF = 'CHIEF',
  SIZE = 'SIZE',
  PARITY = 'PARITY',
  MOD3 = 'MOD3',
  ZONE = 'ZONE',
  HOTCOLD = 'HOTCOLD'
}

export enum AgentStatus {
  IDLE = 'IDLE',
  THINKING = 'THINKING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface AgentConfig {
  id: AgentType;
  name: string;
  description: string;
  modelProvider: 'DEEPSEEK' | 'KIMI' | 'DOUBAO' | 'BAIDU' | 'TENCENT' | 'GEMINI';
  icon: string;
  color: string;
  fallbackProvider?: 'DEEPSEEK' | 'KIMI'; // Failure backup
}

export interface AnalysisResult {
  agentId: AgentType;
  timestamp: number;
  rawOutput: string;
  structuredData?: any;
  status: AgentStatus;
  confidence: number;
  usedProvider?: string; // Which model actually did the work
}

export interface LogEntry {
  id: string;
  timestamp: string;
  source: AgentType;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface ApiKeyConfig {
  provider: string;
  key: string;
  extra?: string; // For AppID or SecretID
  isActive: boolean;
}