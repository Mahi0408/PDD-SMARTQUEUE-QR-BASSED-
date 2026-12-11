import axios from './axiosConfig';

// Queue Operations
export const createQueue = async (queueData) => {
    const response = await axios.post('/api/v1/owner/queues', queueData);
    return response.data;
};

export const getOwnerQueues = async (businessId) => {
    const response = await axios.get(`/api/v1/owner/queues/business/${businessId}`);
    return response.data;
};

export const updateQueue = async (queueId, queueData) => {
    const response = await axios.put(`/api/v1/owner/queues/${queueId}`, queueData);
    return response.data;
};

export const activateQueue = async (queueId) => {
    const response = await axios.patch(`/api/v1/owner/queues/${queueId}/activate`);
    return response.data;
};

export const pauseQueue = async (queueId) => {
    const response = await axios.patch(`/api/v1/owner/queues/${queueId}/pause`);
    return response.data;
};

export const resumeQueue = async (queueId) => {
    const response = await axios.patch(`/api/v1/owner/queues/${queueId}/resume`);
    return response.data;
};

export const closeQueue = async (queueId) => {
    const response = await axios.patch(`/api/v1/owner/queues/${queueId}/close`);
    return response.data;
};

export const deleteQueue = async (queueId) => {
    const response = await axios.delete(`/api/v1/owner/queues/${queueId}`);
    return response.data;
};

export const getQueueHistory = async (businessId) => {
    const response = await axios.get(`/api/v1/owner/queues/history/${businessId}`);
    return response.data;
};

export const clearQueueHistory = async (businessId) => {
    const response = await axios.delete(`/api/v1/owner/queues/history/${businessId}`);
    return response.data;
};

export const getActiveQueueDetails = async (queueId) => {
    const response = await axios.get(`/api/v1/owner/queues/${queueId}/active`);
    return response.data;
};

// Token Operations
export const addWalkInToken = async (queueId, walkInData) => {
    const response = await axios.post(`/api/v1/owner/queues/${queueId}/walkin`, walkInData);
    return response.data;
};

export const callNextToken = async (queueId) => {
    const response = await axios.post(`/api/v1/owner/queues/${queueId}/call-next`);
    return response.data;
};

export const completeToken = async (tokenId) => {
    const response = await axios.post(`/api/v1/owner/tokens/${tokenId}/complete`);
    return response.data;
};

export const recallToken = async (tokenId) => {
    const response = await axios.post(`/api/v1/owner/tokens/${tokenId}/recall`);
    return response.data;
};

export const holdToken = async (tokenId) => {
    const response = await axios.post(`/api/v1/owner/tokens/${tokenId}/hold`);
    return response.data;
};

export const resumeToken = async (tokenId) => {
    const response = await axios.post(`/api/v1/owner/tokens/${tokenId}/resume`);
    return response.data;
};

export const skipToken = async (tokenId) => {
    const response = await axios.post(`/api/v1/owner/tokens/${tokenId}/skip`);
    return response.data;
};

export const cancelToken = async (tokenId) => {
    const response = await axios.post(`/api/v1/owner/tokens/${tokenId}/cancel`);
    return response.data;
};

export const moveTokenToRecovery = async (tokenId) => {
    const response = await axios.post(`/api/v1/owner/tokens/${tokenId}/recovery`);
    return response.data;
};
