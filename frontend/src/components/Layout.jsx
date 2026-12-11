import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useQuery } from '@tanstack/react-query';
import { Mail, Calendar, User, Accessibility, LogOut, Settings, HelpCircle, Phone } from 'lucide-react';
import api from '../api/axiosConfig';

const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const dropdownRef = useRef(null);

  // Check if customer is logged in
  const [customer, setCustomer] = useState(null);

  useEffect(() => {
    const customerUserStr = localStorage.getItem('customerUser');
    if (customerUserStr) {
      try {
        setCustomer(JSON.parse(customerUserStr));
      } catch {
        setCustomer(null);
      }
    } else {
      setCustomer(null);
    }
  }, [location.pathname]);

  // Read clicks outside profile dropdown to close it
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch complete profile using React Query so we can get age, gender, accessibility needs
  const { data: profile } = useQuery({
    queryKey: ['customerProfile', customer?.userId],
    queryFn: async () => {
      if (!customer?.userId) return null;
      const res = await api.get(`/api/v1/customer/profile/${customer.userId}`);
      return res.data;
    },
    enabled: !!customer?.userId
  });

  // Verify completeness and show modal reminder if needed
  useEffect(() => {
    if (profile) {
      const isDismissed = sessionStorage.getItem('dismissProfileReminder') === 'true';
      // Profile is incomplete if critical details like age, phone, or gender are not present
      const isIncomplete = !profile.age || !profile.phoneNumber || !profile.gender;
      if (isIncomplete && !isDismissed) {
        setShowReminder(true);
      } else {
        setShowReminder(false);
      }
    }
  }, [profile]);

  const handleLogout = () => {
    localStorage.removeItem('customerToken');
    localStorage.removeItem('customerUser');
    sessionStorage.removeItem('dismissProfileReminder');
    setCustomer(null);
    setShowProfileDropdown(false);
    navigate('/');
  };

  const handleSkipReminder = () => {
    sessionStorage.setItem('dismissProfileReminder', 'true');
    setShowReminder(false);
  };

  const handleCompleteProfile = () => {
    sessionStorage.setItem('dismissProfileReminder', 'true');
    setShowReminder(false);
    navigate('/customer/profile');
  };

  const avatarUrl = profile
    ? `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || 'User')}&background=random`
    : `https://ui-avatars.com/api/?name=User&background=random`;

  return (
    <div className="flex h-screen w-full bg-transparent overflow-hidden text-gray-900 dark:text-gray-100 transition-colors duration-500">
      <Sidebar />
      <main className="flex-1 h-full overflow-y-auto relative z-0 flex flex-col">
        {/* Customer Header - Only shown if customer is logged in */}
        {customer && (
          <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-150 dark:border-gray-700 flex items-center justify-between px-8 z-10 shrink-0">
            <div>
              <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                Welcome back, <span className="text-gray-900 dark:text-white font-bold">{profile?.name || customer.email}</span>
              </span>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Profile Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <div 
                  className="h-8 w-8 rounded-full bg-gray-200 overflow-hidden border border-gray-300 dark:border-gray-600 cursor-pointer"
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                >
                  <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                </div>

                {showProfileDropdown && (
                  <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-150 dark:border-gray-700 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full overflow-hidden border border-gray-300 dark:border-gray-600 shrink-0">
                        <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{profile?.name || 'Customer'}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">@{profile?.username || 'username'}</p>
                      </div>
                    </div>
                    
                    <div className="p-4 space-y-3 text-sm text-gray-600 dark:text-gray-300">
                      <div className="flex items-center">
                        <Mail size={16} className="mr-3 text-gray-450 dark:text-gray-500 shrink-0" />
                        <span className="truncate">{profile?.email}</span>
                      </div>
                      <div className="flex items-center">
                        <Phone size={16} className="mr-3 text-gray-450 dark:text-gray-500 shrink-0" />
                        <span>{profile?.phoneNumber || 'No phone number'}</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar size={16} className="mr-3 text-gray-450 dark:text-gray-500 shrink-0" />
                        <span>Age: {profile?.age || 'Not specified'}</span>
                      </div>
                      <div className="flex items-center">
                        <HelpCircle size={16} className="mr-3 text-gray-450 dark:text-gray-500 shrink-0" />
                        <span>Gender: <span className="capitalize">{profile?.gender?.toLowerCase() || 'Not specified'}</span></span>
                      </div>
                      {profile?.accessibilityNeeds && (
                        <div className="flex items-start">
                          <Accessibility size={16} className="mr-3 mt-0.5 text-gray-450 dark:text-gray-500 shrink-0" />
                          <span className="line-clamp-2">Needs: {profile.accessibilityNeeds}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-2 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/30 flex flex-col gap-1">
                      <button 
                        onClick={() => { navigate('/customer/profile'); setShowProfileDropdown(false); }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-800 rounded-lg transition-colors font-medium text-left border border-transparent hover:border-gray-200 dark:hover:border-gray-700"
                      >
                        <Settings size={16} className="text-gray-400" />
                        Profile Settings
                      </button>
                      <button 
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors font-semibold text-left"
                      >
                        <LogOut size={16} />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>
        )}

        <div className="p-8 max-w-6xl mx-auto min-h-full flex-1 w-full">
          <Outlet />
        </div>
      </main>

      {/* Profile Completion Reminder Modal */}
      {showReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-3xl w-full max-w-md shadow-2xl p-6 overflow-hidden animate-in zoom-in-95 duration-200 text-center">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Complete Your Profile</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
              Your profile is missing critical details (such as age, gender, or phone number). Complete them now to receive better updates and queue notifications.
            </p>
            <div className="flex flex-col gap-2">
              <button 
                onClick={handleCompleteProfile}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg hover:shadow-blue-500/20"
              >
                Complete Profile
              </button>
              <button 
                onClick={handleSkipReminder}
                className="w-full py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-650 text-gray-700 dark:text-gray-300 rounded-xl transition-colors text-sm font-medium"
              >
                Skip until next login
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Layout;
