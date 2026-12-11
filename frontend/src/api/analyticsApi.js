import axios from './axiosConfig';

export const getAnalyticsDashboard = async (businessId) => {
    const response = await axios.get(`/api/v1/owner/analytics/${businessId}`);
    return response.data;
};
