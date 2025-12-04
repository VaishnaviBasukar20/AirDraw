import React from 'react';
import { DrawingTool } from '../types';
import { THEME_COLORS } from '../constants';
import { Pen, Eraser, Trash2, Wand2 } from 'lucide-react';

interface ToolbarProps {
  selectedTool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  selectedColor: string;
  onSelectColor: (color: string) => void;
  onClear: () => void;
  onProcess: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  selectedTool,
  onSelectTool,
  selectedColor,
  onSelectColor,
  onClear,
  onProcess
}) => {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-800/80 backdrop-blur-xl p-3 rounded-2xl border border-slate-700 shadow-2xl">
      
      {/* Tools Group */}
      <div className="flex items-center gap-2 p-1 bg-slate-900/50 rounded-xl">
        <button
          onClick={() => onSelectTool(DrawingTool.PEN)}
          className={`p-3 rounded-lg transition-all duration-200 ${
            selectedTool === DrawingTool.PEN 
              ? 'bg-slate-700 text-white shadow-lg scale-105' 
              : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
          }`}
          title="Pen Tool"
        >
          <Pen size={20} />
        </button>
        <button
          onClick={() => onSelectTool(DrawingTool.ERASER)}
          className={`p-3 rounded-lg transition-all duration-200 ${
            selectedTool === DrawingTool.ERASER 
              ? 'bg-slate-700 text-white shadow-lg scale-105' 
              : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
          }`}
          title="Eraser Tool"
        >
          <Eraser size={20} />
        </button>
      </div>

      <div className="w-px h-8 bg-slate-700 hidden sm:block" />

      {/* Colors Group */}
      <div className="flex items-center gap-3 px-2">
        {Object.entries(THEME_COLORS).map(([key, color]) => (
          <button
            key={key}
            onClick={() => {
              onSelectTool(DrawingTool.PEN);
              onSelectColor(color);
            }}
            className={`w-8 h-8 rounded-full border-2 transition-all duration-200 ${
              selectedColor === color && selectedTool === DrawingTool.PEN
                ? 'border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.3)]' 
                : 'border-transparent hover:scale-110'
            }`}
            style={{ backgroundColor: color }}
            title={`Color ${key}`}
          />
        ))}
      </div>

      <div className="w-px h-8 bg-slate-700 hidden sm:block" />

      {/* Actions Group */}
      <div className="flex items-center gap-2">
        <button
          onClick={onClear}
          className="p-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors"
          title="Clear Canvas"
        >
          <Trash2 size={20} />
        </button>
        
        <button
          onClick={onProcess}
          className="flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-sky-500/20 transition-all hover:scale-105 active:scale-95"
        >
          <Wand2 size={18} />
          <span>Magic Convert</span>
        </button>
      </div>
    </div>
  );
};