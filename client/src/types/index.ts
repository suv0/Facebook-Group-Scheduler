export interface User {
  id: number;
  facebookId: string;
  name: string;
  email?: string;
  profilePicture?: string;
}

export interface FacebookGroup {
  id: number;
  group_id: string;
  name: string;
  description?: string;
  privacy: string;
  member_count?: number;
  category?: string;
  custom_category?: string;
  category_name?: string;
  category_color?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface GroupCategory {
  id?: number;
  name: string;
  description?: string;
  color: string;
  isAuto?: boolean;
}

export interface Content {
  id: number;
  user_id: number;
  title?: string;
  message?: string;
  media_type: 'photo' | 'video' | 'text';
  media_url?: string;
  thumbnail_url?: string;
  file_size?: number;
  created_at: string;
}

export interface ScheduledPost {
  id: number;
  user_id: number;
  content_id: number;
  status: 'pending' | 'posting' | 'posted' | 'failed';
  scheduled_time?: string;
  posted_time?: string;
  error_message?: string;
  retry_count: number;
  created_at: string;
  title?: string;
  message?: string;
  media_type?: string;
  media_url?: string;
  group_ids?: string;
  total_groups?: number;
  posted_groups?: number;
  failed_groups?: number;
}

export interface PostGroup {
  id: number;
  scheduled_post_id: number;
  group_id: string;
  facebook_post_id?: string;
  status: 'pending' | 'posted' | 'failed';
  error_message?: string;
  posted_at?: string;
}

export interface Analytics {
  date: string;
  posts_scheduled: number;
  posts_successful: number;
  posts_failed: number;
  groups_posted_to: number;
}

export interface QueueStatus {
  pending: number;
  posting: number;
  posted: number;
  failed: number;
}

export interface PostingStats {
  total_posts: number;
  successful_posts: number;
  failed_posts: number;
  pending_posts: number;
}

export interface GroupPerformance {
  name: string;
  group_id: string;
  custom_category?: string;
  member_count?: number;
  total_attempts: number;
  successful_posts: number;
  failed_posts: number;
  last_posted?: string;
  success_rate: number;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: User;
  error?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
