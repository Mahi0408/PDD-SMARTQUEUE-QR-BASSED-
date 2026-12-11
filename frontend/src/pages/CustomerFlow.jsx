import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import api from '../api/axiosConfig';

const CustomerFlow = () => {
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
    name: '',
    username: '',
    password: '',
    confirmPassword: '',
    gender: 'MALE',
    age: '',
    phoneNumber: '',
    isPhysicallyChallenged: false,
    accessibilityDetails: '',
    agreedToTerms: false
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
      const response = await api.post('/api/v1/auth/send-otp', { email, role: 'CUSTOMER' });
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
      const response = await api.post('/api/v1/auth/verify-otp', { email, otp });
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
        name: formData.name,
        username: formData.username,
        email: email,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        gender: formData.gender,
        age: parseInt(formData.age),
        phoneNumber: formData.phoneNumber,
        accessibilityNeeds: formData.isPhysicallyChallenged ? (formData.accessibilityDetails || 'Yes') : 'No',
        agreedToTerms: formData.agreedToTerms
      };

      const regResponse = await api.post('/api/v1/auth/customer/register', registerPayload);
      setServerResponse(regResponse.data);
      showAlert('success', 'Customer registered successfully! Logging you in...');
      
      try {
        const loginRes = await api.post('/api/v1/auth/customer/login', {
          email: email,
          password: formData.password
        });
        const loginData = loginRes.data;
        localStorage.setItem('customerToken', loginData.accessToken);
        localStorage.setItem('customerUser', JSON.stringify({
          userId: loginData.userId,
          email: loginData.email,
          role: loginData.role
        }));
      } catch (loginError) {
        console.error("Auto login after registration failed:", loginError);
      }

      setTimeout(() => navigate('/customer/dashboard'), 1500);
      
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
          onClick={() => navigate('/login/customer')}
          className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-white">Customer Flow</h1>
          <p className="text-gray-400">Test the 3-step customer registration API.</p>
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
          <div className={`flex-1 py-4 text-center font-medium border-b-2 transition-colors ${step === 1 ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-500'}`}>
            1. Request OTP
          </div>
          <div className={`flex-1 py-4 text-center font-medium border-b-2 transition-colors ${step === 2 ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-500'}`}>
            2. Verify OTP
          </div>
          <div className={`flex-1 py-4 text-center font-medium border-b-2 transition-colors ${step === 3 ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-500'}`}>
            3. Registration
          </div>
        </div>

        <div className="p-6 md:p-8">
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
                <input 
                  id="email"
                  name="email"
                  autoComplete="email"
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  placeholder="customer@example.com"
                  required
                />
              </div>
              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : null}
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4 mb-6">
                <p className="text-sm text-blue-400 font-medium">OTP sent to: <span className="text-white">{email}</span></p>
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
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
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
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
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
                  <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
                  <input 
                    id="fullName"
                    name="fullName"
                    autoComplete="name"
                    type="text" 
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Username</label>
                  <input 
                    id="username"
                    name="username"
                    autoComplete="username"
                    type="text" 
                    value={formData.username}
                    onChange={e => setFormData({...formData, username: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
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
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-4 pr-11 py-3 text-white focus:outline-none focus:border-blue-500"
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
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-4 pr-11 py-3 text-white focus:outline-none focus:border-blue-500"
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
                  <label className="block text-sm font-medium text-gray-300 mb-2">Phone Number</label>
                  <input 
                    id="phoneNumber"
                    name="phoneNumber"
                    autoComplete="tel"
                    type="tel" 
                    value={formData.phoneNumber}
                    onChange={e => setFormData({...formData, phoneNumber: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Gender</label>
                    <select 
                      value={formData.gender}
                      onChange={e => setFormData({...formData, gender: e.target.value})}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Age</label>
                    <input 
                      type="number" 
                      value={formData.age}
                      onChange={e => setFormData({...formData, age: e.target.value})}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="md:col-span-2 space-y-4 mt-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Physically Challenged?</label>
                    <select 
                      value={formData.isPhysicallyChallenged ? "YES" : "NO"}
                      onChange={e => setFormData({
                        ...formData, 
                        isPhysicallyChallenged: e.target.value === "YES",
                        accessibilityDetails: e.target.value === "YES" ? formData.accessibilityDetails : ''
                      })}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="NO">No</option>
                      <option value="YES">Yes</option>
                    </select>
                  </div>

                  {formData.isPhysicallyChallenged && (
                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                      <label className="block text-sm font-medium text-gray-300 mb-2">Specify Accessibility Details / Problem</label>
                      <textarea 
                        value={formData.accessibilityDetails}
                        onChange={e => setFormData({...formData, accessibilityDetails: e.target.value})}
                        placeholder="Please describe the accessibility needs or problem..."
                        rows="3"
                        className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 resize-none"
                        required
                      />
                    </div>
                  )}
                </div>
                <div className="md:col-span-2 mt-2">
                  <label className="flex items-center gap-3 text-gray-300 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={formData.agreedToTerms}
                      onChange={e => setFormData({...formData, agreedToTerms: e.target.checked})}
                      className="w-5 h-5 rounded border-gray-700 bg-gray-900 text-blue-500 focus:ring-blue-500 focus:ring-offset-gray-900"
                      required
                    />
                    <span>I agree to the Terms & Conditions</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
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

export default CustomerFlow;
