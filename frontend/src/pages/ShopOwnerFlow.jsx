import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import api from '../api/axiosConfig';

const ShopOwnerFlow = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null); 
  const [serverResponse, setServerResponse] = useState(null);

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    ownerName: '',
    shopName: '',
    password: '',
    confirmPassword: '',
    publicPhoneNumber: '',
    textAddress: '',
    shopCategory: 'CLINIC'
  });

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email) return showAlert('error', 'Email is required');
    
    setLoading(true);
    setServerResponse(null);
    try {
      const response = await api.post('/api/shop-owners/send-otp', { email, role: 'OWNER' });
      setServerResponse(response.data);
      showAlert('success', 'OTP sent successfully to ' + email);
      setStep(2);
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to send OTP';
      setServerResponse(error.response?.data || error.message);
      showAlert('error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp) return showAlert('error', 'OTP is required');

    setLoading(true);
    setServerResponse(null);
    try {
      const response = await api.post('/api/shop-owners/verify-otp', { email, otp });
      setServerResponse(response.data);
      showAlert('success', 'OTP Verified! You may now complete registration.');
      setStep(3);
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to verify OTP';
      setServerResponse(error.response?.data || error.message);
      showAlert('error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      return showAlert('error', 'Passwords do not match');
    }

    setLoading(true);
    setServerResponse(null);
    
    try {
      const registerPayload = {
        ownerName: formData.ownerName,
        shopName: formData.shopName,
        email: email,
        password: formData.password,
        publicPhoneNumber: formData.publicPhoneNumber,
        textAddress: formData.textAddress,
        shopCategory: formData.shopCategory
      };

      const regResponse = await api.post('/api/shop-owners/register', registerPayload);
      setServerResponse(regResponse.data);
      showAlert('success', 'Shop Owner registered successfully! Redirecting to login...');
      setTimeout(() => navigate('/login/owner'), 1500);
      
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data || error.message || 'Registration failed';
      setServerResponse(error.response?.data || error.message);
      showAlert('error', typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate('/login/owner')}
          className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-white">Shop Owner Flow</h1>
          <p className="text-gray-400">Test OTP verification and backend Geocoding.</p>
        </div>
      </div>

      {alert && (
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 border ${
          alert.type === 'success' 
            ? 'bg-green-500/10 border-green-500/20 text-green-400' 
            : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          {alert.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <p className="font-medium">{alert.message}</p>
        </div>
      )}

      <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden shadow-xl">
        
        <div className="flex border-b border-gray-700 bg-gray-800/50">
          <div className={`flex-1 py-4 text-center font-medium border-b-2 transition-colors ${step === 1 ? 'border-purple-500 text-purple-400' : 'border-transparent text-gray-500'}`}>
            1. Request OTP
          </div>
          <div className={`flex-1 py-4 text-center font-medium border-b-2 transition-colors ${step === 2 ? 'border-purple-500 text-purple-400' : 'border-transparent text-gray-500'}`}>
            2. Verify OTP
          </div>
          <div className={`flex-1 py-4 text-center font-medium border-b-2 transition-colors ${step === 3 ? 'border-purple-500 text-purple-400' : 'border-transparent text-gray-500'}`}>
            3. Registration
          </div>
        </div>

        <div className="p-6 md:p-8">
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Shop Contact Email</label>
                <input 
                  id="email"
                  name="email"
                  autoComplete="email"
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
                  placeholder="owner@example.com"
                  required
                />
              </div>
              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : null}
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4 mb-6">
                <p className="text-sm text-purple-400 font-medium">OTP sent to: <span className="text-white">{email}</span></p>
                <p className="text-xs text-gray-400 mt-1">Please enter the OTP below to verify your email.</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">6-Digit OTP</label>
                <input 
                  id="otp"
                  name="otp"
                  autoComplete="one-time-code"
                  type="text" 
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                  placeholder="123456"
                  required
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
                >
                  Back
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : null}
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleRegister} className="space-y-6">
              <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4 mb-6 flex items-center gap-3">
                <CheckCircle2 size={20} className="text-green-500" />
                <p className="text-sm text-green-400 font-medium">Email Verified: <span className="text-white">{email}</span></p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Owner Name</label>
                  <input 
                    id="ownerName"
                    name="ownerName"
                    autoComplete="name"
                    type="text" 
                    value={formData.ownerName}
                    onChange={e => setFormData({...formData, ownerName: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Shop Name</label>
                  <input 
                    id="shopName"
                    name="shopName"
                    type="text" 
                    value={formData.shopName}
                    onChange={e => setFormData({...formData, shopName: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                  <div className="relative">
                    <input 
                      id="password"
                      name="password"
                      autoComplete="new-password"
                      type={showPassword ? 'text' : 'password'} 
                      value={formData.password}
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-4 pr-11 py-3 text-white focus:outline-none focus:border-purple-500"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 p-1 rounded-lg"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Confirm Password</label>
                  <div className="relative">
                    <input 
                      id="confirmPassword"
                      name="confirmPassword"
                      autoComplete="new-password"
                      type={showConfirmPassword ? 'text' : 'password'} 
                      value={formData.confirmPassword}
                      onChange={e => setFormData({...formData, confirmPassword: e.target.value})}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-4 pr-11 py-3 text-white focus:outline-none focus:border-purple-500"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 p-1 rounded-lg"
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Public Phone Number</label>
                  <input 
                    id="publicPhoneNumber"
                    name="publicPhoneNumber"
                    autoComplete="tel"
                    type="tel" 
                    value={formData.publicPhoneNumber}
                    onChange={e => setFormData({...formData, publicPhoneNumber: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Shop Category</label>
                  <select 
                    id="shopCategory"
                    name="shopCategory"
                    value={formData.shopCategory}
                    onChange={e => setFormData({...formData, shopCategory: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="CLINIC">Clinic</option>
                    <option value="SALON">Salon</option>
                    <option value="RESTAURANT">Restaurant</option>
                    <option value="BANK">Bank</option>
                    <option value="RETAIL">Retail</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-2">Text Address <span className="text-gray-500 font-normal">(Converted to GPS automatically)</span></label>
                  <input 
                    id="textAddress"
                    name="textAddress"
                    autoComplete="street-address"
                    type="text" 
                    value={formData.textAddress}
                    onChange={e => setFormData({...formData, textAddress: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500"
                    placeholder="1600 Amphitheatre Parkway, Mountain View, CA"
                    required
                  />
                </div>

              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : null}
                  {loading ? 'Registering...' : 'Complete Registration'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {serverResponse && (
        <div className="mt-8 bg-gray-950 border border-gray-800 rounded-xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom-2">
          <div className="bg-gray-900 px-4 py-2 border-b border-gray-800 flex items-center justify-between">
            <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">Raw Server Response</span>
          </div>
          <div className="p-4 overflow-x-auto">
            <pre className="text-sm font-mono text-emerald-400">
              {JSON.stringify(serverResponse, null, 2)}
            </pre>
          </div>
        </div>
      )}

    </div>
  );
};

export default ShopOwnerFlow;
