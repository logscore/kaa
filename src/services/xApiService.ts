import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { XUser, CreatePostRequest, CreatePostResponse, XApiError } from '../types';

export class XApiService {
  private api: AxiosInstance;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.api = axios.create({
      baseURL: 'https://api.twitter.com',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    // Add response interceptor for error handling
    this.api.interceptors.response.use(
      (response: AxiosResponse) => response,
      (error) => {
        if (error.response?.data) {
          const apiError = error.response.data as XApiError;
          if (apiError.errors && apiError.errors.length > 0) {
            throw new Error(apiError.errors[0].message);
          }
        }
        throw error;
      }
    );
  }

  /**
   * Validate the API key by fetching the current user's profile
   */
  async validateApiKey(): Promise<XUser> {
    try {
      const response = await this.api.get('/2/users/me', {
        params: {
          'user.fields': 'id,username,name,profile_image_url',
        },
      });
      
      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error('Invalid API key. Please check your credentials.');
        } else if (error.response?.status === 429) {
          throw new Error('Rate limit exceeded. Please try again later.');
        }
      }
      throw new Error('Failed to validate API key. Please check your internet connection.');
    }
  }

  /**
   * Create a new post on X
   */
  async createPost(text: string): Promise<CreatePostResponse> {
    try {
      const postData: CreatePostRequest = { text };
      
      const response = await this.api.post('/2/tweets', postData);
      
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 400) {
          throw new Error('Invalid post content. Please check your text.');
        } else if (error.response?.status === 401) {
          throw new Error('Authentication failed. Please sign in again.');
        } else if (error.response?.status === 429) {
          const retryAfter = error.response.headers['retry-after'];
          const message = retryAfter 
            ? `Rate limit exceeded. Please try again in ${retryAfter} seconds.`
            : 'Rate limit exceeded. Please try again later.';
          throw new Error(message);
        }
      }
      throw new Error('Failed to create post. Please try again.');
    }
  }

  /**
   * Get the current API key
   */
  getApiKey(): string {
    return this.apiKey;
  }
}
