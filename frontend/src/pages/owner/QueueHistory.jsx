import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, ArrowLeft, RefreshCw } from 'lucide-react';
import api from '../../api/axiosConfig';
import dayjs from 'dayjs';

const QueueHistory = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [selectedIds, setSelectedIds] = useState([]);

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

  const { data: historyItems, isLoading } = useQuery({
    queryKey: ['queueHistory', businessId],
    queryFn: async () => {
      const response = await api.get(`/api/v1/owner/history/${businessId}`);
      return response.data;
    },
    enabled: !!businessId
  });

  const clearSelectedMutation = useMutation({
    mutationFn: (ids) => api.post('/api/v1/owner/history/clear', ids),
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries(['queueHistory', businessId]);
    }
  });

  const clearAllMutation = useMutation({
    mutationFn: () => api.post(`/api/v1/owner/history/clear-all/${businessId}`),
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries(['queueHistory', businessId]);
    }
  });

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(historyItems?.map(item => item.id) || []);
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelect = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const displayHistory = historyItems || [];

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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Queue History</h1>
          <p className="text-gray-500 dark:text-gray-400">View and manage completed or cancelled tokens.</p>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button 
          disabled={selectedIds.length === 0 || clearSelectedMutation.isPending}
          onClick={() => clearSelectedMutation.mutate(selectedIds)}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center"
        >
          <Trash2 size={16} className="mr-2" /> Clear Selected ({selectedIds.length})
        </button>
        <button 
          disabled={displayHistory.length === 0 || clearAllMutation.isPending}
          onClick={() => {
            if (window.confirm('Are you sure you want to clear all history?')) {
              clearAllMutation.mutate();
            }
          }}
          className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center"
        >
          <Trash2 size={16} className="mr-2" /> Clear All
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500 flex justify-center"><RefreshCw className="animate-spin" /></div>
        ) : displayHistory.length > 0 ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <th className="p-4 w-10">
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll}
                    checked={displayHistory.length > 0 && selectedIds.length === displayHistory.length}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="p-4 font-semibold">Customer</th>
                <th className="p-4 font-semibold">Queue</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {displayHistory.map(item => (
                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="p-4">
                    <input 
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => handleSelect(item.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="p-4">
                    <div className="font-medium text-gray-900 dark:text-white">{item.customerName || 'Walk-In'}</div>
                    <div className="text-xs text-gray-500">Token: #{item.tokenNumber}</div>
                  </td>
                  <td className="p-4 text-gray-600 dark:text-gray-300 text-sm">
                    {item.queueName}
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium \${item.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-500">
                    {dayjs(item.completionTime).format('MMM D, YYYY h:mm A')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-12 text-center flex flex-col items-center">
            <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-1">No History</h3>
            <p className="text-gray-500">There are no completed or cancelled tokens yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default QueueHistory;
