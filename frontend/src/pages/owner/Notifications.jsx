import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axiosConfig';
import { Bell, Check, Clock, UserPlus, AlertTriangle, ArrowLeft } from 'lucide-react';

const mockNotifications = [
  { id: 'n1', type: 'CUSTOMER_JOINED', title: 'New Customer', message: 'John Doe joined General Consultation', isRead: false, createdAt: '10 mins ago' },
  { id: 'n2', type: 'RECOVERY', title: 'Late Arrival', message: 'Jane Smith missed her turn in Billing.', isRead: true, createdAt: '1 hour ago' },
  { id: 'n3', type: 'WALK_IN_ADDED', title: 'Walk-In Added', message: 'VIP Walk-In added to General Consultation.', isRead: false, createdAt: '2 hours ago' }
];

const Notifications = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const ownerId = "mock-owner-id";

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', ownerId],
    queryFn: async () => {
      try {
        const response = await api.get(`/api/v1/owner/notifications/${ownerId}`);
        return response.data;
      } catch {
        return mockNotifications;
      }
    }
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id) => api.put(`/api/v1/owner/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries(['notifications', ownerId])
  });

  const displayNotifications = notifications || mockNotifications;

  const getIcon = (type) => {
    switch(type) {
      case 'CUSTOMER_JOINED': return <UserPlus size={20} className="text-blue-500" />;
      case 'RECOVERY': return <Clock size={20} className="text-orange-500" />;
      case 'WALK_IN_ADDED': return <UserPlus size={20} className="text-indigo-500" />;
      case 'QUEUE_FULL': return <AlertTriangle size={20} className="text-red-500" />;
      default: return <Bell size={20} className="text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <ArrowLeft className="text-gray-600 dark:text-gray-300" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
              Notifications
              {displayNotifications.filter(n => !n.isRead).length > 0 && (
                <span className="ml-3 bg-red-100 text-red-600 text-sm font-medium px-2.5 py-0.5 rounded-full">
                  {displayNotifications.filter(n => !n.isRead).length} New
                </span>
              )}
            </h1>
            <p className="text-gray-500 dark:text-gray-400">Stay updated on queue events and alerts.</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading notifications...</div>
        ) : displayNotifications.length > 0 ? (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {displayNotifications.map((notification) => (
              <div 
                key={notification.id} 
                className={`p-4 flex gap-4 transition-colors \${!notification.isRead ? 'bg-blue-50/50 dark:bg-blue-900/10' : 'hover:bg-gray-50 dark:hover:bg-gray-700'}`}
              >
                <div className={`mt-1 p-2 rounded-full h-10 w-10 flex items-center justify-center shrink-0 
                  \${!notification.isRead ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-gray-100 dark:bg-gray-700'}`}>
                  {getIcon(notification.type)}
                </div>
                
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className={`text-sm font-medium \${!notification.isRead ? 'text-gray-900 dark:text-white font-bold' : 'text-gray-700 dark:text-gray-300'}`}>
                      {notification.title}
                    </h4>
                    <span className="text-xs text-gray-500 whitespace-nowrap ml-2">{notification.createdAt}</span>
                  </div>
                  <p className={`text-sm mt-1 \${!notification.isRead ? 'text-gray-700 dark:text-gray-300' : 'text-gray-500 dark:text-gray-400'}`}>
                    {notification.message}
                  </p>
                  
                  {!notification.isRead && (
                    <div className="mt-3 flex space-x-3">
                      <button 
                        onClick={() => markAsReadMutation.mutate(notification.id)}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center"
                      >
                        <Check size={14} className="mr-1" /> Mark as read
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center flex flex-col items-center">
            <Bell className="h-16 w-16 text-gray-300 mb-4" />
            <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-1">No Notifications</h3>
            <p className="text-gray-500">You're all caught up!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
