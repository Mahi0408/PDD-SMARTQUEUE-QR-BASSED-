import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from '../../api/axiosConfig';
import { 
  Users, 
  UserCheck, 
  Clock, 
  AlertTriangle, 
  RotateCcw, 
  ListOrdered, 
  QrCode, 
  Printer, 
  Download, 
  Settings, 
  BarChart3,
  FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getMyBusiness } from '../../api/businessApi';
import { getOwnerQueues } from '../../api/queueApi';
import LiveTokensBox from '../../components/owner/LiveTokensBox';
import QueueActionModal from '../../components/owner/QueueActionModal';

const API_BASE_URL = '/api/v1'; // Assuming default backend URL

// Fallback data if backend is not ready
const fallbackStats = {
  activeQueuesCount: 2,
  customersWaiting: 14,
  completedToday: 42,
  averageWaitingTime: 18,
  lateArrivals: 3,
  recoveryQueueCount: 2
};

const Dashboard = () => {
  const navigate = useNavigate();
  let userStore = {};
  try {
      userStore = JSON.parse(localStorage.getItem('ownerUser') || '{}');
  } catch {}
  const ownerId = userStore.userId;
  const [selectedQueueId, setSelectedQueueId] = React.useState(null);
  const [queueActionState, setQueueActionState] = React.useState({ isOpen: false, action: null });

  const { data: profile } = useQuery({
    queryKey: ['ownerProfile', ownerId],
    queryFn: async () => {
        if (!ownerId) return null;
        const res = await axios.get(`${API_BASE_URL}/owner/profile/${ownerId}`);
        return res.data;
    },
    enabled: !!ownerId
  });

  const businessId = profile?.businessId;

  const { data: business, isLoading: isLoadingBusiness } = useQuery({
    queryKey: ['myBusiness'],
    queryFn: async () => {
      try {
        return await getMyBusiness();
      } catch {
        return null;
      }
    },
    retry: false
  });

  const { data: stats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['dashboardStats', businessId],
    queryFn: async () => {
      try {
        if (!businessId) return fallbackStats;
        const response = await axios.get(`${API_BASE_URL}/owner/dashboard/${businessId}/stats`);
        return response.data;
      } catch (error) {
        console.warn("Failed to fetch dashboard stats, using fallback", error);
        return fallbackStats;
      }
    },
    enabled: !!businessId,
    refetchInterval: 5000, // Poll every 5 seconds
  });

  const { data: queues } = useQuery({
    queryKey: ['queues', businessId],
    queryFn: () => getOwnerQueues(businessId),
    enabled: !!businessId,
  });

  // Default select the first active queue if none is selected
  React.useEffect(() => {
    if (queues && queues.length > 0 && !selectedQueueId) {
      const activeQueue = queues.find(q => q.status === 'ACTIVE');
      if (activeQueue) {
        setSelectedQueueId(activeQueue.queueId);
      } else {
        setSelectedQueueId(queues[0].queueId);
      }
    }
  }, [queues, selectedQueueId]);

  const displayStats = stats || fallbackStats;

  const statCards = [
    { title: 'Customers Waiting', value: displayStats.customersWaiting, icon: <Users size={24} />, color: 'bg-blue-500' },
    { title: 'Active Queues', value: displayStats.activeQueuesCount, icon: <ListOrdered size={24} />, color: 'bg-indigo-500' },
    { title: 'Completed Today', value: displayStats.completedToday, icon: <UserCheck size={24} />, color: 'bg-green-500' },
    { title: 'Avg Wait Time (min)', value: displayStats.averageWaitingTime, icon: <Clock size={24} />, color: 'bg-purple-500' },
    { title: 'Late Arrivals', value: displayStats.lateArrivals, icon: <AlertTriangle size={24} />, color: 'bg-orange-500' },
    { title: 'In Recovery', value: displayStats.recoveryQueueCount, icon: <RotateCcw size={24} />, color: 'bg-red-500' },
  ];

  const quickActions = [
    { 
      name: business ? 'Manage Shop' : 'Register Shop', 
      path: business ? '/owner/shop' : '/owner/business/register', 
      icon: <Settings size={20} /> 
    },
    { name: 'Create Queue', path: '/owner/queues/create', icon: <ListOrdered size={20} /> },
    { name: 'View QR Code', action: 'view', icon: <QrCode size={20} /> },
    { name: 'Download QR', action: 'download', icon: <Download size={20} /> },
    { name: 'Print QR', action: 'print', icon: <Printer size={20} /> },
    { name: 'Recovery Queue', path: '/owner/recovery', icon: <RotateCcw size={20} /> },
    { name: 'Queue Analytics', path: '/owner/analytics', icon: <BarChart3 size={20} /> },
    { name: 'Reports', path: '/owner/reports', icon: <FileText size={20} /> },
  ];

  if (isLoadingStats || isLoadingBusiness) return <div className="flex items-center justify-center h-full">Loading dashboard...</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Cards Section */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4">Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {statCards.map((card, idx) => (
            <div key={idx} className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-xl p-4 border border-white/20 dark:border-gray-700 shadow-sm flex flex-col hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div className={`p-2 rounded-lg text-white ${card.color}`}>
                  {card.icon}
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white">{card.value}</h3>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">{card.title}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Access & Live Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Quick Access Panel */}
        <div className="lg:col-span-2 bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-xl p-6 border border-white/20 dark:border-gray-700 shadow-sm">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4">Quick Access</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {quickActions.map((action, idx) => (
              <button 
                key={idx}
                onClick={() => { 
                  if(action.path) {
                    if(action.path !== '#') navigate(action.path);
                  } else if (action.action) {
                    setQueueActionState({ isOpen: true, action: action.action });
                  }
                }}
                className="flex flex-col items-center justify-center p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all group"
              >
                <div className="text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 mb-2">
                  {action.icon}
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 text-center">
                  {action.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Queue Status Summary using new LiveTokensBox */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-4 mt-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center">
              Live Queue Status
              <span className="flex h-3 w-3 ml-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
            </h2>
            
            {queues && queues.length > 0 && (
              <select 
                value={selectedQueueId || ''} 
                onChange={(e) => setSelectedQueueId(e.target.value)}
                className="p-2 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg shadow-sm"
              >
                {queues.map(q => (
                  <option key={q.queueId} value={q.queueId}>{q.name} ({q.status})</option>
                ))}
              </select>
            )}
          </div>
          
          {selectedQueueId ? (
            <LiveTokensBox queueId={selectedQueueId} compact={true} />
          ) : (
            <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-xl p-12 border border-white/20 dark:border-gray-700 shadow-sm text-center">
               <p className="text-gray-500">No queues available. Please create a queue first.</p>
            </div>
          )}
        </div>
        
      </div>

      {queueActionState.isOpen && (
        <QueueActionModal 
          queues={queues} 
          action={queueActionState.action} 
          onClose={() => setQueueActionState({ isOpen: false, action: null })} 
        />
      )}
    </div>
  );
};

export default Dashboard;
