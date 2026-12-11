import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Users, Settings, Plus, Play, Pause, Square } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../api/axiosConfig';

const OwnerDashboard = () => {
  const navigate = useNavigate();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const userStr = localStorage.getItem('ownerUser');
        if (userStr) {
          const user = JSON.parse(userStr);
          const res = await api.get(`/api/v1/dashboard/owner/${user.userId}/queues`);
          setQueues(res.data || []);
        }
      } catch (error) {
        console.error("Error fetching owner dashboard data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('ownerToken');
    localStorage.removeItem('ownerUser');
    navigate('/');
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'OPEN': return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'PAUSED': return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'CLOSED': return 'text-red-400 bg-red-400/10 border-red-400/20';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  return (
    <div className="animate-in fade-in zoom-in-95 duration-500 pb-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Shop Owner Dashboard</h1>
          <p className="text-gray-400">Manage your business queues and customers.</p>
        </div>
        <button 
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-red-500/20 text-gray-300 hover:text-red-400 rounded-lg transition-colors border border-transparent hover:border-red-500/30"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>

      <motion.div 
        initial="hidden"
        animate="visible"
        variants={{
          hidden: { opacity: 0 },
          visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
        }}
        className="grid md:grid-cols-4 gap-6 mb-8"
      >
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
          className="bg-gray-800 border border-gray-700 rounded-2xl p-6 hover:border-purple-500/50 transition-colors"
        >
          <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-400 mb-4">
            <Users size={24} />
          </div>
          <p className="text-gray-400 mb-1">Total Waiting</p>
          <h3 className="text-3xl font-bold text-white">5</h3>
        </motion.div>
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
          className="bg-gray-800 border border-gray-700 rounded-2xl p-6 hover:border-blue-500/50 transition-colors"
        >
          <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400 mb-4">
            <Play size={24} />
          </div>
          <p className="text-gray-400 mb-1">Active Queues</p>
          <h3 className="text-3xl font-bold text-white">1</h3>
        </motion.div>
        <motion.div 
          variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
          className="md:col-span-2 bg-gradient-to-r from-purple-900/40 to-gray-800 border border-purple-500/30 rounded-2xl p-6 flex items-center justify-between"
        >
          <div>
            <h3 className="text-xl font-bold text-white mb-2">Create New Queue</h3>
            <p className="text-purple-300/70 text-sm max-w-sm">Set up a new queue for a different service or counter in your shop.</p>
          </div>
          <motion.button 
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl p-4 transition-colors shadow-lg shadow-purple-600/20"
          >
            <Plus size={24} />
          </motion.button>
        </motion.div>
      </motion.div>

      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-400">Loading your queues...</p>
        </div>
      ) : (
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Settings className="text-purple-500" />
            Manage Queues
          </h2>

          {queues.length === 0 ? (
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-8 text-center">
              <p className="text-gray-400">You don't have any queues set up yet.</p>
            </div>
          ) : (
            <motion.div 
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.3 } }
              }}
              className="grid lg:grid-cols-2 gap-6"
            >
              {queues.map(queue => (
                <motion.div 
                  key={queue.id} 
                  variants={{
                    hidden: { opacity: 0, scale: 0.95, y: 15 },
                    visible: { opacity: 1, scale: 1, y: 0 }
                  }}
                  className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden shadow-xl"
                >
                  {/* Queue Header */}
                  <div className="p-6 border-b border-gray-700">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-2xl font-bold text-white mb-2">{queue.name}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(queue.status)}`}>
                          {queue.status}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="p-2 bg-gray-700 hover:bg-yellow-500/20 text-gray-400 hover:text-yellow-400 rounded-lg transition-colors" title="Pause Queue">
                          <Pause size={18} />
                        </motion.button>
                        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="p-2 bg-gray-700 hover:bg-red-500/20 text-gray-400 hover:text-red-400 rounded-lg transition-colors" title="Close Queue">
                          <Square size={18} />
                        </motion.button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <motion.div whileHover={{ scale: 1.02 }} className="bg-gray-900 rounded-xl p-4 border border-gray-800">
                        <p className="text-gray-400 text-sm mb-1">Current Token</p>
                        <p className="text-3xl font-bold text-white">#{queue.currentToken}</p>
                      </motion.div>
                      <motion.div whileHover={{ scale: 1.02 }} className="bg-gray-900 rounded-xl p-4 border border-gray-800">
                        <p className="text-gray-400 text-sm mb-1">Waiting</p>
                        <p className="text-3xl font-bold text-purple-400">{queue.totalWaiting} <span className="text-sm font-normal text-gray-500">people</span></p>
                      </motion.div>
                    </div>
                  </div>

                  {/* Actions & Next up */}
                  <div className="p-6 bg-gray-800/50">
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-lg mb-6 shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2"
                    >
                      <Play fill="currentColor" size={20} />
                      Call Next Token
                    </motion.button>

                    <div>
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Up Next</h4>
                      <div className="space-y-2">
                        {queue.recentTokens.map((token, index) => (
                          <motion.div 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.5 + (index * 0.1) }}
                            key={token.number} 
                            className="flex justify-between items-center bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 hover:border-gray-700 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className="bg-gray-800 text-gray-300 font-bold px-2 py-1 rounded text-sm">#{token.number}</span>
                              <span className="text-gray-300 font-medium">{token.name}</span>
                            </div>
                            <button className="text-purple-400 hover:text-purple-300 text-sm font-medium">Message</button>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;
