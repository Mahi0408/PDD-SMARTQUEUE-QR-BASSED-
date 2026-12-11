import React, { useState } from 'react';
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import api from '../api/axiosConfig';

const LoginPage = () => {
  const { role } = useParams(); // 'customer' or 'owner'
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCustomer = role === 'customer';
  const redirectUrl = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = isCustomer ? '/api/v1/auth/customer/login' : '/api/v1/auth/owner/login';
      const response = await api.post(endpoint, { email, password });

      if (response.data.accessToken) {
        if (isCustomer) {
          localStorage.setItem('customerToken', response.data.accessToken);
          localStorage.setItem('customerUser', JSON.stringify(response.data));
        } else {
          localStorage.setItem('ownerToken', response.data.accessToken);
          localStorage.setItem('ownerUser', JSON.stringify(response.data));
        }
      }

      if (redirectUrl) {
          navigate(redirectUrl);
      } else {
          navigate(isCustomer ? '/customer/dashboard' : '/owner/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto pt-10 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <button
        onClick={() => navigate('/')}
        className="p-2 bg-white/40 dark:bg-gray-800/60 hover:bg-white/60 dark:hover:bg-gray-700/80 text-gray-700 dark:text-gray-300 rounded-lg transition-colors mb-8 shadow-sm backdrop-blur-md border border-white/40 dark:border-gray-700/50"
      >
        <ArrowLeft size={20} />
      </button>

      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {isCustomer ? 'Customer Login' : 'Shop Owner Login'}
        </h1>
        <p className="text-gray-600 dark:text-gray-400">Welcome back! Please enter your details.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg flex items-center gap-3 border bg-red-500/10 border-red-500/20 text-red-400">
          <AlertCircle size={20} />
          <p className="font-medium">{error}</p>
        </div>
      )}

      <div className="backdrop-blur-xl bg-white/60 dark:bg-gray-900/60 border border-white/50 dark:border-gray-700/50 rounded-3xl p-6 md:p-8 shadow-2xl transition-all duration-300">
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email Address</label>
            <input
              id="email"
              name="email"
              autoComplete="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className={`w-full bg-white/50 dark:bg-gray-950/50 border border-gray-200 dark:border-gray-700/50 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:ring-2 transition-all ${isCustomer ? 'focus:border-blue-500 focus:ring-blue-500/20' : 'focus:border-purple-500 focus:ring-purple-500/20'}`}
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Password</label>
            <div className="relative">
              <input
                id="password"
                name="password"
                autoComplete="current-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className={`w-full bg-white/50 dark:bg-gray-950/50 border border-gray-200 dark:border-gray-700/50 rounded-xl pl-4 pr-11 py-3 text-gray-900 dark:text-white focus:outline-none focus:ring-2 transition-all ${isCustomer ? 'focus:border-blue-500 focus:ring-blue-500/20' : 'focus:border-purple-500 focus:ring-purple-500/20'}`}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 p-1 rounded-lg transition-colors focus:outline-none"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full text-white font-medium py-3 rounded-xl transition-all shadow-lg flex justify-center items-center gap-2 disabled:opacity-50 ${isCustomer ? 'bg-blue-600 hover:bg-blue-700 hover:shadow-blue-500/30' : 'bg-purple-600 hover:bg-purple-700 hover:shadow-purple-500/30'}`}
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : null}
            {loading ? 'Logging in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center text-gray-700 dark:text-gray-400">
          Don't have an account?{' '}
          <Link
            to={isCustomer ? '/register/customer' : '/register/owner'}
            className={`font-semibold ${isCustomer ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300' : 'text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300'} transition-colors`}
          >
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
