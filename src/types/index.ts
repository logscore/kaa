export interface XUser {
  id: string;
  username: string;
  name: string;
  profile_image_url?: string;
}

export interface XPost {
  id: string;
  text: string;
  created_at: string;
  author_id: string;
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

export interface WebviewMessage {
  type: "createPost" | "signOut" | "getAuthState";
  payload?: any;
}

export interface WebviewResponse {
  type: "postCreated" | "postError" | "authState" | "signOutSuccess";
  payload?: any;
  error?: string;
}
