import apiClient from './client';
import { Platform } from 'react-native';
import {
  AuthResponse,
  CustomerActiveTokenDTO,
  NearbyBusinessDTO,
  OwnerQueueDTO,
  CustomerProfileDTO,
  QueueCreateRequest,
  QueueUpdateRequest,
  QueueResponse,
  TokenResponse,
  ActiveQueueResponse,
  RecoveryTokenResponse,
  WalkInRequest,
  BusinessRegistrationRequest,
  BusinessResponse,
  PublicQRCodeResponse,
  QRCodeResponse,
  MessageResponse
} from '../types';

// ==========================================
// 1. AUTHENTICATION & REGISTRATION SERVICE
// ==========================================

export const sendOtp = async (email: string, role: string = 'CUSTOMER'): Promise<MessageResponse> => {
  // Customers use /api/v1/auth/send-otp, Owners use /api/shop-owners/send-otp
  const endpoint = role === 'OWNER' ? '/api/shop-owners/send-otp' : '/api/v1/auth/send-otp';
  const response = await apiClient.post(endpoint, { email, role });
  return typeof response.data === 'string' ? { message: response.data } : response.data;
};

export const verifyOtp = async (email: string, otp: string, role: string = 'CUSTOMER'): Promise<MessageResponse> => {
  // Customers use /api/v1/auth/verify-otp, Owners use /api/shop-owners/verify-otp
  const endpoint = role === 'OWNER' ? '/api/shop-owners/verify-otp' : '/api/v1/auth/verify-otp';
  const response = await apiClient.post(endpoint, { email, otp });
  return typeof response.data === 'string' ? { message: response.data } : response.data;
};

export const registerCustomer = async (registerPayload: any): Promise<MessageResponse> => {
  const response = await apiClient.post('/api/v1/auth/customer/register', registerPayload);
  return typeof response.data === 'string' ? { message: response.data } : response.data;
};

export const registerOwner = async (registerPayload: any): Promise<MessageResponse> => {
  const response = await apiClient.post('/api/shop-owners/register', registerPayload);
  return typeof response.data === 'string' ? { message: response.data } : response.data;
};

export const loginCustomer = async (loginRequest: any): Promise<AuthResponse> => {
  const response = await apiClient.post('/api/v1/auth/customer/login', loginRequest);
  return response.data;
};

export const loginOwner = async (loginRequest: any): Promise<AuthResponse> => {
  const response = await apiClient.post('/api/v1/auth/owner/login', loginRequest);
  return response.data;
};

// ==========================================
// 2. CUSTOMER SERVICES
// ==========================================

export const getCustomerTokens = async (customerId: string): Promise<CustomerActiveTokenDTO[]> => {
  const response = await apiClient.get(`/api/v1/dashboard/customer/${customerId}/tokens`);
  return response.data || [];
};

export const getNearbyBusinesses = async (): Promise<NearbyBusinessDTO[]> => {
  const response = await apiClient.get('/api/v1/dashboard/customer/nearby-businesses');
  return response.data || [];
};

export const getCustomerProfile = async (customerId: string): Promise<CustomerProfileDTO> => {
  const response = await apiClient.get(`/api/v1/customer/profile/${customerId}`);
  return response.data;
};

export const updateCustomerProfile = async (customerId: string, profileData: CustomerProfileDTO): Promise<void> => {
  await apiClient.put(`/api/v1/customer/profile/${customerId}`, profileData);
};

export const joinQueue = async (queueId: string): Promise<TokenResponse> => {
  const response = await apiClient.post(`/api/v1/customer/queues/${queueId}/join`);
  return response.data;
};

export const getTokenDetails = async (tokenId: string): Promise<TokenResponse> => {
  const response = await apiClient.get(`/api/v1/customer/tokens/${tokenId}`);
  return response.data;
};

