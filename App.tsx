
import React, { useState, useRef, useEffect } from 'react';
import { Message, ClausePair, AnalysisResult } from './types';
import { LegalEngine } from './services/legalEngine';
import { GeminiService } from './services/geminiService';
import AnalysisCard from './components/AnalysisCard';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello. I am LexGuard, your Hybrid Legal Advocate. I am ready to perform logic-based legal analysis. How can I assist you?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showClauseTool, setShowClauseTool] = useState(false);
  const [clausePair, setClausePair] = useState<ClausePair>({ clauseA: '', clauseB: '' });
  const [lastAnalysis, setLastAnalysis] = useState<AnalysisResult | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const engine = useRef<LegalEngine | null>(null);
  const gemini = useRef<GeminiService | null>(null);

  // Initialize services only once
  useEffect(() => {
    try {
      engine.current = new LegalEngine();
      gemini.current = new GeminiService();
    } catch (e) {
      console.error("Initialization error:", e);
      setError("Failed to initialize AI services. Check console.");
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isAnalyzing]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !gemini.current) return;

    setError(null);
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsAnalyzing(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const response = await gemini.current.generalLegalAdvocate(currentInput, history);
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      console.error("UI Error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClauseAnalysis = async () => {
    if (!clausePair.clauseA.trim() || !clausePair.clauseB.trim() || !engine.current) return;

    setError(null);
    setIsAnalyzing(true);
    setLastAnalysis(null);

    try {
      const result = await engine.current.analyze(clausePair.clauseA, clausePair.clauseB);
      setLastAnalysis(result);
      
      const analysisMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Hybrid logic processing complete. Detailed report generated below.`,
        timestamp: new Date(),
        isAnalysis: true
      };
      setMessages(prev => [...prev, analysisMessage]);
      setShowClauseTool(false); // Close tool to show result
    } catch (err: any) {
      setError(err.message || "Contradiction analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-6xl mx-auto bg-white shadow-2xl overflow-hidden md:flex-row">
      {/* Sidebar Tools */}
      <div className="w-full md:w-80 bg-slate-900 text-white p-6 flex flex-col gap-6 border-r border-slate-800">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-900/50">
            <i className="fas fa-balance-scale text-xl"></i>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">LexGuard</h1>
            <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Hybrid AI Advocate</p>
          </div>
        </div>

        <div className="space-y-4">
          <button 
            onClick={() => setShowClauseTool(!showClauseTool)}
            className={`w-full text-left p-4 rounded-xl flex items-center gap-3 transition-all transform active:scale-95 ${showClauseTool ? 'bg-indigo-600 shadow-lg' : 'bg-slate-800 hover:bg-slate-700'}`}
          >
            <i className={`fas ${showClauseTool ? 'fa-times' : 'fa-microchip'}`}></i>
            <span className="font-semibold">{showClauseTool ? 'Close Analyzer' : 'Clause Comparison'}</span>
          </button>
          
          <button 
            onClick={() => { setShowClauseTool(false); setMessages([{ id: '1', role: 'assistant', content: 'Chat session reset. How can I help you?', timestamp: new Date() }]); setError(null); }}
            className="w-full text-left p-4 rounded-xl flex items-center gap-3 bg-slate-800 hover:bg-slate-700 transition-all border border-transparent hover:border-slate-600"
          >
            <i className="fas fa-trash-alt"></i>
            <span className="font-semibold">Reset Session</span>
          </button>
        </div>

        <div className="mt-auto p-4 rounded-xl bg-slate-800/50 border border-slate-700">
          <h4 className="text-[10px] font-bold text-slate-500 uppercase mb-2">Engine Status</h4>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${process.env.API_KEY ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500 animate-pulse'}`}></div>
            <span className="text-xs text-slate-300 font-medium">
              {process.env.API_KEY ? 'API Connected' : 'API Key Missing'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-slate-50">
        {/* Error Alert */}
        {error && (
          <div className="bg-red-500 text-white p-3 flex items-center justify-between animate-in slide-in-from-top duration-300">
            <div className="flex items-center gap-3">
              <i className="fas fa-exclamation-triangle"></i>
              <span className="text-sm font-medium">{error}</span>
            </div>
            <button onClick={() => setError(null)} className="p-1 hover:bg-white/20 rounded">
              <i className="fas fa-times"></i>
            </button>
          </div>
        )}

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[90%] md:max-w-[80%] rounded-2xl p-5 shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-white text-slate-800 rounded-tl-none border border-slate-200'
              }`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-2 text-[10px] font-black uppercase text-indigo-600 tracking-tighter">
                    <i className="fas fa-shield-halved"></i>
                    <span>LexGuard Internal Reasoning</span>
                  </div>
                )}
                <div className="prose prose-sm max-w-none prose-slate">
                   <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                </div>
                {msg.isAnalysis && lastAnalysis && (
                  <div className="mt-6">
                    <AnalysisCard result={lastAnalysis} />
                  </div>
                )}
                <div className={`text-[9px] mt-3 font-medium opacity-50 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
          {isAnalyzing && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 rounded-tl-none flex items-center gap-4 shadow-sm">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:-.3s]"></div>
                  <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:-.5s]"></div>
                </div>
                <span className="text-sm text-slate-500 font-semibold italic">Processing multi-layered legal logic...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Clause Tool Overlay */}
        {showClauseTool && (
          <div className="absolute inset-x-0 bottom-24 mx-4 md:mx-8 bg-white shadow-2xl rounded-3xl border border-slate-200 p-6 z-20 animate-in slide-in-from-bottom duration-300">
            <div className="max-w-4xl mx-auto">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <i className="fas fa-code-branch text-indigo-600"></i>
                    Rule + Transformer Analysis
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">Comparing semantics and deterministic patterns</p>
                </div>
                <button onClick={() => setShowClauseTool(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors">
                  <i className="fas fa-times"></i>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Source Clause (A)</label>
                  <textarea 
                    value={clausePair.clauseA}
                    onChange={(e) => setClausePair({...clausePair, clauseA: e.target.value})}
                    placeholder="Example: 'Payments must be made within 30 days of invoice.'"
                    className="w-full h-40 p-4 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all resize-none font-medium text-slate-700"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Target Clause (B)</label>
                  <textarea 
                    value={clausePair.clauseB}
                    onChange={(e) => setClausePair({...clausePair, clauseB: e.target.value})}
                    placeholder="Example: 'The buyer may delay payments up to 60 days without penalty.'"
                    className="w-full h-40 p-4 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all resize-none font-medium text-slate-700"
                  />
                </div>
              </div>
              <div className="flex justify-center">
                <button 
                  onClick={handleClauseAnalysis}
                  disabled={isAnalyzing || !clausePair.clauseA || !clausePair.clauseB}
                  className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black text-sm hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-3 shadow-xl shadow-indigo-200 transition-all hover:-translate-y-1 active:translate-y-0"
                >
                  <i className="fas fa-wand-magic-sparkles"></i>
                  IDENTIFY CONTRADICTIONS
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 md:p-8 bg-white border-t border-slate-100 shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
          <form onSubmit={handleSendMessage} className="flex gap-4 max-w-4xl mx-auto relative">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isAnalyzing}
              placeholder="Ask a general legal question..."
              className="flex-1 p-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all font-medium text-slate-700 disabled:bg-slate-100"
            />
            <button 
              type="submit"
              disabled={isAnalyzing || !input.trim()}
              className="bg-indigo-600 text-white w-16 rounded-2xl flex items-center justify-center hover:bg-indigo-700 shadow-xl shadow-indigo-100 disabled:bg-slate-300 disabled:shadow-none transition-all"
            >
              <i className="fas fa-arrow-right text-xl"></i>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default App;
