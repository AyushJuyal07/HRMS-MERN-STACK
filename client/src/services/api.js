import axios from 'axios';
import { expireSession } from './session';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api",
});

api.interceptors.response.use(response => response, error => {
  const authorization = error.config?.headers?.get?.('Authorization');
  if (error.response?.status === 401 && typeof authorization === 'string' && authorization.startsWith('Bearer ')) {
    expireSession(authorization.slice('Bearer '.length));
  }
  return Promise.reject(error);
});


export default api;