export const exitQueue = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/customer/tokens/${tokenId}/exit`);
};

export const validatePublicQRCode = async (publicIdentifier: string): Promise<PublicQRCodeResponse> => {
  const response = await apiClient.get(`/api/v1/public/qr/${publicIdentifier}`);
  return response.data;
};

// ==========================================
// 3. OWNER SERVICES & BUSINESS PROFILE
// ==========================================

export const getOwnerProfile = async (ownerId: string): Promise<any> => {
  const response = await apiClient.get(`/api/v1/owner/profile/${ownerId}`);
  return response.data;
};

export const updateOwnerProfile = async (ownerId: string, profileData: any): Promise<any> => {
  const response = await apiClient.put(`/api/v1/owner/profile/${ownerId}`, profileData);
  return response.data;
};

export const getOwnerNotifications = async (ownerId: string): Promise<any[]> => {
  try {
    const response = await apiClient.get(`/api/v1/owner/notifications/${ownerId}`);
    return response.data || [];
  } catch (err) {
    // Return mock data if endpoint doesn't exist yet
    return [
      { id: 'n1', type: 'CUSTOMER_JOINED', title: 'New Customer', message: 'John Doe joined General Consultation', isRead: false, createdAt: '10 mins ago' },
      { id: 'n2', type: 'RECOVERY', title: 'Late Arrival', message: 'Jane Smith missed her turn in Billing.', isRead: true, createdAt: '1 hour ago' },
      { id: 'n3', type: 'WALK_IN_ADDED', title: 'Walk-In Added', message: 'VIP Walk-In added to General Consultation.', isRead: false, createdAt: '2 hours ago' }
    ];
  }
};

export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  try {
    await apiClient.put(`/api/v1/owner/notifications/${notificationId}/read`);
  } catch (err) {
    console.log('Mock mark as read for', notificationId);
  }
};

export const getMyBusiness = async (): Promise<BusinessResponse | null> => {
  const response = await apiClient.get('/api/v1/owner/business');
  return response.data;
};

export const registerBusiness = async (businessData: BusinessRegistrationRequest): Promise<BusinessResponse> => {
  const response = await apiClient.post('/api/v1/owner/business', businessData);
  return response.data;
};

export const updateBusiness = async (businessData: any): Promise<BusinessResponse> => {
  const response = await apiClient.put('/api/v1/owner/business', businessData);
  return response.data;
};

export const updateBusinessStatus = async (status: string): Promise<BusinessResponse> => {
  const response = await apiClient.patch('/api/v1/owner/business/status', { status });
  return response.data;
};

export const uploadBusinessLogo = async (fileUri: string): Promise<BusinessResponse> => {
  const formData = new FormData();
  
  // Format file name and type for native environments
  const filename = fileUri.split('/').pop() || 'logo.jpg';
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? `image/${match[1]}` : `image/jpeg`;

  formData.append('file', {
    uri: Platform.OS === 'android' ? fileUri : fileUri.replace('file://', ''),
    name: filename,
    type,
  } as any);

  const response = await apiClient.post('/api/v1/owner/business/upload-logo', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getOwnerDashboardStats = async (businessId: string): Promise<any> => {
  const response = await apiClient.get(`/api/v1/owner/dashboard/${businessId}/stats`);
  return response.data;
};

// ==========================================
// 4. OWNER QUEUE OPERATIONS
// ==========================================

export const createQueue = async (queueData: QueueCreateRequest): Promise<QueueResponse> => {
  const response = await apiClient.post('/api/v1/owner/queues', queueData);
  return response.data;
};

export const getOwnerQueues = async (businessId: string): Promise<QueueResponse[]> => {
  const response = await apiClient.get(`/api/v1/owner/queues/business/${businessId}`);
  return response.data || [];
};

export const updateQueue = async (queueId: string, queueData: QueueUpdateRequest): Promise<QueueResponse> => {
  const response = await apiClient.put(`/api/v1/owner/queues/${queueId}`, queueData);
  return response.data;
};

export const activateQueue = async (queueId: string): Promise<void> => {
  await apiClient.patch(`/api/v1/owner/queues/${queueId}/activate`);
};

export const pauseQueue = async (queueId: string): Promise<void> => {
  await apiClient.patch(`/api/v1/owner/queues/${queueId}/pause`);
};

export const resumeQueue = async (queueId: string): Promise<void> => {
  await apiClient.patch(`/api/v1/owner/queues/${queueId}/resume`);
};

export const closeQueue = async (queueId: string): Promise<void> => {
  await apiClient.patch(`/api/v1/owner/queues/${queueId}/close`);
};

export const deleteQueue = async (queueId: string): Promise<void> => {
  await apiClient.delete(`/api/v1/owner/queues/${queueId}`);
};

export const getQueueHistory = async (businessId: string): Promise<any[]> => {
  const response = await apiClient.get(`/api/v1/owner/queues/history/${businessId}`);
  return response.data || [];
};

export const clearQueueHistory = async (businessId: string): Promise<void> => {
  await apiClient.delete(`/api/v1/owner/queues/history/${businessId}`);
};

export const getActiveQueueDetails = async (queueId: string): Promise<ActiveQueueResponse> => {
  const response = await apiClient.get(`/api/v1/owner/queues/${queueId}/active`);
  return response.data;
};

// ==========================================
// 5. TOKEN & WALK-IN OPERATIONS
// ==========================================

export const addWalkInToken = async (queueId: string, walkInData: WalkInRequest): Promise<TokenResponse> => {
  const response = await apiClient.post(`/api/v1/owner/queues/${queueId}/walkin`, walkInData);
  return response.data;
};

export const callNextToken = async (queueId: string): Promise<TokenResponse> => {
  const response = await apiClient.post(`/api/v1/owner/queues/${queueId}/call-next`);
  return response.data;
};

export const completeToken = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/tokens/${tokenId}/complete`);
};

