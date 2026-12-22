import axios from 'axios';
import { expireSession } from './session';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(response => response, error => {
  const authorization = error.config?.headers?.get?.('Authorization');
  if (error.response?.status === 401 && typeof authorization === 'string' && authorization.startsWith('Bearer ')) {
    expireSession(authorization.slice('Bearer '.length));
  }
  return Promise.reject(error);
});

export const downloadFile = async endpoint => {
  const response = await api.get(endpoint, { responseType: 'blob' });
  const objectUrl = URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = 'document.pdf';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};


export default api;
