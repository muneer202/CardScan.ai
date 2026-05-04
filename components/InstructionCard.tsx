import React from 'react';
import { motion } from 'motion/react';
import { 
  Scan, 
  Lightbulb, 
  ShieldCheck, 
  Zap,
  CheckCircle2
} from 'lucide-react';

export const InstructionCard: React.FC = () => {
  const tips = [
    "Ensure good lighting and avoid glare",
    "Keep the card flat and centered",
    "Scan both sides for full details",
    "Works with PNG, JPG, and PDF"
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-[2.5rem] border border-zinc-100 shadow-xl shadow-zinc-100/50 overflow-hidden"
    >
      <div className="p-10 space-y-10">
        <div className="space-y-4">
          <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
            <Scan size={24} />
          </div>
          <h3 className="text-2xl font-bold text-zinc-900">How it works</h3>
          <p className="text-zinc-500 leading-relaxed">
            Our advanced AI analyzes your business card images to identify names, roles, companies, and contact details with high precision.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6">
          <div className="flex items-start gap-4 p-4 rounded-2xl bg-zinc-50 border border-zinc-100 transition-colors hover:bg-zinc-100/50">
            <div className="mt-1 text-indigo-600">
              <Zap size={20} />
            </div>
            <div>
              <p className="font-bold text-zinc-900 text-sm">Instant Extraction</p>
              <p className="text-xs text-zinc-500 mt-1">Get structured data in seconds without manual typing.</p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-4 rounded-2xl bg-zinc-50 border border-zinc-100 transition-colors hover:bg-zinc-100/50">
            <div className="mt-1 text-indigo-600">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="font-bold text-zinc-900 text-sm">Privacy First</p>
              <p className="text-xs text-zinc-500 mt-1">Your data is processed securely and never stored on our servers.</p>
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-6 border-t border-zinc-100">
          <div className="flex items-center gap-2 text-zinc-400">
            <Lightbulb size={16} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Pro Tips</span>
          </div>
          <ul className="space-y-3">
            {tips.map((tip, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-zinc-600">
                <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      
      <div className="bg-zinc-900 p-6 text-center">
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.3em]">Powered by Gemini 1.5 Pro</p>
      </div>
    </motion.div>
  );
};
