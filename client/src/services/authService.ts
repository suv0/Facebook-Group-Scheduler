import axios from 'axios';
import { AuthResponse, User } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

class AuthService {
  private token: string | null = null;
  private user: User | null = null;

  constructor() {
    this.token = localStorage.getItem('fb_scheduler_token');
    const userStr = localStorage.getItem('fb_scheduler_user');
    if (userStr) {
      try {
        this.user = JSON.parse(userStr);
      } catch (e) {
        localStorage.removeItem('fb_scheduler_user');
      }
    }
    
    this.setupAxiosInterceptors();
  }

  private setupAxiosInterceptors() {
    // Request interceptor to add token
    axios.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token expiration
    axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401 && this.token) {
          this.logout();
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  async loginWithFacebook(accessToken: string): Promise<AuthResponse> {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/facebook`, {
        accessToken
      });

      if (response.data.success) {
        this.token = response.data.token;
        this.user = response.data.user;
        
        if (this.token) {
          localStorage.setItem('fb_scheduler_token', this.token);
        }
        localStorage.setItem('fb_scheduler_user', JSON.stringify(this.user));
      }

      return response.data;
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.error || 'Login failed'
      };
    }
  }

  async verifyToken(): Promise<boolean> {
    if (!this.token) return false;

    try {
      const response = await axios.get(`${API_BASE_URL}/auth/verify`);
      return response.data.success;
    } catch (error) {
      this.logout();
      return false;
    }
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('fb_scheduler_token');
    localStorage.removeItem('fb_scheduler_user');
  }

  getToken(): string | null {
    return this.token;
  }

  getUser(): User | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return !!this.token && !!this.user;
  }
}

export default new AuthService();
