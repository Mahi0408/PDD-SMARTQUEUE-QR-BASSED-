import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, UserPlus, Play, Check, 
  X, ArrowLeft, PauseCircle,
  BellRing, QrCode
} from 'lucide-react';
import { 
    getActiveQueueDetails, callNextToken, completeToken, recallToken, 
    holdToken, addWalkInToken
} from '../../api/queueApi';
// Assuming WebSocket configured in the project
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import LiveTokensBox from '../../components/owner/LiveTokensBox';
import QueueQRModal from '../../components/owner/QueueQRModal';

const ActiveQueue = () => {
  const { queueId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isWalkInModalOpen, setWalkInModalOpen] = useState(false);
  const [isQrModalOpen, setQrModalOpen] = useState(false);
  const [walkInData, setWalkInData] = useState({ customerName: '', phoneNumber: '', priority: 'NORMAL' });

  // Use Query for initial fetch and fallback polling
  const { data: queueData, isLoading, error } = useQuery({
    queryKey: ['activeQueue', queueId],
    queryFn: () => getActiveQueueDetails(queueId),
    refetchInterval: 5000, // Background polling as fallback
  });

  // Setup WebSocket connection for live updates
  useEffect(() => {
    if (!queueId) return;
    const socket = new SockJS('/ws');
    const stompClient = new Client({
      webSocketFactory: () => socket,
      debug: function (_str) { /* console.log(_str) */ },
      onConnect: () => {
        stompClient.subscribe(`/topic/queues/${queueId}`, (message) => {
          if (message.body === 'UPDATE') {
            queryClient.invalidateQueries(['activeQueue', queueId]);
          }
        });
      },
    });
    stompClient.activate();
    return () => stompClient.deactivate();
  }, [queueId, queryClient]);

  // Mutations for actions
  const callNextMutation = useMutation({
    mutationFn: () => callNextToken(queueId),
    onSuccess: () => queryClient.invalidateQueries(['activeQueue', queueId])
  });

  const completeMutation = useMutation({
    mutationFn: (tokenId) => completeToken(tokenId),
    onSuccess: () => queryClient.invalidateQueries(['activeQueue', queueId])
  });

  const recallMutation = useMutation({
    mutationFn: (tokenId) => recallToken(tokenId),
    onSuccess: () => queryClient.invalidateQueries(['activeQueue', queueId])
  });

  const holdMutation = useMutation({
    mutationFn: (tokenId) => holdToken(tokenId),
    onSuccess: () => queryClient.invalidateQueries(['activeQueue', queueId])
  });

  const addWalkInMutation = useMutation({
    mutationFn: (data) => addWalkInToken(queueId, data),
    onSuccess: () => {
      setWalkInModalOpen(false);
      setWalkInData({ customerName: '', phoneNumber: '', priority: 'NORMAL' });
      queryClient.invalidateQueries(['activeQueue', queueId]);
    }
  });

  const handleAddWalkIn = (e) => {
    e.preventDefault();
    if (!walkInData.customerName) return alert("Name is required");
    addWalkInMutation.mutate(walkInData);
  };

  if (isLoading) return <div className="p-8 text-center text-gray-500">Loading active queue...</div>;
  if (error) return <div className="p-8 text-center text-red-500">Error loading queue details. {error.message}</div>;
  if (!queueData) return null;

  const { currentServingToken } = queueData;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/owner/queues')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
            <ArrowLeft className="text-gray-600 dark:text-gray-300" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              {queueData.queueName}
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                ${queueData.status === 'ACTIVE' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-400'}`}>
                {queueData.status}
              </span>
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage live tokens and queue flow.</p>
          </div>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
          <button 
            disabled={queueData.status !== 'ACTIVE' || callNextMutation.isPending}
            onClick={() => callNextMutation.mutate()}
            className="flex-1 md:flex-none flex items-center justify-center px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg shadow-sm font-bold transition-colors"
          >
            <Play size={20} className="mr-2 fill-current" />
            CALL NEXT
          </button>
          <button 
            onClick={() => setWalkInModalOpen(true)}
            className="flex-1 md:flex-none flex items-center justify-center px-4 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-lg font-medium transition-colors"
          >
            <UserPlus size={20} className="mr-2" />
            Walk-In
          </button>
          <button 
            onClick={() => setQrModalOpen(true)}
            className="flex-none flex items-center justify-center px-4 py-3 bg-gray-900 hover:bg-black dark:bg-gray-700 dark:hover:bg-gray-600 text-white rounded-lg font-medium transition-colors shadow-sm"
          >
            <QrCode size={20} className="mr-2" />
            Show QR
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col justify-center items-center text-center">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Waiting</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{queueData.customersWaiting}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col justify-center items-center text-center">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Est. Wait</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{queueData.estimatedWaitingTime} <span className="text-lg text-gray-400 font-normal">m</span></p>
        </div>
        <div className="col-span-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-5 shadow-sm flex items-center text-white relative overflow-hidden">
          <div className="absolute right-0 top-0 opacity-10">
            <Users size={120} className="-mt-4 -mr-4" />
          </div>
          <div className="z-10 w-full">
            <p className="text-sm font-medium text-indigo-100 mb-1 uppercase tracking-wider">Currently Serving</p>
            {currentServingToken ? (
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-4xl font-black mb-1">{currentServingToken.displayTokenNumber}</p>
                  <p className="text-lg font-medium text-white/90">{currentServingToken.customerName}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => recallMutation.mutate(currentServingToken.tokenId)} className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title="Recall (Alert Customer)">
                    <BellRing size={20} />
                  </button>
                  <button onClick={() => holdMutation.mutate(currentServingToken.tokenId)} className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors" title="Hold">
                    <PauseCircle size={20} />
                  </button>
                  <button onClick={() => completeMutation.mutate(currentServingToken.tokenId)} className="px-4 py-2 bg-white text-indigo-600 hover:bg-gray-50 font-bold rounded-lg transition-colors flex items-center">
                    <Check size={20} className="mr-1" /> Complete
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center">
                <p className="text-xl font-medium text-white/80">No one is currently being served.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Waiting Queue List replacing old manual table */}
      <LiveTokensBox queueId={queueId} />

      {/* Add Walk-In Modal */}
      {isWalkInModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddWalkIn} className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Walk-In Customer</h2>
              <button type="button" onClick={() => setWalkInModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Name *</label>
                <input 
                  autoFocus required type="text" 
                  value={walkInData.customerName} onChange={e => setWalkInData({...walkInData, customerName: e.target.value})}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500" 
                  placeholder="e.g. John Doe" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number (Optional)</label>
                <input 
                  type="tel" 
                  value={walkInData.phoneNumber} onChange={e => setWalkInData({...walkInData, phoneNumber: e.target.value})}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white" 
                  placeholder="+1..." 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
                <select 
                  value={walkInData.priority} onChange={e => setWalkInData({...walkInData, priority: e.target.value})}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="PRIORITY">Priority</option>
                  <option value="EMERGENCY">Emergency</option>
                </select>
              </div>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 flex justify-end gap-3">
              <button type="button" onClick={() => setWalkInModalOpen(false)} className="px-5 py-2.5 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors">Cancel</button>
              <button type="submit" disabled={addWalkInMutation.isPending} className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg shadow-sm hover:bg-blue-700 transition-colors disabled:opacity-50">
                {addWalkInMutation.isPending ? 'Adding...' : 'Add Customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Queue QR Modal */}
      {isQrModalOpen && (
        <QueueQRModal 
            queueId={queueId} 
            queueName={queueData.queueName} 
            onClose={() => setQrModalOpen(false)} 
        />
      )}
    </div>
  );
};

export default ActiveQueue;
