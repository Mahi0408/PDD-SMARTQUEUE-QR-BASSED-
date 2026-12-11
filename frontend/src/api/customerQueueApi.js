import api from './axiosConfig';

export const joinQueue = async (queueId) => {
    const res = await api.post(`/api/v1/customer/queues/${queueId}/join`);
    return res.data;
};

export const getMyActiveTokens = async () => {
    const res = await api.get('/api/v1/customer/tokens/active');
    return res.data;
};

export const getTokenDetails = async (tokenId) => {
    const res = await api.get(`/api/v1/customer/tokens/${tokenId}`);
    return res.data;
};

export const exitQueue = async (tokenId) => {
    const res = await api.post(`/api/v1/customer/tokens/${tokenId}/exit`);
    return res.data;
};

// Also we need a way to get public queue info if scanned
export const getPublicQrInfo = async (publicIdentifier) => {
    const res = await api.get(`/api/v1/public/qr/${publicIdentifier}`);
    return res.data;
};

export const getCustomerProfile = async (customerId) => {
    const res = await api.get(`/api/v1/customer/profile/${customerId}`);
    return res.data;
};

export const updateCustomerProfile = async (customerId, profileData) => {
    const res = await api.put(`/api/v1/customer/profile/${customerId}`, profileData);
    return res.data;
};
