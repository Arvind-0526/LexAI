
import { AnalysisResult } from "../types";
import { GeminiService } from "./geminiService";

export class LegalEngine {
  private gemini: GeminiService;

  constructor() {
    this.gemini = new GeminiService();
  }

  private runRuleBasedCheck(a: string, b: string): { triggered: string[], score: number } {
    const triggered: string[] = [];
    let score = 0;

    const lowerA = a.toLowerCase();
    const lowerB = b.toLowerCase();

    // 1. Modality Conflict
    const pos = ['shall', 'must', 'required to', 'obligated to'];
    const neg = ['shall not', 'may not', 'prohibited', 'must not', 'forbidden'];

    const conflict1 = pos.some(m => lowerA.includes(m)) && neg.some(m => lowerB.includes(m));
    const conflict2 = pos.some(m => lowerB.includes(m)) && neg.some(m => lowerA.includes(m));

    if (conflict1 || conflict2) {
      triggered.push("Rule: Direct Modality Conflict (Mandatory vs Prohibited)");
      score += 0.5;
    }

    // 2. Numerical Mismatches
    const extractNumbers = (str: string): string[] => str.match(/\d+(?:,\d+)*(?:\.\d+)?/g) || [];
    const numsA = extractNumbers(a);
    const numsB = extractNumbers(b);
    
    if (numsA.length > 0 && numsB.length > 0) {
      const distinct = numsA.filter(n => !numsB.includes(n));
      if (distinct.length > 0 && (lowerA.includes('$') || lowerA.includes('fee') || lowerA.includes('price'))) {
        triggered.push("Rule: Numerical Discrepancy in Financial context");
        score += 0.3;
      }
    }

    // 3. Temporal Sequential Logic
    if ((lowerA.includes('before') && lowerB.includes('after')) || (lowerA.includes('prior') && lowerB.includes('subsequent'))) {
      if (lowerA.split(' ').some(w => lowerB.includes(w) && w.length > 4)) { // Basic context match
        triggered.push("Rule: Potential Chronological Inconsistency");
        score += 0.2;
      }
    }

    return { triggered, score: Math.min(score, 1.0) };
  }

  async analyze(clauseA: string, clauseB: string): Promise<AnalysisResult> {
    // 1. Symbolic Reasoning (Local, 0 tokens)
    const ruleResult = this.runRuleBasedCheck(clauseA, clauseB);

    // 2. Transformer Analysis (Remote, Optimized)
    const semanticReasoning = await this.gemini.analyzeSemanticContradiction(clauseA, clauseB);
    
    // 3. Hybrid Fusion
    const conflictKeywords = ['contradict', 'conflict', 'inconsistent', 'clash', 'cannot coexist'];
    const aiDetected = conflictKeywords.some(k => semanticReasoning.toLowerCase().includes(k));
    
    const isContradiction = aiDetected || ruleResult.score >= 0.5;
    let finalScore = isContradiction ? (0.6 + ruleResult.score * 0.4) : (ruleResult.score * 0.5);

    return {
      contradictionFound: isContradiction,
      score: finalScore,
      rulesTriggered: ruleResult.triggered,
      explanation: isContradiction 
        ? "Potential conflict identified through hybrid analysis." 
        : "No significant contradictions found in structural or semantic audit.",
      semanticAnalysis: semanticReasoning
    };
  }
}
