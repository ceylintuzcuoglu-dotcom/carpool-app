import axios from 'axios';

const { protocol, hostname, origin } = window.location;

const API_URL = import.meta.env.VITE_API_URL || (
    hostname.endsWith('.app.github.dev')
        ? origin.replace(/-\d+\.app/, '-8080.app') + '/api'
        : `${protocol}//${hostname}:8080/api`
);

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