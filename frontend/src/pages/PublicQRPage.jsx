import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { validatePublicQRCode } from '../api/qrApi';
import api from '../api/axiosConfig';
import { CheckCircle, XCircle, AlertCircle, Clock, Users, Loader2 } from 'lucide-react';

const PublicQRPage = () => {
  const { publicIdentifier } = useParams();
  const navigate = useNavigate();
  const [isJoining, setIsJoining] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['publicQR', publicIdentifier],
    queryFn: () => validatePublicQRCode(publicIdentifier),
    retry: 1
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-16 h-16 bg-blue-200 rounded-full mb-4"></div>
          <div className="w-32 h-4 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    const isNotFound = error?.response?.status === 404;
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-gray-100 dark:border-gray-700">
          <XCircle className="mx-auto text-red-500 mb-4" size={64} />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Invalid QR Code</h2>
          <p className="text-gray-500 dark:text-gray-400">
            {isNotFound ? "This QR code doesn't exist or has been removed." : "There was a problem validating this QR code."}
          </p>
        </div>
      </div>
    );
  }

  const { businessName, queueName, businessStatus, qrStatus, estimatedWaitingTime, currentWaitingCount, type } = data;

  if (qrStatus !== 'ACTIVE') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-gray-100 dark:border-gray-700">
          <AlertCircle className="mx-auto text-yellow-500 mb-4" size={64} />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">QR Code Inactive</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            This QR code is currently {qrStatus.toLowerCase()}. It cannot be used to join the queue right now.
          </p>
          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg text-left">
            <p className="font-semibold text-gray-800 dark:text-gray-200">{businessName}</p>
            {queueName && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Queue: {queueName}</p>}
          </div>
        </div>
      </div>
    );
  }

  const handleJoin = async () => {
    const userStr = localStorage.getItem('customerUser');
    let isCustomer = false;
    try {
      const u = JSON.parse(userStr);
      isCustomer = u && (u.role === 'ROLE_CUSTOMER' || u.role === 'CUSTOMER');
    } catch {}
    
    if (!isCustomer) {
      const currentPath = window.location.pathname + window.location.search;
      navigate(`/login/customer?redirect=${encodeURIComponent(currentPath)}`);
      return;
    }

    if (type === 'SHOP') {
      navigate(`/customer/dashboard?search=${encodeURIComponent(businessName)}`);
      // or a specific shop page if we build it later
    } else {
      setIsJoining(true);
      try {
        const res = await api.post(`/api/v1/customer/queues/${data.queueId}/join`);
        navigate(`/customer/tokens/${res.data.tokenId}`);
      } catch (err) {
        alert(err.response?.data?.message || err.response?.data || "Failed to join queue");
      } finally {
        setIsJoining(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-2xl max-w-sm w-full border border-gray-100 dark:border-gray-700">
        <div className="flex justify-center mb-6">
          <div className="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 p-4 rounded-full">
            <CheckCircle size={48} />
          </div>
        </div>
        
        <h1 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2">
          {businessName}
        </h1>
        
        <div className="flex justify-center mb-6">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider \${businessStatus === 'OPEN' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
            {businessStatus}
          </span>
        </div>

        {type === 'QUEUE' && (
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800/30">
            <p className="text-sm text-blue-600 dark:text-blue-400 font-semibold mb-1">Target Queue</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{queueName}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl text-center">
            <Users className="mx-auto text-gray-400 mb-2" size={24} />
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{currentWaitingCount}</p>
            <p className="text-xs text-gray-500 mt-1">Waiting</p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl text-center">
            <Clock className="mx-auto text-gray-400 mb-2" size={24} />
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{estimatedWaitingTime} <span className="text-sm font-normal">m</span></p>
            <p className="text-xs text-gray-500 mt-1">Est. Wait</p>
          </div>
        </div>

        <button 
          onClick={handleJoin}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100 cursor-pointer flex justify-center items-center gap-2"
          disabled={businessStatus !== 'OPEN' || isJoining}
        >
          {isJoining && <Loader2 className="animate-spin" size={20} />}
          {businessStatus === 'OPEN' ? (type === 'SHOP' ? 'View Queues' : 'Join Queue Now') : 'Closed'}
        </button>
      </div>
    </div>
  );
};

export default PublicQRPage;
