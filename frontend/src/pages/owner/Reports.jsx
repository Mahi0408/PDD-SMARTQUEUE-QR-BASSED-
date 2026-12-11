import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Trash2, History, CheckCircle2, XCircle, User, Search, ArrowLeft } from 'lucide-react';
import { getQueueHistory, clearQueueHistory } from '../../api/queueApi';
import api from '../../api/axiosConfig';

const QueueHistoryPage = () => {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState('');
    const [showClearConfirm, setShowClearConfirm] = useState(false);

    let userStore = {};
    try { userStore = JSON.parse(localStorage.getItem('ownerUser') || '{}'); } catch {}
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

    const { data: history = [], isLoading } = useQuery({
        queryKey: ['queueHistory', businessId],
        queryFn: () => getQueueHistory(businessId),
        enabled: !!businessId,
    });

    const clearMutation = useMutation({
        mutationFn: () => clearQueueHistory(businessId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['queueHistory', businessId] });
            setShowClearConfirm(false);
        }
    });

    const filtered = history.filter(h =>
        !search ||
        h.customerName?.toLowerCase().includes(search.toLowerCase()) ||
        h.queueName?.toLowerCase().includes(search.toLowerCase()) ||
        String(h.tokenNumber).includes(search)
    );

    const statusIcon = (status) => {
        if (status === 'COMPLETED') return <CheckCircle2 size={14} className="text-green-500" />;
        if (status === 'QUEUE_DELETED') return <Trash2 size={14} className="text-red-400" />;
        return <XCircle size={14} className="text-gray-400" />;
    };

    const statusLabel = (status) => {
        if (status === 'COMPLETED') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
        if (status === 'QUEUE_DELETED') return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
        return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400';
    };

    const formatTime = (dt) => {
        if (!dt) return '—';
        return new Date(dt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    };

    const navigate = useNavigate();

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate(-1)}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                    >
                        <ArrowLeft className="text-gray-600 dark:text-gray-300" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <History className="text-blue-500" size={26} />
                            Queue History
                        </h1>
                        <p className="text-gray-500 dark:text-gray-400">All completed and archived customer tokens.</p>
                    </div>
                </div>

                {history.length > 0 && (
                    <button
                        onClick={() => setShowClearConfirm(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:hover:bg-red-900/40 dark:text-red-400 rounded-lg font-medium transition-colors text-sm"
                    >
                        <Trash2 size={16} />
                        Clear History
                    </button>
                )}
            </div>

            {/* Search */}
            <div className="relative max-w-sm">
                <Search size={16} className="absolute left-3 top-3 text-gray-400" />
                <input
                    type="text"
                    placeholder="Search by name, queue, token..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
                />
            </div>

            {/* Content */}
            {isLoading ? (
                <div className="py-16 text-center">
                    <div className="animate-spin w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-3" />
                    <p className="text-gray-400">Loading history...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-12 text-center">
                    <History className="mx-auto h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No History Yet</h3>
                    <p className="text-gray-400 text-sm">Completed and archived queue entries will appear here.</p>
                </div>
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                    {/* Summary bar */}
                    <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span>{filtered.length} record{filtered.length !== 1 ? 's' : ''}</span>
                        <span>•</span>
                        <span>{history.filter(h => h.status === 'COMPLETED').length} completed</span>
                        <span>•</span>
                        <span>{history.filter(h => h.status === 'QUEUE_DELETED').length} archived</span>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-100 dark:border-gray-700">
                                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Token</th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Customer</th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Queue</th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Joined</th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Wait</th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700/60">
                                {filtered.map((entry) => (
                                    <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                        <td className="px-6 py-4 font-mono font-bold text-gray-900 dark:text-white">
                                            #{entry.tokenNumber}
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                                                    <User size={14} className="text-blue-500" />
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900 dark:text-white">{entry.customerName}</p>
                                                    {entry.isWalkIn && (
                                                        <p className="text-xs text-gray-400">Walk-In</p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-gray-600 dark:text-gray-300">{entry.queueName}</td>
                                        <td className="px-4 py-4 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                            <div className="flex items-center gap-1">
                                                <Clock size={12} />
                                                {formatTime(entry.joinedTime)}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-gray-500 dark:text-gray-400">
                                            {entry.waitingTimeMinutes != null ? `${entry.waitingTimeMinutes}m` : '—'}
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusLabel(entry.status)}`}>
                                                {statusIcon(entry.status)}
                                                {entry.status?.replace('_', ' ')}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Clear Confirm Modal */}
            {showClearConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-full">
                                <Trash2 size={22} className="text-red-600 dark:text-red-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Clear All History?</h3>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                            This will permanently delete all <strong>{history.length}</strong> history records. This cannot be undone.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() => setShowClearConfirm(false)}
                                className="py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => clearMutation.mutate()}
                                disabled={clearMutation.isPending}
                                className="py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors disabled:opacity-60 flex justify-center items-center gap-2"
                            >
                                {clearMutation.isPending ? (
                                    <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                                ) : <Trash2 size={16} />}
                                Clear All
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default QueueHistoryPage;
