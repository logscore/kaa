import * as vscode from 'vscode';
import { XApiService } from './xApiService';
import { XUser, AuthenticationState } from '../types';

export class AuthService {
  private static readonly API_KEY_SECRET = 'kaa.apiKey';
  private static readonly USER_SECRET = 'kaa.user';
  private context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  /**
   * Sign in with an API key
   */
  async signIn(apiKey: string): Promise<XUser> {
    try {
      // Validate the API key by making a test request
      const apiService = new XApiService(apiKey);
      const user = await apiService.validateApiKey();

      // Store the API key and user info securely
      await this.context.secrets.store(AuthService.API_KEY_SECRET, apiKey);
      await this.context.secrets.store(AuthService.USER_SECRET, JSON.stringify(user));

      return user;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Sign out and clear stored credentials
   */
  async signOut(): Promise<void> {
    try {
      await this.context.secrets.delete(AuthService.API_KEY_SECRET);
      await this.context.secrets.delete(AuthService.USER_SECRET);
    } catch (error) {
      console.error('Error during sign out:', error);
      throw new Error('Failed to sign out. Please try again.');
    }
  }

  /**
   * Get the current authentication state
   */
  async getAuthenticationState(): Promise<AuthenticationState> {
    try {
      const apiKey = await this.context.secrets.get(AuthService.API_KEY_SECRET);
      const userJson = await this.context.secrets.get(AuthService.USER_SECRET);

      if (!apiKey || !userJson) {
        return { isAuthenticated: false };
      }

      const user: XUser = JSON.parse(userJson);
      return {
        isAuthenticated: true,
        user,
        apiKey,
      };
    } catch (error) {
      console.error('Error getting authentication state:', error);
      return { isAuthenticated: false };
    }
  }

  /**
   * Get the stored API key
   */
  async getApiKey(): Promise<string | undefined> {
    return await this.context.secrets.get(AuthService.API_KEY_SECRET);
  }

  /**
   * Check if the user is currently authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const state = await this.getAuthenticationState();
    return state.isAuthenticated;
  }

  /**
   * Get the current authenticated user
   */
  async getCurrentUser(): Promise<XUser | undefined> {
    const state = await this.getAuthenticationState();
    return state.user;
  }
}
