import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, User, Mail, Phone, Accessibility, Calendar, HelpCircle, Loader2 } from 'lucide-react';
import { getCustomerProfile, updateCustomerProfile } from '../api/customerQueueApi';

const CustomerProfile = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  let userStore = {};
  try {
    userStore = JSON.parse(localStorage.getItem('customerUser') || '{}');
  } catch (e) {
    console.error("Failed to parse customerUser", e);
  }
  const userId = userStore.userId;

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    phoneNumber: '',
    gender: 'MALE',
    age: '',
    isPhysicallyChallenged: false,
    accessibilityDetails: ''
  });

  const { data: profile, isLoading } = useQuery({
    queryKey: ['customerProfile', userId],
    queryFn: () => getCustomerProfile(userId),
    enabled: !!userId
  });

  useEffect(() => {
    if (profile) {
      const hasNeeds = profile.accessibilityNeeds && 
                       profile.accessibilityNeeds.trim() !== '' && 
                       profile.accessibilityNeeds.toLowerCase() !== 'no' && 
                       profile.accessibilityNeeds.toLowerCase() !== 'false' && 
                       profile.accessibilityNeeds.toLowerCase() !== 'none';
      setFormData({
        name: profile.name || '',
        username: profile.username || '',
        email: profile.email || '',
        phoneNumber: profile.phoneNumber || '',
        gender: profile.gender || 'MALE',
        age: profile.age || '',
        isPhysicallyChallenged: hasNeeds,
        accessibilityDetails: hasNeeds ? profile.accessibilityNeeds : ''
      });
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: (updatedData) => updateCustomerProfile(userId, updatedData),
    onSuccess: () => {
      queryClient.invalidateQueries(['customerProfile', userId]);
      alert('Profile updated successfully!');
      navigate('/customer/dashboard');
    },
    onError: (err) => {
      alert(err?.response?.data?.message || 'Failed to update profile. Please try again.');
    }
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const { isPhysicallyChallenged, accessibilityDetails, ...rest } = formData;
    updateMutation.mutate({
      ...rest,
      age: formData.age ? parseInt(formData.age) : null,
      accessibilityNeeds: isPhysicallyChallenged ? (accessibilityDetails || 'Yes') : 'No'
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto pb-12 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate('/customer/dashboard')}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors text-gray-600 dark:text-gray-400"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile Settings</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage your profile details and preferences</p>
        </div>
      </div>

      {/* Profile Form Card */}
      <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md border border-white/20 dark:border-gray-700/50 rounded-3xl p-6 md:p-8 shadow-xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Full Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Full Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <User size={18} />
              </span>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                className="pl-10 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                placeholder="Full Name"
                required
              />
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <User size={18} />
              </span>
              <input
                id="username"
                name="username"
                type="text"
                value={formData.username}
                onChange={handleChange}
                className="pl-10 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                placeholder="Username"
                required
              />
            </div>
          </div>

          {/* Email (Read Only / Non-editable) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <Mail size={18} />
              </span>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                disabled
                className="pl-10 w-full p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-not-allowed outline-none"
              />
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Email address cannot be changed.</p>
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Phone Number</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <Phone size={18} />
              </span>
              <input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                value={formData.phoneNumber}
                onChange={handleChange}
                className="pl-10 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                placeholder="Phone Number"
                required
              />
            </div>
          </div>

          {/* Grid for Age and Gender */}
          <div className="grid grid-cols-2 gap-4">
            {/* Age */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Age</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Calendar size={18} />
                </span>
                <input
                  id="age"
                  name="age"
                  type="number"
                  value={formData.age}
                  onChange={handleChange}
                  className="pl-10 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  placeholder="Age"
                  min="0"
                  max="120"
                  required
                />
              </div>
            </div>

            {/* Gender */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Gender</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <HelpCircle size={18} />
                </span>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="pl-10 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all appearance-none"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Accessibility Needs Toggle & Textarea */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Physically Challenged?</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 pointer-events-none">
                  <Accessibility size={18} />
                </span>
                <select
                  id="isPhysicallyChallenged"
                  name="isPhysicallyChallenged"
                  value={formData.isPhysicallyChallenged ? "YES" : "NO"}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    isPhysicallyChallenged: e.target.value === "YES",
                    accessibilityDetails: e.target.value === "YES" ? prev.accessibilityDetails : ''
                  }))}
                  className="pl-10 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all appearance-none"
                >
                  <option value="NO">No</option>
                  <option value="YES">Yes</option>
                </select>
              </div>
            </div>

            {formData.isPhysicallyChallenged && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Specify Accessibility Details / Problem</label>
                <div className="relative">
                  <span className="absolute top-3 left-3 text-gray-400">
                    <Accessibility size={18} />
                  </span>
                  <textarea
                    id="accessibilityDetails"
                    name="accessibilityDetails"
                    value={formData.accessibilityDetails}
                    onChange={e => setFormData(prev => ({ ...prev, accessibilityDetails: e.target.value }))}
                    rows="3"
                    className="pl-10 w-full p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                    placeholder="Describe the accessibility needs or problem..."
                    required
                  ></textarea>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg hover:shadow-blue-500/20 flex justify-center items-center gap-2 disabled:opacity-50"
          >
            {updateMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : null}
            {updateMutation.isPending ? 'Saving changes...' : 'Save Profile'}
          </button>

        </form>
      </div>

    </div>
  );
};

export default CustomerProfile;
