import React, { useState } from 'react';
import { AirCanvas } from './components/AirCanvas';
import { ResultPanel } from './components/ResultPanel';
import { Header } from './components/Header';
import { ProcessedResult } from './types';

const App: React.FC = () => {
  const [result, setResult] = useState<ProcessedResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const handleProcessingStart = () => {
    setIsProcessing(true);
    setResult(null);
    setShowResult(true);
  };

  const handleProcessingComplete = (data: ProcessedResult) => {
    setIsProcessing(false);
    setResult(data);
  };

  const handleProcessingError = (error: string) => {
    setIsProcessing(false);
    setResult({ rawText: '', markdown: `**Error:** ${error}` });
  };

  const closeResult = () => {
    setShowResult(false);
  };

  return (
    <div className="flex flex-col h-screen w-full relative overflow-hidden bg-slate-900">
      <Header />
      
      <main className="flex-1 relative flex">
        {/* Main Workspace - Camera & Drawing */}
        <div className="flex-1 relative bg-black">
          <AirCanvas 
            onProcessingStart={handleProcessingStart}
            onProcessingComplete={handleProcessingComplete}
            onProcessingError={handleProcessingError}
          />
        </div>

        {/* Slide-over Result Panel */}
        <div 
          className={`absolute inset-y-0 right-0 w-full md:w-[480px] bg-slate-900/95 backdrop-blur-xl border-l border-slate-700 shadow-2xl transform transition-transform duration-300 ease-in-out z-20 ${showResult ? 'translate-x-0' : 'translate-x-full'}`}
        >
          <ResultPanel 
            result={result} 
            isProcessing={isProcessing} 
            onClose={closeResult} 
          />
        </div>
      </main>
    </div>
  );
};

export default App;