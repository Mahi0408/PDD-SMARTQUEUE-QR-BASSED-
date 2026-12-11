import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTokenDetails, exitQueue } from '../api/customerQueueApi';
import { ArrowLeft, Clock, Users, LogOut, CheckCircle2, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';

const LiveTokenPage = () => {
  const { tokenId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const customerToken = localStorage.getItem('customerToken');

  useEffect(() => {
    if (!customerToken) {
      navigate(`/login/customer?redirect=${encodeURIComponent(`/customer/tokens/${tokenId}`)}`);
    }
  }, [customerToken, navigate, tokenId]);

  const { data: token, isLoading, error } = useQuery({
    queryKey: ['liveToken', tokenId],
    queryFn: () => getTokenDetails(tokenId),
    enabled: !!customerToken,
    refetchInterval: (query) => {
      // Stop auto-refetching if an error occurred or if token is in final state
      if (query.state.error) return false;
      const status = query.state.data?.status;
      if (['COMPLETED', 'CANCELLED', 'EXITED'].includes(status)) return false;
      return 5000;
    },
    retry: (failureCount, error) => {
      if (error?.response?.status === 401 || error?.response?.status === 403) return false;
      return failureCount < 2;
    }
  });

  const exitMutation = useMutation({
    mutationFn: exitQueue,
    onSuccess: () => {
      queryClient.invalidateQueries(['liveToken', tokenId]);
      setShowExitConfirm(false);
      navigate('/customer/dashboard');
    },
    onError: (err) => {
      alert(err.response?.data?.message || err.response?.data || "Failed to exit queue");
    }
  });

  if (isLoading && !token) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-16 h-16 bg-blue-500/20 rounded-full mb-4 flex items-center justify-center">
            <RefreshCw className="animate-spin text-blue-500" />
          </div>
          <p className="text-gray-400">Loading your token...</p>
        </div>
      </div>
    );
  }

  if (error || !token) {
    const isAuthError = error?.response?.status === 401 || error?.response?.status === 403;
    return (
      <div className="text-center p-8 bg-white/70 dark:bg-gray-800 rounded-2xl border border-red-500/20 dark:border-red-500/30 shadow-lg">
        <XCircle className="mx-auto text-red-500 mb-4" size={48} />
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          {isAuthError ? "Authentication Required" : "Token Not Found"}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          {isAuthError ? "Please log in with your customer account to view this token." : "We couldn't find this token. It may have expired or been deleted."}
        </p>
        <button 
          onClick={() => navigate(isAuthError ? `/login/customer?redirect=${encodeURIComponent(`/customer/tokens/${tokenId}`)}` : '/customer/dashboard')}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2 rounded-lg transition-colors shadow-md"
        >
          {isAuthError ? "Login to Customer Account" : "Return to Dashboard"}
        </button>
      </div>
    );
  }

  const isCompletedOrExited = ['COMPLETED', 'CANCELLED', 'EXITED'].includes(token.status);
  const isServing = token.status === 'SERVING';

  const getCardHeaderStyles = () => {
    if (isCompletedOrExited) {
      return {
        business: "text-gray-500 dark:text-gray-400",
        queue: "text-gray-900 dark:text-white"
      };
    }
    if (isServing) {
      return {
        business: "text-green-100",
        queue: "text-white"
      };
    }
    return {
      business: "text-blue-100",
      queue: "text-white"
    };
  };

  const cardHeaders = getCardHeaderStyles();
  
  return (
    <div className="max-w-md mx-auto pb-12 animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={() => navigate('/customer/dashboard')}
          className="p-2 bg-white/70 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg transition-colors border border-gray-200 dark:border-gray-700 shadow-sm"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Live Tracking</h1>
        <div className="w-10"></div> {/* Spacer for centering */}
      </div>

      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`rounded-3xl p-8 mb-6 shadow-2xl relative overflow-hidden ${
          isServing ? 'bg-gradient-to-br from-green-500 to-green-700 dark:from-green-600 dark:to-green-900 border border-green-200 dark:border-green-500/50' :
          isCompletedOrExited ? 'bg-white/70 dark:bg-gray-800 border border-gray-200 dark:border-gray-700' :
          'bg-gradient-to-br from-blue-500 to-indigo-600 dark:from-blue-900 dark:to-indigo-900 border border-blue-200 dark:border-blue-500/30'
        }`}
      >
        <div className="text-center mb-6">
          <p className={`text-sm font-medium mb-1 uppercase tracking-wider ${cardHeaders.business}`}>{token.businessName}</p>
          <p className={`font-bold text-lg ${cardHeaders.queue}`}>{token.queueName}</p>
        </div>

        <div className="bg-white/10 dark:bg-white/5 backdrop-blur-md rounded-2xl p-8 text-center mb-6 border border-white/20 dark:border-white/10">
          <p className={`text-sm font-medium mb-2 uppercase tracking-widest ${isCompletedOrExited ? 'text-gray-500 dark:text-gray-400' : 'text-white/80'}`}>Your Token</p>
          <h2 className={`text-6xl md:text-7xl font-black tracking-tighter drop-shadow-lg ${isCompletedOrExited ? 'text-gray-950 dark:text-white' : 'text-white'}`}>
            {token.displayTokenNumber?.split('-')[1] || token.displayTokenNumber || token.position}
          </h2>
          <p className={`text-xl font-bold mt-1 ${isCompletedOrExited ? 'text-gray-450 dark:text-gray-500' : 'text-white/50'}`}>{token.displayTokenNumber}</p>
        </div>

        <div className="flex justify-center mb-6">
          <div className={`px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider ${
            isServing ? 'bg-white text-green-700 shadow-sm' :
            token.status === 'HOLD' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/50' :
            isCompletedOrExited ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-transparent' :
            'bg-blue-600 text-white shadow-sm'
          }`}>
            {token.status}
          </div>
        </div>

        {!isCompletedOrExited && !isServing && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-black/10 dark:bg-black/20 rounded-xl p-4 text-center border border-white/10">
              <Users className="mx-auto text-white/70 mb-2" size={24} />
              <p className="text-3xl font-bold text-white">{Math.max(0, token.position - 1)}</p>
              <p className="text-xs text-white/70 mt-1">People Ahead</p>
            </div>
            <div className="bg-black/10 dark:bg-black/20 rounded-xl p-4 text-center border border-white/10">
              <Clock className="mx-auto text-white/70 mb-2" size={24} />
              <p className="text-3xl font-bold text-white">{token.estimatedWaitingTime} <span className="text-sm font-normal">m</span></p>
              <p className="text-xs text-white/70 mt-1">Est. Wait</p>
            </div>
          </div>
        )}
        
        {isServing && (
          <div className="bg-black/10 dark:bg-black/20 rounded-xl p-6 text-center border border-white/10">
            <CheckCircle2 className="mx-auto text-white mb-2" size={48} />
            <p className="text-xl font-bold text-white mt-2">It's your turn!</p>
            <p className="text-sm text-green-100 mt-1">Please proceed to the counter.</p>
          </div>
        )}
      </motion.div>

      {!isCompletedOrExited && !isServing && (
        <div className="mt-8 text-center">
          <button
            onClick={() => setShowExitConfirm(true)}
            className="text-red-600 dark:text-red-400 hover:text-red-500 dark:hover:text-red-300 hover:bg-red-500/10 px-6 py-3 rounded-xl transition-colors font-medium flex items-center justify-center mx-auto gap-2"
          >
            <LogOut size={18} />
            Exit Queue
          </button>
        </div>
      )}

      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95">
            <AlertCircle className="text-red-500 mx-auto mb-4" size={48} />
            <h3 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-2">Are you sure?</h3>
            <p className="text-gray-600 dark:text-gray-400 text-center text-sm mb-6">
              If you exit the queue now, you will lose your spot and need to join again from the back of the line.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setShowExitConfirm(false)}
                className="py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white rounded-xl transition-colors font-medium border border-gray-200 dark:border-transparent"
              >
                Cancel
              </button>
              <button 
                onClick={() => exitMutation.mutate(tokenId)}
                disabled={exitMutation.isPending}
                className="py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors font-bold flex justify-center items-center gap-2"
              >
                {exitMutation.isPending ? <RefreshCw className="animate-spin" size={16} /> : 'Yes, Exit'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default LiveTokenPage;
