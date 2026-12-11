import React from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw, X, Clock, ArrowLeft, BellRing, ArrowDown } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axiosConfig';

const RecoveryQueue = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  let userStore = {};
  try {
      userStore = JSON.parse(localStorage.getItem('ownerUser') || '{}');
  } catch {}
  const ownerId = userStore.userId;

  const { data: profile } = useQuery({
    queryKey: ['ownerProfile', ownerId],
    queryFn: async () => {
        if (!ownerId) return null;
        const res = await api.get(`/api/v1/owner/profile/${ownerId}`);
        return res.data;
    },
    enabled: !!ownerId
  });

  const businessId = profile?.businessId;

  const { data: recoveries, isLoading } = useQuery({
    queryKey: ['recoveries', businessId],
    queryFn: async () => {
      const response = await api.get(`/api/v1/owner/recovery/${businessId}`);
      return response.data;
    },
    enabled: !!businessId
  });

  const restoreMutation = useMutation({
    mutationFn: (tokenId) => api.post(`/api/v1/owner/recovery/restore/${tokenId}`),
    onSuccess: () => queryClient.invalidateQueries(['recoveries', businessId]),
    onError: (err) => alert(err.response?.data?.message || "Failed to restore token")
  });

  const removeMutation = useMutation({
    mutationFn: (tokenId) => api.delete(`/api/v1/owner/recovery/${tokenId}`),
    onSuccess: () => queryClient.invalidateQueries(['recoveries', businessId]),
    onError: (err) => alert(err.response?.data?.message || "Failed to remove token")
  });

  const callMutation = useMutation({
    mutationFn: (tokenId) => api.post(`/api/v1/owner/recovery/call/${tokenId}`),
    onSuccess: () => {
      alert("Recovery call request triggered successfully!");
    },
    onError: (err) => alert(err.response?.data?.message || "Failed to call recovery token")
  });

  const moveBottomMutation = useMutation({
    mutationFn: (tokenId) => api.post(`/api/v1/owner/recovery/move-to-bottom/${tokenId}`),
    onSuccess: () => queryClient.invalidateQueries(['recoveries', businessId]),
    onError: (err) => alert(err.response?.data?.message || "Failed to move token to bottom")
  });

  const displayRecoveries = recoveries || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
        >
          <ArrowLeft className="text-gray-600 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Recovery Queue</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage late arrivals and re-insert them into the active queue.</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading recoveries...</div>
        ) : displayRecoveries.length > 0 ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <th className="p-4 font-semibold">Customer</th>
                <th className="p-4 font-semibold">Token</th>
                <th className="p-4 font-semibold">Missed Time</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {displayRecoveries.map(recovery => (
                <tr key={recovery.recoveryId} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="p-4">
                    <div className="font-medium text-gray-900 dark:text-white">{recovery.customerName}</div>
                    {recovery.customerPhone && (
                      <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold">{recovery.customerPhone}</div>
                    )}
                    <div className="text-xs text-gray-500">{recovery.reason}</div>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      {recovery.originalTokenNumber}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                      <Clock size={14} className="mr-1" />
                      {recovery.missedTime}
                    </div>
                  </td>
                  <td className="p-4 flex justify-end space-x-2">
                    <button 
                      onClick={() => restoreMutation.mutate(recovery.recoveryId)}
                      className="px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 font-medium rounded-lg text-sm transition-colors flex items-center"
                    >
                      <RotateCcw size={14} className="mr-1" /> Restore Top
                    </button>
                    <button 
                      onClick={() => moveBottomMutation.mutate(recovery.recoveryId)}
                      className="px-3 py-1.5 bg-purple-100 text-purple-700 hover:bg-purple-200 font-medium rounded-lg text-sm transition-colors flex items-center"
                    >
                      <ArrowDown size={14} className="mr-1" /> Move to Bottom
                    </button>
                    <button 
                      onClick={() => callMutation.mutate(recovery.recoveryId)}
                      className="px-3 py-1.5 bg-green-100 text-green-700 hover:bg-green-200 font-medium rounded-lg text-sm transition-colors flex items-center"
                    >
                      <BellRing size={14} className="mr-1" /> Call
                    </button>
                    <button 
                      onClick={() => removeMutation.mutate(recovery.recoveryId)}
                      className="px-3 py-1.5 bg-gray-100 text-gray-700 hover:bg-gray-200 font-medium rounded-lg text-sm transition-colors flex items-center"
                    >
                      <X size={14} className="mr-1" /> Not Coming
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-12 text-center flex flex-col items-center">
            <RotateCcw className="h-16 w-16 text-gray-300 mb-4" />
            <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-1">No Late Arrivals</h3>
            <p className="text-gray-500">There are currently no customers in the recovery queue.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecoveryQueue;
