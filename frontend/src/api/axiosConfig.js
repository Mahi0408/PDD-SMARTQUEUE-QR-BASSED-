import axios from 'axios';

const api = axios.create({
    baseURL: '',
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    let token = null;
    if (config.url?.includes('/customer/')) {
        token = localStorage.getItem('customerToken');
    } else if (config.url?.includes('/owner/')) {
        token = localStorage.getItem('ownerToken');
    } else {
        token = localStorage.getItem('ownerToken') || localStorage.getItem('customerToken');
    }
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

export default api;
