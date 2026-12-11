import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, MapPin, Clock, Building, Info, Settings } from 'lucide-react';
import { registerBusiness } from '../../api/businessApi';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs from 'dayjs';

const RegisterShop = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    businessName: '',
    businessCategory: '',
    description: '',
    gstNumber: '',
    registrationNumber: '',
    businessEmail: '',
    businessPhone: '',
    alternativePhone: '',
    website: '',
    address: {
      doorNumber: '',
      street: '',
      area: '',
      landmark: '',
      city: '',
      state: '',
      pincode: '',
      country: ''
    },
    timings: {
      openingTime: '',
      closingTime: '',
      workingDays: [],
      breakTime: ''
    },
    maximumQueueCapacity: 50,
    defaultServiceTime: 15
  });

  const categories = [
    'Retail Shop', 'Medical / Pharmacy', 'Hospital / Clinic', 
    'Salon / Beauty', 'Restaurant / Food', 'Bank / Financial Service', 
    'Government Service', 'Educational Service', 'Repair / Service Center', 'Other'
  ];

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      address: { ...prev.address, [name]: value }
    }));
  };

  const toggleDay = (day) => {
    setFormData(prev => {
      const currentDays = [...prev.timings.workingDays];
      if (currentDays.includes(day)) {
        return {
          ...prev,
          timings: { ...prev.timings, workingDays: currentDays.filter(d => d !== day) }
        };
      } else {
        return {
          ...prev,
          timings: { ...prev.timings, workingDays: [...currentDays, day] }
        };
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await registerBusiness(formData);
      navigate('/owner/dashboard'); // Or show success state
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register shop. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-in fade-in zoom-in-95 duration-500 pb-12 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate('/owner/dashboard')} className="p-2 bg-gray-800 text-gray-400 hover:text-white rounded-lg transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-white">Register Your Shop</h1>
          <p className="text-gray-400">Provide details to set up your business profile.</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Building className="text-purple-500" /> Basic Information
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-400 mb-1">Shop Name <span className="text-red-400">*</span></label>
              <input type="text" name="businessName" required value={formData.businessName} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                placeholder="Enter shop name" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Category <span className="text-red-400">*</span></label>
              <select name="businessCategory" required value={formData.businessCategory} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors">
                <option value="">Select a category</option>
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-400 mb-1">Description <span className="text-red-400">*</span></label>
              <textarea name="description" required value={formData.description} onChange={handleChange} rows="3"
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                placeholder="Briefly describe your business..."></textarea>
            </div>
          </div>
        </div>

        {/* Optional Info */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Info className="text-blue-500" /> Optional Business Information
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">GST Number <span className="text-xs text-gray-500">(Optional)</span></label>
              <input type="text" name="gstNumber" value={formData.gstNumber} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Business Registration No. <span className="text-xs text-gray-500">(Optional)</span></label>
              <input type="text" name="registrationNumber" value={formData.registrationNumber} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Business Email <span className="text-xs text-gray-500">(Optional)</span></label>
              <input type="email" name="businessEmail" value={formData.businessEmail} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Business Phone <span className="text-xs text-gray-500">(Optional)</span></label>
              <input type="tel" name="businessPhone" value={formData.businessPhone} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors" />
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <MapPin className="text-green-500" /> Business Location
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-400 mb-1">Door / Building No.</label>
              <input type="text" name="doorNumber" value={formData.address.doorNumber} onChange={handleAddressChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Street</label>
              <input type="text" name="street" value={formData.address.street} onChange={handleAddressChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Area / Locality</label>
              <input type="text" name="area" value={formData.address.area} onChange={handleAddressChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">City</label>
              <input type="text" name="city" value={formData.address.city} onChange={handleAddressChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">State</label>
              <input type="text" name="state" value={formData.address.state} onChange={handleAddressChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Pincode</label>
              <input type="text" name="pincode" value={formData.address.pincode} onChange={handleAddressChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Country</label>
              <input type="text" name="country" value={formData.address.country} onChange={handleAddressChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors" />
            </div>
          </div>
        </div>

        {/* Timings */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Clock className="text-yellow-500" /> Business Timings
          </h2>
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Opening Time <span className="text-red-400">*</span></label>
              <TimePicker
                value={formData.timings.openingTime ? dayjs(formData.timings.openingTime, 'HH:mm') : null}
                onChange={(newValue) => setFormData(prev => ({ ...prev, timings: { ...prev.timings, openingTime: newValue ? newValue.format('HH:mm') : '' } }))}
                slotProps={{
                    textField: {
                        required: true,
                        className: "w-full bg-gray-900 border border-gray-700 rounded-xl text-white transition-colors",
                        sx: {
                            '& .MuiOutlinedInput-root': {
                                '& fieldset': { border: 'none' },
                                paddingRight: '8px'
                            },
                            '& .MuiInputBase-input': {
                                padding: '12px 16px',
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
              <label className="block text-sm font-medium text-gray-400 mb-1">Closing Time <span className="text-red-400">*</span></label>
              <TimePicker
                value={formData.timings.closingTime ? dayjs(formData.timings.closingTime, 'HH:mm') : null}
                onChange={(newValue) => setFormData(prev => ({ ...prev, timings: { ...prev.timings, closingTime: newValue ? newValue.format('HH:mm') : '' } }))}
                slotProps={{
                    textField: {
                        required: true,
                        className: "w-full bg-gray-900 border border-gray-700 rounded-xl text-white transition-colors",
                        sx: {
                            '& .MuiOutlinedInput-root': {
                                '& fieldset': { border: 'none' },
                                paddingRight: '8px'
                            },
                            '& .MuiInputBase-input': {
                                padding: '12px 16px',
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
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-400 mb-3">Working Days <span className="text-red-400">*</span></label>
              <div className="flex flex-wrap gap-2">
                {daysOfWeek.map(day => (
                  <button type="button" key={day} onClick={() => toggleDay(day)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      formData.timings.workingDays.includes(day) 
                        ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50' 
                        : 'bg-gray-900 text-gray-400 border border-gray-700 hover:border-gray-600'
                    }`}>
                    {day.substring(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {/* Queue Settings */}
        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Settings className="text-orange-500" /> Queue Configuration
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Maximum Queue Capacity</label>
              <input type="number" name="maximumQueueCapacity" value={formData.maximumQueueCapacity} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Default Service Time (mins)</label>
              <input type="number" name="defaultServiceTime" value={formData.defaultServiceTime} onChange={handleChange}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-orange-500 transition-colors" />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button type="submit" disabled={loading}
            className="flex items-center gap-2 px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition-colors shadow-lg shadow-purple-600/20 disabled:opacity-50">
            {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Save size={20} />}
            {loading ? 'Registering...' : 'Register Shop'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RegisterShop;
