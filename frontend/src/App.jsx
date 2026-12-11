import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout';
import OwnerLayout from './components/owner/OwnerLayout';
import CustomerDashboard from './pages/CustomerDashboard';
import CustomerScanner from './pages/CustomerScanner';
import LiveTokenPage from './pages/LiveTokenPage';
import OwnerDashboard from './pages/owner/Dashboard';
import ProfileSettings from './pages/owner/ProfileSettings';
import ActiveQueue from './pages/owner/ActiveQueue';
import RecoveryQueue from './pages/owner/RecoveryQueue';
import QueueHistory from './pages/owner/QueueHistory';
import Notifications from './pages/owner/Notifications';
import Reports from './pages/owner/Reports';
import ManageShop from './pages/owner/ManageShop';
import RegisterShop from './pages/owner/RegisterShop';
import QueueManagement from './pages/owner/QueueManagement';
import CreateQueue from './pages/owner/CreateQueue';
import EditQueue from './pages/owner/EditQueue';
import QueueAnalytics from './pages/owner/QueueAnalytics';
import CustomerFlow from './pages/CustomerFlow';
import ShopOwnerFlow from './pages/ShopOwnerFlow';
import LaunchPage from './pages/LaunchPage';
import LoginPage from './pages/LoginPage';
import PublicQRPage from './pages/PublicQRPage';

import CustomerJoinQueue from './pages/CustomerJoinQueue';
import CustomerHistory from './pages/CustomerHistory';
import CustomerProfile from './pages/CustomerProfile';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public QR Landing Page without Layout padding */}
          <Route path="/q/:publicIdentifier" element={<PublicQRPage />} />
          <Route path="/join-queue" element={<CustomerJoinQueue />} />
          
          <Route path="/" element={<Layout />}>
            <Route index element={<LaunchPage />} />
            <Route path="login/:role" element={<LoginPage />} />
            <Route path="register/customer" element={<CustomerFlow />} />
            <Route path="register/owner" element={<ShopOwnerFlow />} />
            <Route path="customer/dashboard" element={<CustomerDashboard />} />
            <Route path="customer/scan" element={<CustomerScanner />} />
            <Route path="customer/tokens/:tokenId" element={<LiveTokenPage />} />
            <Route path="customer/history" element={<CustomerHistory />} />
            <Route path="customer/profile" element={<CustomerProfile />} />
          </Route>
          
          <Route path="/owner" element={<OwnerLayout />}>
            <Route path="dashboard" element={<OwnerDashboard />} />
            <Route path="profile" element={<ProfileSettings />} />
            <Route path="business/register" element={<RegisterShop />} />
            <Route path="queues" element={<QueueManagement />} />
            <Route path="queues/create" element={<CreateQueue />} />
            <Route path="queues/:queueId/edit" element={<EditQueue />} />
            <Route path="queues/:queueId/active" element={<ActiveQueue />} />
            <Route path="recovery" element={<RecoveryQueue />} />
            <Route path="history" element={<QueueHistory />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="reports" element={<Reports />} />
            <Route path="shop" element={<ManageShop />} />
            <Route path="analytics" element={<QueueAnalytics />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
