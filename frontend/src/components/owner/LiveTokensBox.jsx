import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { 
  Play, Check, BellRing,
  RefreshCw, SkipForward, ArrowRightCircle
} from 'lucide-react';
import { 
  getActiveQueueDetails, callNextToken, completeToken, recallToken, 
  skipToken, moveTokenToRecovery 
} from '../../api/queueApi';
import dayjs from 'dayjs';

const LiveTokensBox = ({ queueId, compact = false }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: queueData, isLoading, refetch } = useQuery({
    queryKey: ['activeQueue', queueId],
    queryFn: () => getActiveQueueDetails(queueId),
    enabled: !!queueId,
    refetchInterval: 5000,
  });

  // Mutations
  const callNextMutation = useMutation({
    mutationFn: () => callNextToken(queueId),
    onSuccess: () => queryClient.invalidateQueries(['activeQueue', queueId]),
    onError: (err) => alert(err.response?.data?.message || "Failed to call next token")
  });

  const skipQueueMutation = useMutation({
    // Simulates a global skip (e.g. skip the currently called user if they didn't show)
    mutationFn: () => {
      if(queueData?.currentServingToken) {
         return skipToken(queueData.currentServingToken.tokenId);
      }
      return Promise.resolve();
    },
    onSuccess: () => queryClient.invalidateQueries(['activeQueue', queueId]),
    onError: (err) => alert(err.response?.data?.message || "Failed to skip token")
  });

  const completeMutation = useMutation({
    mutationFn: (tokenId) => completeToken(tokenId),
    onSuccess: () => {
      queryClient.invalidateQueries(['activeQueue', queueId]);
      navigate('/owner/history');
    },
    onError: (err) => alert(err.response?.data?.message || "Failed to complete token")
  });

  const recallMutation = useMutation({
    mutationFn: (tokenId) => recallToken(tokenId),
    onSuccess: () => queryClient.invalidateQueries(['activeQueue', queueId]),
    onError: (err) => alert(err.response?.data?.message || "Failed to call/recall token")
  });

  const recoveryMutation = useMutation({
    mutationFn: (tokenId) => moveTokenToRecovery(tokenId),
    onSuccess: () => {
      queryClient.invalidateQueries(['activeQueue', queueId]);
      navigate('/owner/recovery');
    },
    onError: (err) => alert(err.response?.data?.message || "Failed to move token to recovery")
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleMoveToRecovery = (tokenId) => {
    recoveryMutation.mutate(tokenId);
  };

  if (!queueId) return <div className="p-4 text-gray-500">No Queue Selected</div>;
  if (isLoading) return <div className="p-8 flex justify-center"><RefreshCw className="animate-spin text-blue-500" /></div>;
  if (!queueData) return null;

  const waitingTokens = queueData.customers.filter(t => t.status === 'WAITING' || t.status === 'HOLD' || t.status === 'LATE');
  const serving = queueData.currentServingToken;

  return (
    <div className="flex flex-col bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl overflow-hidden h-[600px] max-h-[80vh]">
      
      {/* Top Fixed Layer - Actions */}
      <div className="bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex flex-wrap gap-3 items-center justify-between z-10 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <button 
            disabled={callNextMutation.isPending || (waitingTokens.length === 0 && !serving)}
            onClick={() => callNextMutation.mutate()}
            className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors shadow-sm disabled:opacity-50"
          >
            <Play size={18} className="mr-2 fill-current" />
            Call Next
          </button>
          
          <button 
            disabled={skipQueueMutation.isPending || !serving}
            onClick={() => skipQueueMutation.mutate()}
            className="flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            <SkipForward size={18} className="mr-2" />
            Skip
          </button>
          
          <button 
            onClick={handleRefresh}
            className={`flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-medium rounded-lg transition-colors ${isRefreshing ? 'opacity-50' : ''}`}
          >
            <RefreshCw size={18} className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="flex items-center gap-3">
          {!compact && (
            <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Queue: <span className="text-gray-900 dark:text-white font-bold">{queueData.queueName}</span>
            </div>
          )}
        </div>
      </div>

      {/* Currently Serving Banner (Optional for context) */}
      {serving && (
        <div className="bg-green-50 dark:bg-green-900/20 border-b border-green-100 dark:border-green-800/30 p-3 shrink-0 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
             </span>
             <span className="text-green-800 dark:text-green-400 font-bold">Now Serving:</span>
             <span className="text-xl font-black text-gray-900 dark:text-white">{serving.displayTokenNumber}</span>
             <span className="text-gray-600 dark:text-gray-300 font-medium ml-2">{serving.customerName}</span>
          </div>
          <button onClick={() => completeMutation.mutate(serving.tokenId)} className="px-3 py-1 bg-green-600 text-white font-bold rounded shadow-sm hover:bg-green-700 text-sm flex items-center">
             <Check size={16} className="mr-1" /> Mark Done
          </button>
        </div>
      )}

      {/* Scrollable Layer - Table */}
      <div className="flex-1 overflow-auto bg-transparent relative">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead className="sticky top-0 bg-gray-50/95 dark:bg-gray-800/95 backdrop-blur-sm shadow-sm z-10">
            <tr className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
              <th className="p-4 font-bold">Token</th>
              <th className="p-4 font-bold">Customer Name</th>
              <th className="p-4 font-bold text-center">Status</th>
              <th className="p-4 font-bold text-center">Waiting Time</th>
              <th className="p-4 font-bold">Joined Time</th>
              <th className="p-4 font-bold text-right pr-6">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100/50 dark:divide-gray-700/50">
            {waitingTokens.map(token => {
              // Time calculations
              const joinTime = dayjs(token.issueTime);
              const waitingTimeMins = dayjs().diff(joinTime, 'minute');
              
              return (
              <tr key={token.tokenId} className="hover:bg-white/50 dark:hover:bg-gray-800/50 transition-colors group">
                <td className="p-4">
                  <span className="inline-block px-3 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-black text-lg rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm">
                    {token.displayTokenNumber}
                  </span>
                </td>
                <td className="p-4">
                  <div className="font-bold text-gray-900 dark:text-white text-base">
                    {token.customerName}
                  </div>
                </td>
                <td className="p-4 text-center">
                  {token.status === 'WAITING' ? (
                     <span className="px-3 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 font-bold rounded-full text-xs uppercase tracking-wide border border-blue-200 dark:border-blue-800">Waiting</span>
                  ) : token.status === 'HOLD' ? (
                     <span className="px-3 py-1 bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400 font-bold rounded-full text-xs uppercase tracking-wide border border-orange-200 dark:border-orange-800">Late / Hold</span>
                  ) : (
                     <span className="px-3 py-1 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 font-bold rounded-full text-xs uppercase tracking-wide">Unknown</span>
                  )}
                </td>
                <td className="p-4 text-center">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-bold shadow-inner">
                    {waitingTimeMins}
                  </div>
                  <span className="text-xs text-gray-500 ml-1">m</span>
                </td>
                <td className="p-4 text-gray-500 dark:text-gray-400 font-medium text-sm">
                  {joinTime.format('hh:mm A')}
                </td>
                <td className="p-4">
                  <div className="flex justify-end gap-2 opacity-100 sm:opacity-80 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => completeMutation.mutate(token.tokenId)} 
                      className="px-3 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 dark:bg-green-900/20 dark:hover:bg-green-900/40 dark:text-green-400 border border-green-200 dark:border-green-800/50 rounded shadow-sm font-semibold text-xs flex items-center transition-colors"
                    >
                      <Check size={14} className="mr-1" /> Done
                    </button>
                    <button 
                      onClick={() => recallMutation.mutate(token.tokenId)} 
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50 rounded shadow-sm font-semibold text-xs flex items-center transition-colors"
                    >
                      <BellRing size={14} className="mr-1" /> Call
                    </button>
                    <button 
                      onClick={() => handleMoveToRecovery(token.tokenId)} 
                      className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:hover:bg-orange-900/40 dark:text-orange-400 border border-orange-200 dark:border-orange-800/50 rounded shadow-sm font-semibold text-xs flex items-center transition-colors"
                    >
                      <ArrowRightCircle size={14} className="mr-1" /> Recovery
                    </button>
                  </div>
                </td>
              </tr>
            )})}
            
            {waitingTokens.length === 0 && (
              <tr>
                <td colSpan="6" className="p-16 text-center text-gray-500">
                  <div className="inline-flex justify-center items-center w-20 h-20 bg-gray-50 dark:bg-gray-800 rounded-full mb-4 shadow-inner border border-gray-100 dark:border-gray-700">
                    <span className="text-4xl font-black text-gray-300 dark:text-gray-600">0</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Queue is empty</h3>
                  <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">There are currently zero customers waiting in line. Enjoy the breather!</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom Sticky Action Layer */}
      <div className="bg-gray-50 dark:bg-gray-800/80 p-4 border-t border-gray-200 dark:border-gray-700 flex justify-center shrink-0">
        <button 
          onClick={() => navigate('/owner/recovery')}
          className="flex items-center px-6 py-2.5 bg-gray-800 hover:bg-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 text-white font-bold rounded-xl transition-colors shadow-md"
        >
          <ArrowRightCircle size={18} className="mr-2" />
          View Recovery Queue
        </button>
      </div>
    </div>
  );
};

export default LiveTokensBox;
