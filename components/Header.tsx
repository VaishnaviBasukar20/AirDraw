import React from 'react';
import { PenTool } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="absolute top-0 left-0 right-0 z-30 pointer-events-none">
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 pointer-events-auto">
          <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-sky-500/20">
            <PenTool className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">AirDraw</h1>
            <p className="text-xs text-sky-200/60 font-medium">Powered by Gemini</p>
          </div>
        </div>
        
        <div className="hidden md:flex items-center gap-6 pointer-events-auto">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 bg-slate-900/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/50">
             <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
             <span>Hand Tracking Active</span>
          </div>
        </div>
      </div>
    </header>
  );
};