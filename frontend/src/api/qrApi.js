import axios from 'axios';

const API_URL = '/api/v1';

// Setup axios instance with interceptor to add token
const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ownerToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const generateShopQRCode = async () => {
  const response = await api.post('/owner/qr/shop');
  return response.data;
};

export const generateQueueQRCode = async (queueId) => {
  const response = await api.post(`/owner/qr/queue/${queueId}`);
  return response.data;
};

export const getOwnerQRCodes = async () => {
  const response = await api.get('/owner/qr');
  return response.data;
};

export const regenerateQRCode = async (qrId) => {
  const response = await api.post(`/owner/qr/${qrId}/regenerate`);
  return response.data;
};

export const activateQRCode = async (qrId) => {
  const response = await api.patch(`/owner/qr/${qrId}/activate`);
  return response.data;
};

export const deactivateQRCode = async (qrId) => {
  const response = await api.patch(`/owner/qr/${qrId}/deactivate`);
  return response.data;
};

export const validatePublicQRCode = async (publicIdentifier) => {
  const response = await axios.get(`${API_URL}/public/qr/${publicIdentifier}`);
  return response.data;
};
