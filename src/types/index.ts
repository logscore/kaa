export interface XUser {
  id: string;
  username: string;
  name: string;
  profile_image_url?: string;
}

export interface CreatePostRequest {
  text: string;
}

export interface CreatePostResponse {
  data: {
    id: string;
    text: string;
    created_at: string;
    author_id: string;
  };
}

export interface XApiError {
  errors: Array<{
    code: number;
    message: string;
    details?: any;
  }>;
}

export interface AuthenticationState {
  isAuthenticated: boolean;
  user?: XUser;
  accessToken?: string;
}
