import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Play, Pause, Settings, LayoutList, Trash2, QrCode, Clock, Users, ArrowLeft } from 'lucide-react';
import { getOwnerQueues, activateQueue, pauseQueue, deleteQueue } from '../../api/queueApi';
import api from '../../api/axiosConfig';
import QueueQRModal from '../../components/owner/QueueQRModal';

const QueueManagement = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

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

    const { data: queues, isLoading } = useQuery({
        queryKey: ['queues', businessId],
        queryFn: () => getOwnerQueues(businessId),
        enabled: !!businessId,
        refetchInterval: 15000,
    });

    const activateMutation = useMutation({
        mutationFn: (id) => activateQueue(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queues', businessId] }),
    });

    const pauseMutation = useMutation({
        mutationFn: (id) => pauseQueue(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queues', businessId] }),
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => deleteQueue(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['queues', businessId] });
            setDeletingId(null);
        },
        onError: (err) => {
            alert('Failed to delete queue: ' + (err.response?.data?.message || err.message));
            setDeletingId(null);
        }
    });

    const [deletingId, setDeletingId] = useState(null);
    const [qrModalData, setQrModalData] = useState(null); // { queueId, queueName, businessId }

    const handleDelete = (queue) => {
        setDeletingId(queue.queueId);
    };

    const confirmDelete = (queueId) => {
        deleteMutation.mutate(queueId);
    };

    const statusColor = (s) => {
        if (s === 'ACTIVE') return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
        if (s === 'PAUSED') return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
        if (s === 'DRAFT') return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300';
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 relative pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => window.history.back()}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                    >
                        <ArrowLeft className="text-gray-600 dark:text-gray-300" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Queue Management</h1>
                        <p className="text-gray-500 dark:text-gray-400">Create and manage your service queues.</p>
                    </div>
                </div>
                <button
                    onClick={() => navigate('/owner/queues/create')}
                    className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm font-medium transition-colors"
                >
                    <Plus size={20} className="mr-2" />
                    Create New Queue
                </button>
            </div>

            {/* Queue Cards */}
            {isLoading ? (
                <div className="py-10 text-center text-gray-500">Loading queues...</div>
            ) : (!queues || queues.length === 0) ? (
                <div className="bg-white dark:bg-gray-800 rounded-xl p-12 border border-gray-200 dark:border-gray-700 text-center shadow-sm">
                    <LayoutList className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                    <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">No Queues Created</h3>
                    <p className="text-gray-500 max-w-md mx-auto mb-6">You haven't created any queues yet. Set up your first queue to start managing customers.</p>
                    <button
                        onClick={() => navigate('/owner/queues/create')}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm font-medium transition-colors"
                    >
                        Create Queue
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {queues.map((queue) => (
                        <div key={queue.queueId} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm flex flex-col group">
                            <div className="p-5 flex-1">
                                {/* Title + Status */}
                                <div className="flex justify-between items-start mb-3">
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white line-clamp-1 pr-2" title={queue.name}>
                                        {queue.name}
                                    </h3>
                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${statusColor(queue.status)}`}>
                                        {queue.status}
                                    </span>
                                </div>

                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-2 min-h-[40px]">
                                    {queue.description || 'No description provided.'}
                                </p>

                                {/* Stats */}
                                <div className="grid grid-cols-2 gap-3 mb-4">
                                    <div className="bg-gray-50 dark:bg-gray-700/60 p-3 rounded-lg flex items-center gap-2">
                                        <Users size={16} className="text-blue-500 shrink-0" />
                                        <div>
                                            <p className="text-gray-400 text-xs">Waiting</p>
                                            <p className="font-bold text-gray-900 dark:text-white">{queue.customersWaiting || 0}</p>
                                        </div>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-700/60 p-3 rounded-lg flex items-center gap-2">
                                        <Clock size={16} className="text-purple-500 shrink-0" />
                                        <div>
                                            <p className="text-gray-400 text-xs">Capacity</p>
                                            <p className="font-bold text-gray-900 dark:text-white">{queue.maximumCapacity || 50}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer Actions */}
                            <div className="bg-gray-50 dark:bg-gray-700/50 p-3 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-2">
                                <button
                                    onClick={() => navigate(`/owner/queues/${queue.queueId}/active`)}
                                    className="w-full flex justify-center items-center py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 dark:hover:bg-blue-900/60 rounded-lg font-medium transition-colors text-sm"
                                >
                                    Open Dashboard
                                </button>

                                <div className="flex gap-2">
                                    {/* Show QR Button */}
                                    <button
                                        onClick={() => setQrModalData({ queueId: queue.queueId, queueName: queue.name, businessId })}
                                        title="Show QR Code"
                                        className="flex-1 flex justify-center items-center py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 dark:bg-indigo-900/20 dark:border-indigo-800 dark:hover:bg-indigo-900/40 dark:text-indigo-400 rounded-lg transition-colors"
                                    >
                                        <QrCode size={16} />
                                    </button>

                                    {/* Settings */}
                                    <button
                                        onClick={() => navigate(`/owner/queues/${queue.queueId}/edit`)}
                                        title="Edit Settings"
                                        className="flex-1 flex justify-center items-center py-2 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg transition-colors"
                                    >
                                        <Settings size={16} />
                                    </button>

                                    {/* Activate / Pause toggle */}
                                    {queue.status !== 'ACTIVE' ? (
                                        <button
                                            onClick={() => activateMutation.mutate(queue.queueId)}
                                            title="Activate Queue"
                                            className="flex-1 flex justify-center items-center py-2 bg-green-50 hover:bg-green-100 border border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:hover:bg-green-900/40 dark:text-green-400 rounded-lg transition-colors"
                                        >
                                            <Play size={16} />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => pauseMutation.mutate(queue.queueId)}
                                            title="Pause Queue"
                                            className="flex-1 flex justify-center items-center py-2 bg-yellow-50 hover:bg-yellow-100 border border-yellow-200 text-yellow-700 dark:bg-yellow-900/20 dark:border-yellow-800 dark:hover:bg-yellow-900/40 dark:text-yellow-400 rounded-lg transition-colors"
                                        >
                                            <Pause size={16} />
                                        </button>
                                    )}

                                    {/* Delete (Close & Archive) */}
                                    <button
                                        onClick={() => handleDelete(queue)}
                                        title="Close & Archive Queue"
                                        className="flex-1 flex justify-center items-center py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 dark:bg-red-900/20 dark:border-red-800 dark:hover:bg-red-900/40 dark:text-red-400 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Queue QR Modal */}
            {qrModalData && (
                <QueueQRModal 
                    queueId={qrModalData.queueId} 
                    queueName={qrModalData.queueName} 
                    businessId={qrModalData.businessId}
                    onClose={() => setQrModalData(null)} 
                />
            )}

            {/* Delete Confirmation Modal */}
            {deletingId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-full">
                                <Trash2 size={22} className="text-red-600 dark:text-red-400" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Close & Archive Queue?</h3>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                            This queue and all its customer tokens will be <strong>permanently deleted</strong> and moved to Queue History. This action cannot be undone.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() => setDeletingId(null)}
                                className="py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => confirmDelete(deletingId)}
                                disabled={deleteMutation.isPending}
                                className="py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors disabled:opacity-60 flex justify-center items-center gap-2"
                            >
                                {deleteMutation.isPending ? (
                                    <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                                ) : (
                                    <Trash2 size={16} />
                                )}
                                Yes, Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default QueueManagement;
