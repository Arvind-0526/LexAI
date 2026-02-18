
import { GoogleGenAI } from "@google/genai";

// Strictly use the highest-quota model available
const MODEL_NAME = 'gemini-3-flash-preview';

export class GeminiService {
  private ai: GoogleGenAI;
  // Simple in-memory cache to avoid redundant API calls for identical clause pairs
  private analysisCache = new Map<string, string>();

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async analyzeSemanticContradiction(clauseA: string, clauseB: string): Promise<string> {
    const cacheKey = btoa(clauseA.slice(0, 100) + clauseB.slice(0, 100));
    if (this.analysisCache.has(cacheKey)) {
      console.log("LexGuard: Returning cached analysis result.");
      return this.analysisCache.get(cacheKey)!;
    }

    const prompt = `
      Compare these 2 legal clauses for contradictions. 
      Output should be strictly professional and concise (max 150 words).
      
      Clause 1: "${clauseA}"
      Clause 2: "${clauseB}"
      
      Analyze: Obligations, Scope, and Timing. State clearly if they conflict.
    `;

    try {
      console.log(`LexGuard: Calling ${MODEL_NAME} (TPM Optimized)...`);
      const response = await this.ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          temperature: 0.1,
          maxOutputTokens: 400, // Token management for low TPM
          systemInstruction: "You are a concise legal auditor. Identify conflicts quickly and clearly."
        }
      });

      const result = response.text || "Analysis inconclusive.";
      this.analysisCache.set(cacheKey, result);
      return result;
    } catch (error: any) {
      console.error("LexGuard Analysis Error:", error);
      if (error.message?.includes("429")) {
        throw new Error("API Limit Reached (429). Please wait 60 seconds. Tip: Gemini 3 Flash has better limits than Pro.");
      }
      throw new Error(`Analysis error: ${error.message}`);
    }
  }

  async generalLegalAdvocate(query: string, history: {role: string, content: string}[]): Promise<string> {
    try {
      // Map history to Gemini format, keeping only the last 4 messages to save tokens (TPM management)
      const geminiHistory = history
        .slice(-4) 
        .filter(h => h.role !== 'system')
        .map(h => ({
          role: (h.role === 'user' ? 'user' : 'model') as 'user' | 'model',
          parts: [{ text: h.content }]
        }));

      const chat = this.ai.chats.create({
        model: MODEL_NAME,
        history: geminiHistory,
        config: {
          maxOutputTokens: 300, // Keep chat responses short to save TPM
          systemInstruction: "You are LexGuard AI. Be helpful but very concise. Direct clause analysis to the specialized tool in the sidebar."
        }
      });

      const result = await chat.sendMessage({ message: query });
      return result.text || "No response generated.";
    } catch (error: any) {
      console.error("LexGuard Chat Error:", error);
      if (error.message?.includes("429")) {
        throw new Error("Chat Rate Limit Reached. Please wait a moment.");
      }
      throw new Error("Connection error.");
    }
  }
}
