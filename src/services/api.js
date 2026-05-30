import axios from 'axios';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '@env';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use(
  async config => {
    try {
      const token =
        await AsyncStorage.getItem(
          'jwt_token',
        );

      console.log('JWT TOKEN:', token);

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    } catch (error) {
      return config;
    }
  },

  error => Promise.reject(error),
);

export default api;