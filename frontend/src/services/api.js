import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://turbo-space-engine-qvgw6v759xgqf4v59-8080.app.github.dev/api';

const api = axios.create({
    baseURL: API_URL,
});

// Her istekte localStorage'daki JWT token'ı otomatik ekler
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;