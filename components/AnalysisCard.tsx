
import React from 'react';
import { AnalysisResult } from '../types';

interface AnalysisCardProps {
  result: AnalysisResult;
}

const AnalysisCard: React.FC<AnalysisCardProps> = ({ result }) => {
  const { contradictionFound, score, rulesTriggered, explanation, semanticAnalysis } = result;

  return (
    <div className={`p-6 rounded-xl border-l-4 shadow-sm mb-4 ${contradictionFound ? 'bg-red-50 border-red-500' : 'bg-green-50 border-green-500'}`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className={`text-lg font-bold ${contradictionFound ? 'text-red-700' : 'text-green-700'}`}>
            {contradictionFound ? 'Contradiction Detected' : 'No Contradiction Detected'}
          </h3>
          <p className="text-sm text-gray-600">Hybrid Confidence Score: {(score * 100).toFixed(1)}%</p>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-semibold ${contradictionFound ? 'bg-red-200 text-red-800' : 'bg-green-200 text-green-800'}`}>
          {contradictionFound ? 'HIGH RISK' : 'LOW RISK'}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Rule-Based Validation</h4>
          {rulesTriggered.length > 0 ? (
            <ul className="list-disc list-inside text-sm text-gray-700">
              {rulesTriggered.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500 italic">No structural rule triggers activated.</p>
          )}
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Semantic Inference (Transformer)</h4>
          <div className="text-sm text-gray-800 bg-white/50 p-3 rounded border border-gray-100 whitespace-pre-wrap">
            {semanticAnalysis}
          </div>
        </div>

        <div className="pt-2 border-t border-gray-200">
          <p className="text-xs text-gray-500 italic">
            <strong>System Conclusion:</strong> {explanation}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AnalysisCard;
