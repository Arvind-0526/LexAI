
export type Role = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: Date;
  isAnalysis?: boolean;
}

export interface AnalysisResult {
  contradictionFound: boolean;
  score: number; // 0 to 1
  rulesTriggered: string[];
  explanation: string;
  semanticAnalysis: string;
}

export interface ClausePair {
  clauseA: string;
  clauseB: string;
}
