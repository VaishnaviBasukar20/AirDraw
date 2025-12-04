import React from 'react';
import ReactMarkdown from 'react-markdown';
import { ProcessedResult } from '../types';
import { X, Copy, Check, Loader2, Sparkles, ArrowLeft } from 'lucide-react';

interface ResultPanelProps {
  result: ProcessedResult | null;
  isProcessing: boolean;
  onClose: () => void;
}

export const ResultPanel: React.FC<ResultPanelProps> = ({ result, isProcessing, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-700 bg-slate-900/50">
        <div className="flex items-center gap-2">
          <Sparkles className="text-sky-400 w-5 h-5" />
          <h2 className="text-lg font-semibold text-white">AI Analysis</h2>
        </div>
        <button 
          onClick={onClose}
          className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          aria-label="Close"
        >
          <X size={20} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
        {isProcessing ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400 animate-pulse">
            <Loader2 className="w-10 h-10 animate-spin text-sky-500 mb-4" />
            <p className="text-lg font-medium text-white">Analyzing your sketch...</p>
            <p className="text-sm mt-2">Converting strokes to digital notes</p>
          </div>
        ) : result ? (
          <div className="prose prose-invert prose-slate max-w-none">
            <ReactMarkdown>
              {result.markdown}
            </ReactMarkdown>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
               <Sparkles className="w-8 h-8 opacity-50" />
            </div>
            <p>Draw something and click "Magic Convert"</p>
          </div>
        )}
      </div>

      {/* Footer */}
      {!isProcessing && (
        <div className="p-6 border-t border-slate-700 bg-slate-900/50 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 py-3 rounded-xl border border-slate-600 transition-all active:scale-95 font-medium"
          >
            <ArrowLeft size={18} />
            Back to Drawing
          </button>
          
          {result && (
            <button
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white py-3 rounded-xl shadow-lg shadow-sky-500/20 transition-all active:scale-95 font-medium"
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </div>
      )}
    </div>
  );
};