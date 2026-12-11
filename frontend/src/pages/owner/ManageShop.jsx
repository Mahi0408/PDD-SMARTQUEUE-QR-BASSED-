import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building, MapPin, Clock, Settings, Edit2, Camera, X, ArrowLeft } from 'lucide-react';
import { getMyBusiness, updateBusinessStatus, uploadBusinessLogo, updateBusiness } from '../../api/businessApi';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs from 'dayjs';

const EditModal = ({ isOpen, onClose, title, section, business, onSave }) => {
  // Initialize form state based on the section (Hooks must always run unconditionally)
  const [formData, setFormData] = useState(() => {
    if (section === 'info') {
      return {
        description: business?.description || '',
        businessEmail: business?.businessEmail || '',
        businessPhone: business?.businessPhone || '',
        gstNumber: business?.gstNumber || '',
        website: business?.website || '',
      };
    } else if (section === 'location') {
      return { ...(business?.address || {}) };
    } else if (section === 'timings') {
      return {
        openingTime: business?.timings?.openingTime || '',
        closingTime: business?.timings?.closingTime || '',
        workingDays: business?.timings?.workingDays || [],
      };
    } else if (section === 'queue') {
      return {
        maximumQueueCapacity: business?.maximumQueueCapacity || '',
        defaultServiceTime: business?.defaultServiceTime || '',
      };
    }
    return {};
  });

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleWorkingDaysToggle = (day) => {
    setFormData(prev => {
      const days = prev.workingDays || [];
      if (days.includes(day)) {
        return { ...prev, workingDays: days.filter(d => d !== day) };
      } else {
        return { ...prev, workingDays: [...days, day] };
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Construct the payload maintaining the existing structure
    const payload = { ...business };
    
    if (section === 'info') {
      Object.assign(payload, formData);
    } else if (section === 'location') {
      payload.address = formData;
    } else if (section === 'timings') {
      payload.timings = formData;
    } else if (section === 'queue') {
      payload.maximumQueueCapacity = formData.maximumQueueCapacity ? parseInt(formData.maximumQueueCapacity) : null;
      payload.defaultServiceTime = formData.defaultServiceTime ? parseInt(formData.defaultServiceTime) : null;
    }

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {section === 'info' && (
            <>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" rows="3" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Email</label>
                  <input type="email" name="businessEmail" value={formData.businessEmail} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Phone</label>
                  <input type="text" name="businessPhone" value={formData.businessPhone} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">GST Number</label>
                  <input type="text" name="gstNumber" value={formData.gstNumber} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Website</label>
                  <input type="text" name="website" value={formData.website} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
                </div>
              </div>
            </>
          )}

          {section === 'location' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Door Number</label>
                <input type="text" name="doorNumber" value={formData.doorNumber || ''} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Street</label>
                <input type="text" name="street" value={formData.street || ''} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Area</label>
                <input type="text" name="area" value={formData.area || ''} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">City</label>
                <input type="text" name="city" value={formData.city || ''} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">State</label>
                <input type="text" name="state" value={formData.state || ''} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Pincode</label>
                <input type="text" name="pincode" value={formData.pincode || ''} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-gray-400 mb-1">Country</label>
                <input type="text" name="country" value={formData.country || ''} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" />
              </div>
            </div>
          )}

          {section === 'timings' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Opening Time</label>
                  <TimePicker
                    value={formData.openingTime ? dayjs(formData.openingTime, 'HH:mm') : null}
                    onChange={(newValue) => setFormData(prev => ({ ...prev, openingTime: newValue ? newValue.format('HH:mm') : '' }))}
                    slotProps={{
                        textField: {
                            className: "w-full bg-gray-800 border border-gray-700 rounded-lg text-white outline-none",
                            sx: {
                                '& .MuiOutlinedInput-root': {
                                    '& fieldset': { border: 'none' },
                                    paddingRight: '8px'
                                },
                                '& .MuiInputBase-input': {
                                    padding: '8px 16px',
                                    color: 'inherit',
                                },
                                '& .MuiIconButton-root': {
                                    color: 'inherit',
                                }
                            }
                        }
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Closing Time</label>
                  <TimePicker
                    value={formData.closingTime ? dayjs(formData.closingTime, 'HH:mm') : null}
                    onChange={(newValue) => setFormData(prev => ({ ...prev, closingTime: newValue ? newValue.format('HH:mm') : '' }))}
                    slotProps={{
                        textField: {
                            className: "w-full bg-gray-800 border border-gray-700 rounded-lg text-white outline-none",
                            sx: {
                                '& .MuiOutlinedInput-root': {
                                    '& fieldset': { border: 'none' },
                                    paddingRight: '8px'
                                },
                                '& .MuiInputBase-input': {
                                    padding: '8px 16px',
                                    color: 'inherit',
                                },
                                '& .MuiIconButton-root': {
                                    color: 'inherit',
                                }
                            }
                        }
                    }}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Working Days</label>
                <div className="flex flex-wrap gap-2">
                  {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map(day => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleWorkingDaysToggle(day)}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                        (formData.workingDays || []).includes(day) 
                          ? 'bg-purple-600 text-white' 
                          : 'bg-gray-800 text-gray-400 border border-gray-700'
                      }`}
                    >
                      {day.substring(0, 3)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {section === 'queue' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Max Capacity</label>
                <input type="number" name="maximumQueueCapacity" value={formData.maximumQueueCapacity} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" placeholder="e.g. 50" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Service Time (mins)</label>
                <input type="number" name="defaultServiceTime" value={formData.defaultServiceTime} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-purple-500" placeholder="e.g. 15" />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-gray-400 hover:text-white transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ManageShop = () => {
  const { data: business, isLoading, refetch } = useQuery({
    queryKey: ['myBusiness'],
    queryFn: async () => {
      try { return await getMyBusiness(); }
      catch { return null; }
    }
  });

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [editModal, setEditModal] = useState({ isOpen: false, title: '', section: null });

  const handleStatusChange = async (newStatus) => {
    try {
      await updateBusinessStatus(newStatus);
      refetch();
    } catch {
      console.error("Failed to update status");
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      await uploadBusinessLogo(file);
      refetch();
    } catch {
      console.error("Logo upload failed");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveBusiness = async (updatedData) => {
    try {
      await updateBusiness(updatedData);
      setEditModal({ isOpen: false, title: '', section: null });
      refetch();
    } catch (err) {
      console.error("Update failed", err);
      alert("Failed to update business details.");
    }
  };

  const openEdit = (title, section) => {
    setEditModal({ isOpen: true, title, section });
  };

  if (isLoading) return <div className="text-center py-20 text-gray-400">Loading business details...</div>;

  if (!business) {
    return (
      <div className="animate-in fade-in duration-500 text-center py-20">
        <Building size={48} className="mx-auto text-gray-600 mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">No Shop Registered</h2>
        <p className="text-gray-500 mb-6">You need to register your shop to access management features.</p>
        <a href="/owner/business/register" className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors inline-block">
          Register Shop Now
        </a>
      </div>
    );
  }

  const getStatusColor = (status) => {
    switch(status) {
      case 'ACTIVE': return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'INACTIVE': return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'CLOSED': return 'text-red-400 bg-red-400/10 border-red-400/20';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  return (
    <div className="animate-in fade-in duration-500 pb-12 max-w-5xl mx-auto space-y-6">
      
      {editModal.isOpen && (
        <EditModal
          isOpen={editModal.isOpen}
          onClose={() => setEditModal({ isOpen: false, title: '', section: null })}
          title={editModal.title}
          section={editModal.section}
          business={business}
          onSave={handleSaveBusiness}
        />
      )}

      <div className="flex justify-between items-start">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => window.history.back()}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <ArrowLeft className="text-gray-600 dark:text-gray-300" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">Manage Shop</h1>
            <p className="text-gray-500">View and update your business profile.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <select 
            value={business.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className={`px-4 py-2 rounded-xl font-bold border outline-none appearance-none cursor-pointer ${getStatusColor(business.status)}`}
          >
            <option value="ACTIVE" className="text-gray-900">ACTIVE</option>
            <option value="INACTIVE" className="text-gray-900">INACTIVE</option>
            <option value="CLOSED" className="text-gray-900">CLOSED</option>
          </select>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Branding & Quick Info */}
        <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md border border-white/20 dark:border-gray-700 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center relative group">
          <div className="relative mb-6">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-gray-700 bg-gray-900 flex items-center justify-center">
              {business.businessLogo ? (
                <img src={business.businessLogo} alt="Shop Logo" className="w-full h-full object-cover" />
              ) : (
                <Building size={48} className="text-gray-600" />
              )}
            </div>
            <label className="absolute bottom-0 right-0 p-2 bg-purple-600 hover:bg-purple-700 rounded-full text-white cursor-pointer transition-colors shadow-lg">
              <Camera size={18} />
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={uploadingLogo} />
            </label>
            {uploadingLogo && <span className="absolute -bottom-6 text-xs text-purple-400 whitespace-nowrap">Uploading...</span>}
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{business.businessName}</h2>
          <p className="text-purple-600 dark:text-purple-400 font-medium mb-1">{business.businessCategory}</p>
          <p className="text-gray-500 text-sm mb-4">ID: {business.businessId}</p>
          
          <div className="w-full p-4 bg-gray-900/50 rounded-xl mt-auto relative group/queue">
            <button onClick={() => openEdit('Edit Queue Settings', 'queue')} className="absolute top-2 right-2 text-gray-500 hover:text-white transition-colors opacity-0 group-hover/queue:opacity-100">
              <Edit2 size={14} />
            </button>
            <h4 className="text-sm font-bold text-gray-400 mb-2 flex items-center gap-2 justify-center">
              <Settings size={16} /> Queue Settings
            </h4>
            <div className="flex justify-between text-sm text-gray-700 dark:text-gray-300">
              <span>Max Capacity:</span>
              <span className="font-bold">{business.maximumQueueCapacity || 'N/A'}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-700 dark:text-gray-300 mt-1">
              <span>Service Time:</span>
              <span className="font-bold">{business.defaultServiceTime || 'N/A'} min</span>
            </div>
          </div>
        </div>

        {/* Detailed Information */}
        <div className="md:col-span-2 space-y-6">
          
          <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md border border-white/20 dark:border-gray-700 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2"><Building size={20} className="text-blue-500"/> Business Info</h3>
              <button onClick={() => openEdit('Edit Business Info', 'info')} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"><Edit2 size={16} /></button>
            </div>
            <p className="text-gray-700 dark:text-gray-300 mb-4">{business.description}</p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500">Email:</span> <span className="text-gray-700 dark:text-gray-300">{business.businessEmail || '-'}</span></div>
              <div><span className="text-gray-500">Phone:</span> <span className="text-gray-700 dark:text-gray-300">{business.businessPhone || '-'}</span></div>
              <div><span className="text-gray-500">GST:</span> <span className="text-gray-700 dark:text-gray-300">{business.gstNumber || '-'}</span></div>
              <div><span className="text-gray-500">Website:</span> <span className="text-gray-700 dark:text-gray-300">{business.website || '-'}</span></div>
            </div>
          </div>

          <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md border border-white/20 dark:border-gray-700 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2"><MapPin size={20} className="text-green-500"/> Location</h3>
              <button onClick={() => openEdit('Edit Location', 'location')} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"><Edit2 size={16} /></button>
            </div>
            {business.address ? (
              <p className="text-gray-700 dark:text-gray-300">
                {business.address.doorNumber} {business.address.street}, {business.address.area}<br/>
                {business.address.city}, {business.address.state} - {business.address.pincode}<br/>
                {business.address.country}
              </p>
            ) : (
              <p className="text-gray-500">Address not provided.</p>
            )}
          </div>

          <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md border border-white/20 dark:border-gray-700 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2"><Clock size={20} className="text-yellow-500"/> Timings</h3>
              <button onClick={() => openEdit('Edit Timings', 'timings')} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"><Edit2 size={16} /></button>
            </div>
            {business.timings ? (
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-gray-500 text-sm mb-1">Hours</p>
                  <p className="text-gray-700 dark:text-gray-300 font-bold">{business.timings.openingTime} - {business.timings.closingTime}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-sm mb-1">Working Days</p>
                  <p className="text-gray-700 dark:text-gray-300 flex gap-2 flex-wrap">
                    {business.timings.workingDays?.map(day => (
                      <span key={day} className="bg-gray-100 dark:bg-gray-900 px-2 py-1 rounded text-xs">{day.substring(0,3)}</span>
                    ))}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500">Timings not provided.</p>
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default ManageShop;
