import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Clock, UserPlus, XCircle, RefreshCw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getMyBusiness } from '../../api/businessApi';
import { getAnalyticsDashboard } from '../../api/analyticsApi';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

const StatCard = ({ title, value, icon, subtitle }) => (
  <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-2xl p-6 border border-white/20 dark:border-gray-700 shadow-sm flex items-center gap-4">
    <div className="p-3 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl">
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{value}</h3>
      {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
    </div>
  </div>
);

const QueueAnalytics = () => {
  const navigate = useNavigate();

  // Get business details first
  const { data: business, isLoading: businessLoading } = useQuery({
    queryKey: ['myBusiness'],
    queryFn: async () => {
      try { return await getMyBusiness(); }
      catch { return null; }
    }
  });

  // Get analytics data using business.id
  const { data: analytics, isLoading: analyticsLoading, refetch } = useQuery({
    queryKey: ['analytics', business?.id],
    queryFn: () => getAnalyticsDashboard(business.id),
    enabled: !!business?.id,
  });

  if (businessLoading || analyticsLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <RefreshCw className="animate-spin text-purple-500" size={32} />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="p-8 text-center text-gray-500">
        Please register your business first.
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-8 text-center text-gray-500">
        Failed to load analytics data.
      </div>
    );
  }

  const { overview, dailyTrends, statusDistribution, customerTypeDistribution } = analytics;

  // Format data for Pie Chart
  const customerTypeData = Object.keys(customerTypeDistribution).map(key => ({
    name: key,
    value: customerTypeDistribution[key]
  }));

  // Format data for Bar Chart
  const statusData = Object.keys(statusDistribution).map(key => ({
    name: key,
    value: statusDistribution[key]
  }));

  return (
    <div className="animate-in fade-in duration-500 pb-12 max-w-6xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex justify-between items-center bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-2xl p-6 border border-white/20 dark:border-gray-700 shadow-sm">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <ArrowLeft className="text-gray-600 dark:text-gray-300" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Queue Analytics</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Overview of your queue performance</p>
          </div>
        </div>
        <button onClick={() => refetch()} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
          <RefreshCw size={18} className="text-gray-600 dark:text-gray-300" />
        </button>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Served" 
          value={overview.totalCustomersServed} 
          icon={<Users size={24} />} 
          subtitle="All time customers"
        />
        <StatCard 
          title="Avg Wait Time" 
          value={`${overview.averageWaitTimeMinutes}m`} 
          icon={<Clock size={24} />} 
          subtitle="Across all queues"
        />
        <StatCard 
          title="Walk-Ins" 
          value={`${overview.walkInPercentage}%`} 
          icon={<UserPlus size={24} />} 
          subtitle="Of total customers"
        />
        <StatCard 
          title="Cancellation Rate" 
          value={`${overview.cancellationRate}%`} 
          icon={<XCircle size={24} />} 
          subtitle="Cancelled / Skipped"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Daily Trends Chart */}
        <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-2xl p-6 border border-white/20 dark:border-gray-700 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Daily Customer Traffic</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                <YAxis yAxisId="left" stroke="#8b5cf6" fontSize={12} />
                <YAxis yAxisId="right" orientation="right" stroke="#10b981" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="customerCount" name="Customers" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line yAxisId="right" type="monotone" dataKey="avgWaitTime" name="Avg Wait (min)" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Customer Type Pie Chart */}
        <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-2xl p-6 border border-white/20 dark:border-gray-700 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Customer Types</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={customerTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {customerTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }} 
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Token Status Bar Chart */}
        <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-2xl p-6 border border-white/20 dark:border-gray-700 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Token Outcomes</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }} 
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[(index + 1) % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};

export default QueueAnalytics;
