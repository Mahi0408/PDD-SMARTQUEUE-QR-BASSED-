import api from './axiosConfig';

export const getMyBusiness = async () => {
  const response = await api.get('/api/v1/owner/business');
  return response.data;
};

export const registerBusiness = async (businessData) => {
  const response = await api.post('/api/v1/owner/business', businessData);
  return response.data;
};

export const updateBusiness = async (businessData) => {
  const response = await api.put('/api/v1/owner/business', businessData);
  return response.data;
};

export const updateBusinessStatus = async (status) => {
  const response = await api.patch('/api/v1/owner/business/status', { status });
  return response.data;
};

export const uploadBusinessLogo = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/api/v1/owner/business/upload-logo', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};
