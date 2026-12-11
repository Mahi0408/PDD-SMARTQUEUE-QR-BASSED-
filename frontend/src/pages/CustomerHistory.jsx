import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock, Calendar, CheckCircle2, XCircle, AlertCircle, HelpCircle, History, Compass } from 'lucide-react';
import api from '../api/axiosConfig';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const CustomerHistory = () => {
  const navigate = useNavigate();
  const customerToken = localStorage.getItem('customerToken');

  useEffect(() => {
    if (!customerToken) {
      navigate(`/login/customer?redirect=${encodeURIComponent('/customer/history')}`);
    }
  }, [customerToken, navigate]);

  const { data: historyItems, isLoading, error } = useQuery({
    queryKey: ['customerHistory'],
    queryFn: async () => {
      const response = await api.get('/api/v1/customer/tokens/history');
      return response.data || [];
    },
    enabled: !!customerToken,
    retry: (failureCount, error) => {
      if (error?.response?.status === 401 || error?.response?.status === 403) return false;
      return failureCount < 2;
    }
  });

  const displayHistory = [...(historyItems || [])].sort(
    (a, b) => new Date(b.completionTime) - new Date(a.completionTime)
  );

  const getStatusStyle = (status) => {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
        return 'bg-green-500/10 text-green-400 border border-green-500/20';
      case 'CANCELLED':
      case 'EXITED':
      case 'CANCELLED_FROM_RECOVERY':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      case 'SKIPPED':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border border-gray-500/20';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
        return <CheckCircle2 size={16} className="text-green-400" />;
      case 'CANCELLED':
      case 'EXITED':
      case 'CANCELLED_FROM_RECOVERY':
        return <XCircle size={16} className="text-red-400" />;
      case 'SKIPPED':
        return <AlertCircle size={16} className="text-amber-400" />;
      default:
        return <HelpCircle size={16} className="text-gray-400" />;
    }
  };

  return (
    <div className="max-w-md mx-auto pb-12 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate('/customer/dashboard')}
          className="p-2 bg-white/70 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg transition-colors border border-gray-200 dark:border-gray-700"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <History className="text-blue-500" size={24} />
            My Queue History
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">View your completed or cancelled token history.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20">
          <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Loading your history...</p>
        </div>
      ) : error ? (
        <div className="text-center p-8 bg-white/70 dark:bg-gray-800 rounded-2xl border border-red-500/30 shadow-lg">
          <XCircle className="mx-auto text-red-500 mb-4" size={48} />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Failed to Load History</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-6">{error.response?.data?.message || "Something went wrong."}</p>
          <button 
            onClick={() => navigate('/customer/dashboard')}
            className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white px-6 py-2 rounded-lg transition-colors border border-gray-200 dark:border-transparent"
          >
            Return to Dashboard
          </button>
        </div>
      ) : displayHistory.length === 0 ? (
        <div className="bg-white/70 dark:bg-gray-800/50 border border-white/20 dark:border-gray-700/50 rounded-3xl p-12 text-center flex flex-col items-center shadow-lg">
          <div className="w-20 h-20 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full flex items-center justify-center mb-6 shadow-sm">
            <History className="h-10 w-10 text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No History Yet</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-8 max-w-xs">
            Any queues you join will appear here once they are completed, cancelled, or exited.
          </p>
          <button
            onClick={() => navigate('/customer/scan')}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors font-bold shadow-lg shadow-blue-500/20 w-full justify-center"
          >
            <Compass size={18} />
            Scan QR to Join Queue
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {displayHistory.map((item) => (
            <div 
              key={item.id}
              className="bg-gradient-to-br from-white/90 to-white dark:from-gray-800/60 dark:to-gray-800 border border-gray-200 dark:border-gray-700/60 rounded-2xl p-5 hover:border-gray-300 dark:hover:border-gray-600 transition-all shadow-lg"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-lg">{item.businessName || 'Unknown Shop'}</h3>
                  <p className="text-blue-600 dark:text-blue-400 text-sm font-medium">{item.queueName}</p>
                </div>
                <div className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${getStatusStyle(item.status)}`}>
                  {getStatusIcon(item.status)}
                  {item.status?.replace(/_/g, ' ')}
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-black/20 rounded-xl p-3 mb-4 border border-gray-100 dark:border-white/5 flex justify-between items-center">
                <span className="text-gray-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wider">Token Number</span>
                <span className="font-mono font-black text-gray-900 dark:text-white text-lg bg-blue-500/10 dark:bg-blue-500/20 px-3 py-0.5 rounded-lg border border-blue-500/20 dark:border-blue-500/30">
                  #{item.tokenNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-gray-500 dark:text-gray-400 pt-3 border-t border-gray-200 dark:border-gray-700/30">
                <div className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-gray-400 dark:text-gray-500" />
                  <span>Joined: {dayjs(item.joinedTime).format('MMM D, h:mm A')}</span>
                </div>
                <div className="flex items-center gap-1.5 justify-end">
                  <Clock size={14} className="text-gray-400 dark:text-gray-500" />
                  <span>Ended: {dayjs(item.completionTime).fromNow()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerHistory;
