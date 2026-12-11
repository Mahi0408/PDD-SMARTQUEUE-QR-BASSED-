import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Store } from 'lucide-react';

const LaunchPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center animate-in fade-in zoom-in duration-500">
      <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-4 text-center tracking-tight">Welcome to SmartQueue</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-12 text-center text-lg max-w-lg font-medium">
        Join the smart way to manage and join queues. Select your role to get started.
      </p>

      <div className="grid md:grid-cols-2 gap-6 w-full max-w-3xl px-4">
        <div 
          onClick={() => navigate('/login/customer')}
          className="backdrop-blur-xl bg-white/60 dark:bg-gray-900/60 border border-white/50 dark:border-gray-700/50 hover:border-blue-500/50 dark:hover:border-blue-500 rounded-3xl p-8 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_-15px_rgba(59,130,246,0.3)] group"
        >
          <div className="bg-blue-500/10 p-4 rounded-xl w-16 h-16 flex items-center justify-center mb-6 group-hover:bg-blue-500/20 transition-colors shadow-inner">
            <User className="text-blue-600 dark:text-blue-400 w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">I am a Customer</h2>
          <p className="text-gray-600 dark:text-gray-400">Join queues, track your status, and save time.</p>
        </div>

        <div 
          onClick={() => navigate('/login/owner')}
          className="backdrop-blur-xl bg-white/60 dark:bg-gray-900/60 border border-white/50 dark:border-gray-700/50 hover:border-purple-500/50 dark:hover:border-purple-500 rounded-3xl p-8 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_-15px_rgba(168,85,247,0.3)] group"
        >
          <div className="bg-purple-500/10 p-4 rounded-xl w-16 h-16 flex items-center justify-center mb-6 group-hover:bg-purple-500/20 transition-colors shadow-inner">
            <Store className="text-purple-600 dark:text-purple-400 w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">I am a Shop Owner</h2>
          <p className="text-gray-600 dark:text-gray-400">Manage your business queues and customers efficiently.</p>
        </div>
      </div>
    </div>
  );
};

export default LaunchPage;
