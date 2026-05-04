import React from 'react';
import { LogoIcon } from './LogoIcon';
import { motion } from 'motion/react';
import { User as UserIcon, LogOut, LogIn } from 'lucide-react';
import { User } from 'firebase/auth';

interface HeaderProps {
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogin, onLogout }) => {
  return (
    <header className="bg-white/80 backdrop-blur-xl sticky top-0 z-50 border-b border-zinc-200/50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center space-x-3"
          >
            <div className="p-2 bg-zinc-900 rounded-xl shadow-lg shadow-zinc-200">
              <LogoIcon className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-zinc-900 tracking-tight">
              CardScan<span className="text-indigo-600">.ai</span>
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4"
          >
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:block text-right">
                  <p className="text-xs font-bold text-zinc-900 truncate max-w-[150px]">{user.displayName}</p>
                  <p className="text-[10px] text-zinc-500 truncate max-w-[150px]">{user.email}</p>
                </div>
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ''} className="w-10 h-10 rounded-xl border border-zinc-200 shadow-sm" />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
                    <UserIcon size={20} />
                  </div>
                )}
                <button
                  onClick={onLogout}
                  className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  title="Sign Out"
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <button
                onClick={onLogin}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-bold rounded-xl hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200 active:scale-95"
              >
                <LogIn size={18} />
                <span>Sign In</span>
              </button>
            )}
          </motion.div>
        </div>
      </div>
    </header>
  );
};
