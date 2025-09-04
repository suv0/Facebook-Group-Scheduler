import axios from 'axios';
import { 
  FacebookGroup, 
  GroupCategory, 
  Content, 
  ScheduledPost, 
  Analytics, 
  QueueStatus, 
  PostingStats, 
  GroupPerformance 
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

class ApiService {
  // Groups
  async fetchFacebookGroups() {
    const response = await axios.post(`${API_BASE_URL}/groups/fetch`);
    return response.data;
  }

  async getUserGroups(): Promise<FacebookGroup[]> {
    const response = await axios.get(`${API_BASE_URL}/groups`);
    return response.data.groups;
  }

  async categorizeGroups(categories: { groupId: string; category: string }[]) {
    const response = await axios.post(`${API_BASE_URL}/groups/categorize`, {
      categories
    });
    return response.data;
  }

  async getCategories(): Promise<GroupCategory[]> {
    const response = await axios.get(`${API_BASE_URL}/groups/categories`);
    return response.data.categories;
  }

  async createCategory(category: Omit<GroupCategory, 'id'>) {
    const response = await axios.post(`${API_BASE_URL}/groups/categories`, category);
    return response.data;
  }

  async updateGroupCategory(groupId: string, category: string) {
    const response = await axios.put(`${API_BASE_URL}/groups/${groupId}/category`, {
      category
    });
    return response.data;
  }

  async toggleGroupStatus(groupId: string) {
    const response = await axios.put(`${API_BASE_URL}/groups/${groupId}/toggle`);
    return response.data;
  }

  // Content
  async getUserContent(): Promise<Content[]> {
    const response = await axios.get(`${API_BASE_URL}/content`);
    return response.data.content;
  }

  async createContent(formData: FormData) {
    const response = await axios.post(`${API_BASE_URL}/content`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  }

  async updateContent(contentId: number, data: { title?: string; message?: string }) {
    const response = await axios.put(`${API_BASE_URL}/content/${contentId}`, data);
    return response.data;
  }

  async deleteContent(contentId: number) {
    const response = await axios.delete(`${API_BASE_URL}/content/${contentId}`);
    return response.data;
  }

  // Scheduling
  async getScheduledPosts(params?: { 
    status?: string; 
    limit?: number; 
    offset?: number 
  }): Promise<ScheduledPost[]> {
    const response = await axios.get(`${API_BASE_URL}/schedule`, { params });
    return response.data.posts;
  }

  async schedulePost(data: {
    contentId: number;
    groupIds: string[];
    scheduledTime?: string;
  }) {
    const response = await axios.post(`${API_BASE_URL}/schedule`, data);
    return response.data;
  }

  async updateScheduledPost(postId: number, data: { scheduledTime?: string }) {
    const response = await axios.put(`${API_BASE_URL}/schedule/${postId}`, data);
    return response.data;
  }

  async cancelScheduledPost(postId: number) {
    const response = await axios.delete(`${API_BASE_URL}/schedule/${postId}`);
    return response.data;
  }

  async getQueueStatus(): Promise<QueueStatus & { nextPost?: ScheduledPost }> {
    const response = await axios.get(`${API_BASE_URL}/schedule/queue`);
    return response.data;
  }

  async triggerPost(postId: number) {
    const response = await axios.post(`${API_BASE_URL}/schedule/${postId}/trigger`);
    return response.data;
  }

  // Dashboard
  async getAnalytics(days: number = 30): Promise<{
    analytics: Analytics[];
    totals: {
      scheduled: number;
      successful: number;
      failed: number;
      groups: number;
    };
    successRate: string;
  }> {
    const response = await axios.get(`${API_BASE_URL}/dashboard/analytics`, {
      params: { days }
    });
    return response.data;
  }

  async getRecentActivity(limit: number = 20) {
    const response = await axios.get(`${API_BASE_URL}/dashboard/activity`, {
      params: { limit }
    });
    return response.data.activity;
  }

  async getPostingStats(): Promise<{
    overall: PostingStats;
    groups: any[];
    content: any[];
  }> {
    const response = await axios.get(`${API_BASE_URL}/dashboard/stats`);
    return response.data;
  }

  async getGroupPerformance(): Promise<GroupPerformance[]> {
    const response = await axios.get(`${API_BASE_URL}/dashboard/groups/performance`);
    return response.data.performance;
  }
}

export default new ApiService();