export const recallToken = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/tokens/${tokenId}/recall`);
};

export const holdToken = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/tokens/${tokenId}/hold`);
};

export const resumeToken = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/tokens/${tokenId}/resume`);
};

export const skipToken = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/tokens/${tokenId}/skip`);
};

export const cancelToken = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/tokens/${tokenId}/cancel`);
};

export const moveTokenToRecovery = async (tokenId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/tokens/${tokenId}/recovery`);
};

// ==========================================
// 6. OWNER RECOVERY QUEUE SERVICES
// ==========================================

export const getRecoveryQueue = async (businessId: string): Promise<RecoveryTokenResponse[]> => {
  const response = await apiClient.get(`/api/v1/owner/recovery/${businessId}`);
  return response.data || [];
};

export const restoreRecoveryToken = async (recoveryId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/recovery/restore/${recoveryId}`);
};

export const removeRecoveryToken = async (recoveryId: string): Promise<void> => {
  await apiClient.delete(`/api/v1/owner/recovery/${recoveryId}`);
};

export const callRecoveryToken = async (recoveryId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/recovery/call/${recoveryId}`);
};

export const moveRecoveryTokenToBottom = async (recoveryId: string): Promise<void> => {
  await apiClient.post(`/api/v1/owner/recovery/move-to-bottom/${recoveryId}`);
};

// ==========================================
// 7. QR CODE GENERATION & MANAGEMENT
// ==========================================

export const generateShopQRCode = async (): Promise<QRCodeResponse> => {
  const response = await apiClient.post('/api/v1/owner/qr/shop');
  return response.data;
};

export const generateQueueQRCode = async (queueId: string): Promise<QRCodeResponse> => {
  const response = await apiClient.post(`/api/v1/owner/qr/queue/${queueId}`);
  return response.data;
};

export const getOwnerQRCodes = async (): Promise<QRCodeResponse[]> => {
  const response = await apiClient.get('/api/v1/owner/qr');
  return response.data || [];
};

export const regenerateQRCode = async (qrId: string): Promise<QRCodeResponse> => {
  const response = await apiClient.post(`/api/v1/owner/qr/${qrId}/regenerate`);
  return response.data;
};

export const activateQRCode = async (qrId: string): Promise<QRCodeResponse> => {
  const response = await apiClient.patch(`/api/v1/owner/qr/${qrId}/activate`);
  return response.data;
};

export const deactivateQRCode = async (qrId: string): Promise<QRCodeResponse> => {
  const response = await apiClient.patch(`/api/v1/owner/qr/${qrId}/deactivate`);
  return response.data;
};

// ==========================================
// 8. OWNER ANALYTICS SERVICE
// ==========================================

export const getAnalyticsDashboard = async (businessId: string): Promise<any> => {
  const response = await apiClient.get(`/api/v1/owner/analytics/${businessId}`);
  return response.data;
};
