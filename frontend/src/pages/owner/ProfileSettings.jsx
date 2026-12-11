import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axiosConfig';
import { Save, User, Mail, Phone, MapPin, Camera, Clock, FileText, ImagePlus, X, ArrowLeft } from 'lucide-react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

const ProfileSettings = () => {
  const userStore = JSON.parse(localStorage.getItem('ownerUser') || '{}');
  const ownerId = userStore.userId;
  const queryClient = useQueryClient();
  
  const [profile, setProfile] = useState({
    ownerName: '',
    email: '',
    phone: '',
    address: '',
    businessName: '',
    startTime: '',
    closeTime: '',
    description: '',
    profilePictureUrl: '',
    shopImages: [],
    emailNotifications: true,
    smsNotifications: false
  });

  const { data: profileData } = useQuery({
    queryKey: ['ownerProfile', ownerId],
    queryFn: async () => {
      if (!ownerId) return null;
      const res = await api.get(`/api/v1/owner/profile/${ownerId}`);
      return res.data;
    },
    enabled: !!ownerId
  });

  React.useEffect(() => {
    if (profileData) {
      setProfile(prev => ({
        ...prev,
        ownerName: profileData.ownerName || '',
        email: profileData.email || '',
        phone: profileData.phone || '',
        address: profileData.address || '',
        businessName: profileData.businessName || '',
        startTime: profileData.startTime || '',
        closeTime: profileData.closeTime || '',
        description: profileData.description || '',
        profilePictureUrl: profileData.profilePictureUrl || '',
        shopImages: profileData.shopImages || []
      }));
    }
  }, [profileData]);

  // Mock saving since we don't have update profile endpoint wired up perfectly yet for all fields
  const updateMutation = useMutation({
    mutationFn: async (updatedData) => {
      return await api.put(`/api/v1/owner/profile/${ownerId}`, updatedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['ownerProfile', ownerId]);
      alert('Profile updated successfully!');
    }
  });

  const handleSave = (e) => {
    e.preventDefault();
    updateMutation.mutate(profile);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setProfile(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile(prev => ({ ...prev, profilePictureUrl: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleShopImagesChange = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile(prev => ({ 
          ...prev, 
          shopImages: [...(prev.shopImages || []), reader.result] 
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeShopImage = (index) => {
    setProfile(prev => ({
      ...prev,
      shopImages: (prev.shopImages || []).filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => window.history.back()}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
        >
          <ArrowLeft className="text-gray-600 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile Settings</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage your personal and business information.</p>
        </div>
      </div>

      <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-xl border border-white/20 dark:border-gray-700 overflow-hidden shadow-sm">
        
        {/* Profile Header */}
        <div className="h-32 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
        <div className="px-8 pb-8">
          <div className="relative flex justify-between items-end -mt-12 mb-6">
            <div className="relative group cursor-pointer">
              <div className="h-24 w-24 rounded-full border-4 border-white dark:border-gray-800 bg-gray-200 overflow-hidden">
                <img src={profile.profilePictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.ownerName)}&background=random&size=128`} alt="Profile" className="h-full w-full object-cover" />
              </div>
              <label className="absolute inset-0 flex items-center justify-center bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Camera size={24} />
                <input type="file" accept="image/*" className="hidden" onChange={handleProfilePictureChange} />
              </label>
            </div>
          </div>
          
          <form onSubmit={handleSave} className="space-y-6 mt-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Owner Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <User size={18} />
                  </div>
                  <input type="text" name="ownerName" value={profile.ownerName} onChange={handleChange} className="pl-10 w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Business Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <User size={18} />
                  </div>
                  <input type="text" name="businessName" value={profile.businessName} onChange={handleChange} className="pl-10 w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Mail size={18} />
                  </div>
                  <input type="email" name="email" value={profile.email} onChange={handleChange} className="pl-10 w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Phone Number</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Phone size={18} />
                  </div>
                  <input type="tel" name="phone" value={profile.phone} onChange={handleChange} className="pl-10 w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all" />
                </div>
              </div>
              
              <div className="space-y-1 md:col-span-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <MapPin size={18} />
                  </div>
                  <input type="text" name="address" value={profile.address} onChange={handleChange} className="pl-10 w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Start Time</label>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <TimePicker 
                    value={profile.startTime ? dayjs(profile.startTime, "HH:mm") : null}
                    onChange={(newValue) => setProfile(prev => ({ ...prev, startTime: newValue ? newValue.format("HH:mm") : '' }))}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: "small",
                        InputProps: {
                          startAdornment: (
                            <div className="pl-1 pr-2 flex items-center pointer-events-none text-gray-400">
                              <Clock size={18} />
                            </div>
                          ),
                          className: "bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg",
                        },
                        sx: {
                           "& .MuiOutlinedInput-root": {
                             "& fieldset": { borderColor: "#d1d5db" },
                             "&:hover fieldset": { borderColor: "#3b82f6" },
                             "&.Mui-focused fieldset": { borderColor: "#3b82f6", borderWidth: "2px" },
                           },
                           "& .MuiInputBase-input": {
                             padding: "10px 14px",
                           }
                        }
                      }
                    }}
                  />
                </LocalizationProvider>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Close Time</label>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <TimePicker 
                    value={profile.closeTime ? dayjs(profile.closeTime, "HH:mm") : null}
                    onChange={(newValue) => setProfile(prev => ({ ...prev, closeTime: newValue ? newValue.format("HH:mm") : '' }))}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: "small",
                        InputProps: {
                          startAdornment: (
                            <div className="pl-1 pr-2 flex items-center pointer-events-none text-gray-400">
                              <Clock size={18} />
                            </div>
                          ),
                          className: "bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg",
                        },
                        sx: {
                           "& .MuiOutlinedInput-root": {
                             "& fieldset": { borderColor: "#d1d5db" },
                             "&:hover fieldset": { borderColor: "#3b82f6" },
                             "&.Mui-focused fieldset": { borderColor: "#3b82f6", borderWidth: "2px" },
                           },
                           "& .MuiInputBase-input": {
                             padding: "10px 14px",
                           }
                        }
                      }
                    }}
                  />
                </LocalizationProvider>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                <div className="relative">
                  <div className="absolute top-3 left-3 flex items-start pointer-events-none text-gray-400">
                    <FileText size={18} />
                  </div>
                  <textarea name="description" value={profile.description} onChange={handleChange} rows="3" className="pl-10 w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white/50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"></textarea>
                </div>
              </div>

              <div className="space-y-3 md:col-span-2 mt-4">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Shop Images (Optional)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {(profile.shopImages || []).map((img, index) => (
                    <div key={index} className="relative group rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 aspect-square">
                      <img src={img} alt={`Shop ${index}`} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => removeShopImage(index)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg aspect-square cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <ImagePlus size={24} className="text-gray-400 mb-2" />
                    <span className="text-xs text-gray-500 dark:text-gray-400">Add Image</span>
                    <input type="file" multiple accept="image/*" className="hidden" onChange={handleShopImagesChange} />
                  </label>
                </div>
              </div>

            </div>

            <hr className="border-gray-200 dark:border-gray-700" />

            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Notification Preferences</h3>
              <div className="space-y-3">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input type="checkbox" name="emailNotifications" checked={profile.emailNotifications} onChange={handleChange} className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                  <span className="text-gray-700 dark:text-gray-300">Email Notifications (Daily summaries, alerts)</span>
                </label>
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input type="checkbox" name="smsNotifications" checked={profile.smsNotifications} onChange={handleChange} className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                  <span className="text-gray-700 dark:text-gray-300">SMS Notifications (Urgent alerts only)</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={updateMutation.isPending} className="flex items-center px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg shadow-sm hover:bg-blue-700 transition-colors disabled:opacity-50">
                <Save size={20} className="mr-2" />
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
