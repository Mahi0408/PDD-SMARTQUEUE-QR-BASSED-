import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axiosConfig';
import {
  LayoutDashboard,
  Store,
  ListOrdered,
  RotateCcw,
  BarChart3,
  FileText,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Mail,
  Clock
} from 'lucide-react';

const OwnerLayout = () => {
  const [isDarkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });
  const navigate = useNavigate();
  const location = useLocation();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showProfileReminder, setShowProfileReminder] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const dropdownRef = React.useRef(null);

  React.useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  let userStore = {};
  try {
    userStore = JSON.parse(localStorage.getItem('ownerUser') || '{}');
  } catch (e) {
    console.error("Invalid user store in localStorage", e);
  }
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

  const owner = {
    businessName: profile?.businessName || "SmartQueue Store",
    name: profile?.ownerName || "Loading...",
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.ownerName || 'User')}&background=random`
  };

  // Sync dark mode with HTML tag
  React.useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  React.useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (profile && (!profile.startTime || !profile.closeTime || !profile.description)) {
      setShowProfileReminder(true);
    }
  }, [profile]);

  const navItems = [
    { name: 'Dashboard', path: '/owner/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'Manage Shop', path: '/owner/shop', icon: <Store size={20} /> },
    { name: 'Manage Queues', path: '/owner/queues', icon: <ListOrdered size={20} /> },
    { name: 'Recovery Queue', path: '/owner/recovery', icon: <RotateCcw size={20} /> },
    { name: 'Queue History', path: '/owner/history', icon: <FileText size={20} /> },
    { name: 'Queue Analytics', path: '/owner/analytics', icon: <BarChart3 size={20} /> },
    { name: 'Reports', path: '/owner/reports', icon: <FileText size={20} /> },
    { name: 'Notifications', path: '/owner/notifications', icon: <Bell size={20} /> },
    { name: 'Profile Settings', path: '/owner/profile', icon: <Settings size={20} /> },
  ];

  const handleLogout = () => {
    localStorage.removeItem('ownerToken');
    localStorage.removeItem('ownerUser');
    navigate('/login/owner');
  };

  return (
    <div className={`flex h-screen overflow-hidden ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>

      {/* Sidebar */}
      <aside
        className={`w-20 hover:w-64 group
          transition-all duration-500 ease-in-out 
          flex flex-col bg-white/70 dark:bg-gray-900/80 backdrop-blur-xl border-r border-white/20 dark:border-gray-800 shadow-lg
          hidden md:flex z-20 relative`}
      >
        <div className="h-16 flex items-center justify-center px-4 border-b dark:border-gray-700 overflow-hidden relative shrink-0">
          <span className="text-xl font-bold text-blue-600 dark:text-blue-400 truncate opacity-0 group-hover:opacity-100 transition-opacity duration-500 absolute left-4">SmartQueue</span>
          <div className="p-1 rounded-md text-gray-500 group-hover:opacity-0 transition-opacity duration-300 absolute">
            <Menu size={24} />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.path);
              return (
                <li key={item.name}>
                  <button
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center justify-center group-hover:justify-start px-3 py-3 rounded-lg transition-all duration-300 overflow-hidden shrink-0
                      ${isActive 
                        ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 font-medium' 
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    title={item.name}
                  >
                    <span className="shrink-0 flex justify-center w-6">{item.icon}</span>
                    <span className="ml-3 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto overflow-hidden">{item.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t dark:border-gray-700 mt-auto shrink-0">
          <button
            onClick={handleLogout}
            className={`w-full flex items-center justify-center group-hover:justify-start px-3 py-3 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-300 overflow-hidden shrink-0`}
            title="Logout"
          >
            <span className="shrink-0 flex justify-center w-6"><LogOut size={20} /></span>
            <span className="ml-3 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-500 w-0 group-hover:w-auto overflow-hidden">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top Navbar */}
        <header className="h-16 bg-white/70 dark:bg-gray-900/80 backdrop-blur-xl border-b border-white/20 dark:border-gray-800 shadow-sm flex items-center justify-between px-4 lg:px-8 z-10">
          <div className="flex items-center">
            {/* Mobile menu button */}
            <button className="md:hidden mr-4 text-gray-500 hover:text-gray-700">
              <Menu size={24} />
            </button>
            <div className="flex flex-col">
              <h1 className="text-lg font-bold text-gray-800 dark:text-white leading-tight">{owner.businessName}</h1>
              <span className="text-xs text-gray-500 dark:text-gray-400">Welcome back, {owner.name}</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="hidden sm:inline-block text-sm font-medium text-gray-600 dark:text-gray-300">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>

            <button
              onClick={() => setDarkMode(!isDarkMode)}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button className="relative p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors">
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-gray-800"></span>
            </button>

            <div className="relative" ref={dropdownRef}>
              <div 
                className="h-8 w-8 rounded-full bg-gray-200 overflow-hidden border border-gray-300 dark:border-gray-600 cursor-pointer"
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              >
                <img src={owner.avatar} alt="Profile" className="h-full w-full object-cover" />
              </div>

              {showProfileDropdown && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-100 dark:border-gray-700 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{owner.businessName}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{owner.name}</p>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                      <Mail size={16} className="mr-3 text-gray-400" />
                      <span className="truncate">{profile?.email || 'No email provided'}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                      <Clock size={16} className="mr-3 text-gray-400" />
                      <span>{profile?.startTime || '--:--'} - {profile?.closeTime || '--:--'}</span>
                    </div>
                  </div>
                  <div className="p-2 border-t border-gray-100 dark:border-gray-700">
                    <button 
                      onClick={() => {
                        setShowProfileDropdown(false);
                        navigate('/owner/profile');
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                    >
                      Edit Profile Settings
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 relative">
          <Outlet />
          
          {showProfileReminder && (
            <div className="fixed bottom-6 right-6 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-blue-200 dark:border-blue-800 p-4 max-w-sm animate-in slide-in-from-bottom-5 z-50">
              <div className="flex items-start justify-between">
                <div className="flex items-start">
                  <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-full mr-3 text-blue-600 dark:text-blue-400">
                    <Bell size={20} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white text-sm">Action Required</h4>
                    <p className="text-gray-600 dark:text-gray-300 text-xs mt-1">
                      Please complete building your profile, including shop timings and description.
                    </p>
                    <button 
                      onClick={() => {
                        setShowProfileReminder(false);
                        navigate('/owner/profile');
                      }}
                      className="mt-3 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white py-1.5 px-3 rounded transition-colors"
                    >
                      Complete Profile
                    </button>
                  </div>
                </div>
                <button onClick={() => setShowProfileReminder(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <X size={16} />
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default OwnerLayout;
