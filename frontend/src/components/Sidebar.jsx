import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Info, X, Sun, Moon, Clock, User, LogOut, Home } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const Sidebar = () => {
  const [showAbout, setShowAbout] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Dark mode state synced with localStorage
  const [isDarkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  // Check if a customer user is logged in
  const [isCustomer, setIsCustomer] = useState(false);

  // Sync dark mode class on HTML tag
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Update customer status whenever route changes (login/logout checks)
  useEffect(() => {
    const customerUserStr = localStorage.getItem('customerUser');
    if (customerUserStr) {
      try {
        const user = JSON.parse(customerUserStr);
        setIsCustomer(user.role === 'ROLE_CUSTOMER' || user.role === 'CUSTOMER');
      } catch {
        setIsCustomer(false);
      }
    } else {
      setIsCustomer(false);
    }
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('customerToken');
    localStorage.removeItem('customerUser');
    sessionStorage.removeItem('dismissProfileReminder');
    setIsCustomer(false);
    navigate('/');
  };

  const handleHomeClick = () => {
    const customerUserStr = localStorage.getItem('customerUser');
    if (customerUserStr) {
      try {
        const user = JSON.parse(customerUserStr);
        if (user.role === 'ROLE_CUSTOMER' || user.role === 'CUSTOMER') {
          navigate('/customer/dashboard');
          return;
        }
      } catch {}
    }
    const ownerUserStr = localStorage.getItem('ownerUser');
    if (ownerUserStr) {
      try {
        const user = JSON.parse(ownerUserStr);
        if (user.role === 'ROLE_OWNER' || user.role === 'OWNER') {
          navigate('/owner/dashboard');
          return;
        }
      } catch {}
    }
    navigate('/');
  };

  return (
    <>
      <div className="w-20 hover:w-64 backdrop-blur-xl bg-white/40 dark:bg-gray-900/60 border-r border-white/40 dark:border-gray-800/50 h-full flex flex-col py-6 relative z-20 transition-all duration-500 ease-in-out group shadow-2xl">
        
        {/* Logo / Home Button */}
        <button 
          onClick={handleHomeClick}
          className="mx-4 h-12 rounded-xl bg-blue-500/10 flex items-center text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 transition-all duration-300 mb-6 px-3 overflow-hidden shrink-0"
          title="Home"
        >
          <Home size={24} className="shrink-0" />
          <span className="ml-4 font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto">Home</span>
        </button>

        {/* Customer Navigation Links */}
        {isCustomer && (
          <div className="flex flex-col gap-2 mb-auto">
            <button 
              onClick={() => navigate('/customer/dashboard')}
              className={`mx-4 h-12 rounded-xl flex items-center transition-all duration-300 px-3 overflow-hidden shrink-0 ${location.pathname === '/customer/dashboard' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-800/50'}`}
              title="Dashboard"
            >
              <LayoutDashboard size={24} className="shrink-0" />
              <span className="ml-4 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto">Dashboard</span>
            </button>

            <button 
              onClick={() => navigate('/customer/history')}
              className={`mx-4 h-12 rounded-xl flex items-center transition-all duration-300 px-3 overflow-hidden shrink-0 ${location.pathname === '/customer/history' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-800/50'}`}
              title="History"
            >
              <Clock size={24} className="shrink-0" />
              <span className="ml-4 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto">My History</span>
            </button>

            <button 
              onClick={() => navigate('/customer/profile')}
              className={`mx-4 h-12 rounded-xl flex items-center transition-all duration-300 px-3 overflow-hidden shrink-0 ${location.pathname === '/customer/profile' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-800/50'}`}
              title="Profile Settings"
            >
              <User size={24} className="shrink-0" />
              <span className="ml-4 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto">Profile Settings</span>
            </button>
          </div>
        )}

        {!isCustomer && <div className="mb-auto"></div>}

        {/* Footer Actions (Theme Toggle & About) */}
        <div className="flex flex-col gap-2 mt-auto">
          {/* Theme Toggle Button */}
          <button 
            onClick={() => setDarkMode(!isDarkMode)}
            className="mx-4 h-12 rounded-xl flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-800/50 transition-all duration-300 px-3 overflow-hidden shrink-0"
            title={isDarkMode ? "Light Mode" : "Dark Mode"}
          >
            {isDarkMode ? <Sun size={24} className="shrink-0" /> : <Moon size={24} className="shrink-0" />}
            <span className="ml-4 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto">
              {isDarkMode ? "Light Mode" : "Dark Mode"}
            </span>
          </button>
        
          {/* About Button at Bottom */}
          <button 
            onClick={() => setShowAbout(true)}
            className="mx-4 h-12 rounded-xl flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-gray-800/50 transition-all duration-300 px-3 overflow-hidden shrink-0"
            title="About"
          >
            <Info size={24} className="shrink-0" />
            <span className="ml-4 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto">About SmartQueue</span>
          </button>

          {/* Logout Button (if customer is logged in) */}
          {isCustomer && (
            <button 
              onClick={handleLogout}
              className="mx-4 h-12 rounded-xl flex items-center text-red-650 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all duration-300 px-3 overflow-hidden shrink-0 mt-1 border border-transparent hover:border-red-200 dark:hover:border-red-900/30"
              title="Logout"
            >
              <LogOut size={24} className="shrink-0" />
              <span className="ml-4 font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto">Logout</span>
            </button>
          )}
        </div>
      </div>

      {/* About Modal */}
      {showAbout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Info className="text-blue-500" />
                About SmartQueue
              </h2>
              <button 
                onClick={() => setShowAbout(false)}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 text-gray-600 dark:text-gray-300 space-y-4 text-sm leading-relaxed">
              <p>
                SmartQueue is an advanced queue management and shop discovery platform.
              </p>
              <p>
                This testing portal is designed to connect directly with the Spring Boot & MongoDB backend to test full end-to-end functionality, including OTP verifications, secure registrations, and OpenStreetMap Nominatim geocoding.
              </p>
              <p className="text-gray-400 dark:text-gray-500 mt-4 text-xs">
                Version 1.0.0
              </p>
            </div>
            <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30 flex justify-end">
              <button 
                onClick={() => setShowAbout(false)}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-blue-500/30"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
