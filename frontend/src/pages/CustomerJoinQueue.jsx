import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { joinQueue } from '../api/customerQueueApi';
import { QrCode, ArrowRight, Loader2, LogIn, AlertCircle } from 'lucide-react';

const CustomerJoinQueue = () => {
    const [searchParams] = useSearchParams();
    const queueId = searchParams.get('queueId');
    const navigate = useNavigate();
    
    let userStore = {};
    try { userStore = JSON.parse(localStorage.getItem('customerUser') || '{}'); } catch {}
    const isCustomer = userStore.role === 'CUSTOMER' || userStore.role === 'ROLE_CUSTOMER';

    const joinMutation = useMutation({
        mutationFn: () => joinQueue(queueId),
        onSuccess: (data) => {
            navigate(`/customer/tokens/${data.tokenId}`);
        },
        onError: (err) => {
            const errorMessage = err.response?.data?.message || err.message;
            if (errorMessage.toLowerCase().includes('queue not found')) {
                alert('This queue is no longer active or does not exist. Please ask the shop for a new QR code.');
            } else {
                alert('Failed to join queue: ' + errorMessage);
            }
        }
    });

    if (!queueId) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
                <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
                    <AlertCircle className="mx-auto h-16 w-16 text-red-500 mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Invalid Link</h2>
                    <p className="text-gray-500 dark:text-gray-400">No Queue ID was provided in the link.</p>
                    <button 
                        onClick={() => navigate('/')}
                        className="mt-6 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors w-full"
                    >
                        Go to Home
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full border border-gray-100 dark:border-gray-700 relative overflow-hidden">
                {/* Decorative background */}
                <div className="absolute -right-16 -top-16 bg-indigo-500/10 dark:bg-indigo-500/20 w-32 h-32 rounded-full blur-2xl"></div>
                
                <div className="text-center relative z-10">
                    <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <QrCode className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Join Queue</h1>
                    <p className="text-gray-500 dark:text-gray-400 mb-8">
                        You are about to join this service queue.
                    </p>

                    {isCustomer ? (
                        <button
                            onClick={() => joinMutation.mutate()}
                            disabled={joinMutation.isPending}
                            className="w-full flex justify-center items-center py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-lg shadow-sm transition-all hover:shadow-md disabled:opacity-70"
                        >
                            {joinMutation.isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Joining...
                                </>
                            ) : (
                                <>
                                    Confirm & Join Queue
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </>
                            )}
                        </button>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-sm text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg border border-yellow-100 dark:border-yellow-800">
                                You need to log in as a customer to join this queue.
                            </p>
                            <button
                                onClick={() => navigate(`/login/customer`)}
                                className="w-full flex justify-center items-center py-3 bg-gray-900 dark:bg-gray-700 hover:bg-black dark:hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
                            >
                                <LogIn className="mr-2 h-5 w-5" />
                                Login to Join
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CustomerJoinQueue;
