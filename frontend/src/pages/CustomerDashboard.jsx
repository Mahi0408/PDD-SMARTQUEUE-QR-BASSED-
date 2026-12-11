import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Search, MapPin, Clock, Ticket, Compass } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../api/axiosConfig';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
const CustomerDashboard = () => {
  const navigate = useNavigate();
  const [activeTokens, setActiveTokens] = useState([]);
  const [nearbyBusinesses, setNearbyBusinesses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      const token = localStorage.getItem('customerToken');
      const userStr = localStorage.getItem('customerUser');
      if (!token || !userStr) {
        navigate(`/login/customer?redirect=${encodeURIComponent('/customer/dashboard')}`);
        return;
      }
      setLoading(true);
      try {
        const user = JSON.parse(userStr);
        const [tokensRes, bizRes] = await Promise.all([
          api.get(`/api/v1/dashboard/customer/${user.userId}/tokens`),
          api.get(`/api/v1/dashboard/customer/nearby-businesses`)
        ]);
        setActiveTokens(tokensRes.data || []);
        setNearbyBusinesses(bizRes.data || []);
      } catch (error) {
        console.error("Error fetching dashboard data", error);
        if (error?.response?.status === 401 || error?.response?.status === 403) {
          navigate(`/login/customer?redirect=${encodeURIComponent('/customer/dashboard')}`);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [navigate]);

  useEffect(() => {
    // Determine backend URL from api config or use relative path
    const backendUrl = api.defaults.baseURL || '';
    
    const client = new Client({
      webSocketFactory: () => new SockJS(`${backendUrl}/ws`),
      onConnect: () => {
        console.log('Connected to WebSocket');
        client.subscribe('/topic/shops/status', (message) => {
          if (message.body) {
            const updatedShop = JSON.parse(message.body);
            console.log('Received shop update:', updatedShop);
            setNearbyBusinesses(prevShops => {
              // Update the specific shop in the array or add it if not found
              const index = prevShops.findIndex(s => s.businessId === updatedShop.businessId);
              if (index !== -1) {
                const newShops = [...prevShops];
                newShops[index] = { ...newShops[index], ...updatedShop };
                return newShops;
              }
              // If it's a new shop near the user, we could potentially add it, 
              // but for now let's just update existing ones to avoid unexpected UI jumps.
              return prevShops;
            });
          }
        });
      },
      onStompError: (frame) => {
        console.error('Broker reported error: ' + frame.headers['message']);
        console.error('Additional details: ' + frame.body);
      },
      onWebSocketError: (error) => {
        console.error('Error with websocket', error);
      }
    });

    client.activate();

    return () => {
      client.deactivate();
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('customerToken');
    localStorage.removeItem('customerUser');
    navigate('/');
  };

  return (
    <div className="animate-in fade-in zoom-in-95 duration-500 pb-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Customer Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your queues and discover nearby businesses.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/customer/scan')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-lg shadow-blue-500/20"
          >
            <Compass size={18} />
            <span className="font-medium">Scan QR</span>
          </button>
          <button 
            onClick={() => navigate('/customer/history')}
            className="flex items-center gap-2 px-4 py-2 bg-white/70 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg transition-colors border border-gray-200 dark:border-gray-700 shadow-sm"
          >
            <Clock size={18} />
            <span className="font-medium">History</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-white/70 dark:bg-gray-800 hover:bg-red-500/10 dark:hover:bg-red-500/20 text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors border border-gray-200 dark:border-transparent shadow-sm"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-gray-400">Loading your queues...</p>
        </div>
      ) : (
        <div className="space-y-8">
          
          {/* Active Tokens Section */}
          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Ticket className="text-blue-500" />
              My Active Tokens
            </h2>
            
            {activeTokens.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/70 dark:bg-gray-800/50 border border-white/20 dark:border-gray-700/50 rounded-2xl p-8 text-center shadow-lg"
              >
                <p className="text-gray-500 dark:text-gray-400">You haven't joined any queues yet.</p>
              </motion.div>
            ) : (
              <motion.div 
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: { opacity: 0 },
                  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
                }}
                className="grid md:grid-cols-2 gap-4"
              >
                {activeTokens.map(token => (
                  <motion.div 
                    key={token.id} 
                    variants={{
                      hidden: { opacity: 0, scale: 0.95, y: 10 },
                      visible: { opacity: 1, scale: 1, y: 0 }
                    }}
                    whileHover={{ scale: 1.02, translateY: -4 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="bg-gradient-to-br from-blue-50/80 to-white dark:from-blue-900/40 dark:to-gray-800 border border-blue-200 dark:border-blue-500/30 rounded-2xl p-6 shadow-lg shadow-blue-500/5 dark:shadow-blue-900/20 relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 bg-blue-600 text-white font-bold text-xl px-4 py-2 rounded-bl-2xl">
                      #{token.myTokenNumber}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{token.businessName}</h3>
                    <p className="text-blue-600 dark:text-blue-300 text-sm font-medium mb-4 flex items-center gap-2 animate-fade-in">
                      {token.queueName}
                      {token.status && token.status !== 'WAITING' && (
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-black tracking-wider ${
                          token.status === 'SERVING' ? 'bg-green-600 text-white' :
                          token.status === 'CALLED' ? 'bg-green-500 text-white animate-pulse' :
                          token.status === 'HOLD' ? 'bg-yellow-600 text-black' :
                          token.status === 'RECOVERY' ? 'bg-amber-500 text-black border border-amber-400/50' : 'bg-blue-600 text-white'
                        }`}>
                          {token.status}
                        </span>
                      )}
                    </p>
                    
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-3 border border-gray-200/60 dark:border-gray-700">
                        <p className="text-gray-500 dark:text-gray-400 text-xs mb-1">Currently Serving</p>
                        <p className="text-2xl font-bold text-gray-950 dark:text-white">#{token.currentServing}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-3 border border-gray-200/60 dark:border-gray-700">
                        <p className="text-gray-500 dark:text-gray-400 text-xs mb-1">Est. Wait</p>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{token.estWaitTime} min</p>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => navigate(`/customer/tokens/${token.tokenId}`)}
                      className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-white rounded-lg transition-colors text-sm font-medium border border-gray-200 dark:border-transparent"
                    >
                      View Details
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </section>

          {/* Explore Nearby Businesses */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <MapPin className="text-purple-500" />
                Nearby Businesses
              </h2>
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Search shops..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-white/70 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-full pl-10 pr-4 py-2 text-sm text-gray-950 dark:text-white focus:border-purple-500 focus:outline-none"
                />
                <Search className="absolute left-3 top-2.5 text-gray-400 dark:text-gray-500" size={16} />
              </div>
            </div>

            <motion.div 
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } }
              }}
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {nearbyBusinesses
                .filter((shop) => {
                  const q = searchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (shop.name || '').toLowerCase().includes(q) ||
                    (shop.category || '').toLowerCase().includes(q) ||
                    (shop.address || '').toLowerCase().includes(q)
                  );
                })
                .map(shop => (
                <motion.div 
                  key={shop.id} 
                  variants={{
                    hidden: { opacity: 0, scale: 0.95, y: 15 },
                    visible: { opacity: 1, scale: 1, y: 0 }
                  }}
                  whileHover={{ scale: 1.03, translateY: -4 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  className="bg-white/70 dark:bg-gray-800 border border-white/20 dark:border-gray-700 rounded-2xl p-5 hover:border-purple-500/50 transition-colors group cursor-pointer relative overflow-hidden shadow-lg shadow-gray-100/50 dark:shadow-none"
                >
                  {shop.isActive && (
                    <div className="absolute top-0 right-0 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-bl-xl">
                      Active
                    </div>
                  )}
                  {!shop.isActive && (
                    <div className="absolute top-0 right-0 bg-gray-600 text-white text-xs font-bold px-3 py-1 rounded-bl-xl">
                      Inactive
                    </div>
                  )}
                  <div className="flex justify-between items-start mb-2 mt-2">
                    <h3 className="font-bold text-gray-950 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{shop.name}</h3>
                    <span className="text-xs bg-gray-100 dark:bg-gray-900 text-gray-600 dark:text-gray-400 px-2 py-1 rounded-md border border-gray-200 dark:border-gray-700">{shop.category}</span>
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-gray-500 dark:text-gray-400 text-sm line-clamp-1 flex items-center gap-1 flex-1">
                      <MapPin size={12} className="text-gray-450 dark:text-gray-500 flex-shrink-0" />
                      <span className="truncate">{shop.address}</span>
                    </p>
                    {shop.googleMapsUrl && (
                      <a 
                        href={shop.googleMapsUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 p-1 rounded-lg hover:bg-blue-500/10 transition-colors ml-2 flex-shrink-0"
                        title="Get Directions on Google Maps"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Compass size={16} />
                      </a>
                    )}
                  </div>
                  
                  <div className="flex flex-col gap-2 mb-4 text-xs text-gray-550 dark:text-gray-400">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Clock size={12} className="text-blue-600 dark:text-blue-400" /> 
                        {shop.openingTime} - {shop.closingTime}
                      </span>
                    </div>
                    {shop.contactDetails && shop.contactDetails !== "N/A" && (
                      <div className="flex items-center gap-1 text-gray-450 dark:text-gray-500">
                        <span>Contact: {shop.contactDetails}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center text-sm pt-3 border-t border-gray-200 dark:border-gray-700/50">
                    <span className={`flex items-center gap-1 ${shop.isActive ? 'text-green-600 dark:text-green-400' : 'text-gray-500'} bg-gray-100 dark:bg-gray-900 px-2 py-1 rounded-md`}>
                      <Ticket size={14} />
                      {shop.openQueues} open queues
                    </span>
                    <span className="text-gray-500 bg-gray-100 dark:bg-gray-900 px-2 py-1 rounded-md">{shop.distance}</span>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </section>

        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
