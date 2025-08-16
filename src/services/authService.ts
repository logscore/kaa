import * as vscode from "vscode";
import { XApiService } from "./xApiService";
import { XUser, AuthenticationState } from "../types";
import axios from "axios";
import { setPendingAuthResolver } from "../extension";
import crypto from "crypto";

// Placeholders for OAuth 2.0 credentials
const OAUTH_CLIENT_ID = "aTREZFZuR3VyeEl0dXpwTTBXb1I6MTpjaQ";
const OAUTH_CLIENT_SECRET =
  "B_TZiGzdILIkXQQy2mPMGEyaZF4dqqPLX436iF-rpSbzO0WvMh";
const OAUTH_REDIRECT_URI = "vscode://logscore.kaa/callback";
const OAUTH_SCOPES =
  "tweet.read tweet.write users.read follows.read follows.write offline.access";
const OAUTH_AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
const OAUTH_TOKEN_URL = "https://api.x.com/2/oauth2/token";

function base64URLEncode(buffer: Buffer) {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function generatePKCE() {
  const codeVerifier = base64URLEncode(crypto.randomBytes(32));
  const codeChallenge = base64URLEncode(
    crypto.createHash("sha256").update(codeVerifier).digest(),
  );
  return { codeVerifier, codeChallenge };
}

export class AuthService {
  private static readonly ACCESS_TOKEN_SECRET = "kaa.accessToken";
  private static readonly REFRESH_TOKEN_SECRET = "kaa.refreshToken";
  private static readonly USER_SECRET = "kaa.user";
  private context: vscode.ExtensionContext;
  private lastCodeVerifier: string | undefined;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  /**
   * Start OAuth 2.0 sign-in flow
   */
  async signIn(): Promise<XUser> {
    // 1. Generate PKCE code verifier/challenge
    const { codeVerifier, codeChallenge } = generatePKCE();
    this.lastCodeVerifier = codeVerifier;
    const state = Math.random().toString(36).substring(2);

    // 2. Construct authorization URL
    const authUrl = `${OAUTH_AUTHORIZE_URL}?response_type=code&client_id=${encodeURIComponent(OAUTH_CLIENT_ID)}&redirect_uri=${encodeURIComponent(OAUTH_REDIRECT_URI)}&scope=${encodeURIComponent(OAUTH_SCOPES)}&state=${state}&code_challenge=${codeChallenge}&code_challenge_method=S256`;

    // 3. Open browser for user to authenticate
    vscode.env.openExternal(vscode.Uri.parse(authUrl));

    // 4. Wait for redirect with code
    const code = await this.waitForAuthCode(state);

    // 5. Exchange code for access/refresh token
    let tokenResponse;
    try {
      const basicAuth = Buffer.from(
        `${OAUTH_CLIENT_ID}:${OAUTH_CLIENT_SECRET}`,
      ).toString("base64");
      tokenResponse = await axios.post(
        OAUTH_TOKEN_URL,
        new URLSearchParams({
          code,
          grant_type: "authorization_code",
          client_id: OAUTH_CLIENT_ID,
          redirect_uri: OAUTH_REDIRECT_URI,
          code_verifier: this.lastCodeVerifier!,
        }),
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${basicAuth}`,
          },
        },
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        // Log the full error response to the VSCode debug console
        console.error("OAuth token exchange error:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          headers: error.response?.headers,
          config: error.config,
        });
        vscode.window.showErrorMessage(
          `Sign in failed: ${error.message} (status: ${error.response?.status})\n${JSON.stringify(error.response?.data)}`,
        );
      } else {
        console.error("Unknown error during OAuth token exchange:", error);
        vscode.window.showErrorMessage(`Sign in failed: ${error}`);
      }
      throw error;
    }

    const { access_token, refresh_token } = tokenResponse.data;

    // 6. Store tokens securely
    await this.context.secrets.store(
      AuthService.ACCESS_TOKEN_SECRET,
      access_token,
    );
    if (refresh_token) {
      await this.context.secrets.store(
        AuthService.REFRESH_TOKEN_SECRET,
        refresh_token,
      );
    }

    // 7. Fetch user info using access token
    const apiService = new XApiService(access_token);
    const user = await apiService.getMe();
    await this.context.secrets.store(
      AuthService.USER_SECRET,
      JSON.stringify(user),
    );
    return user;
  }

  /**
   * Wait for the OAuth code via VSCode URI handler
   */
  private async waitForAuthCode(state: string): Promise<string> {
    return new Promise((resolve, reject) => {
      setPendingAuthResolver((code: string) => {
        resolve(code);
      });
      // Optionally, add a timeout to reject if not received in time
    });
  }

  /**
   * Sign out and clear stored credentials
   */
  async signOut(): Promise<void> {
    try {
      await this.context.secrets.delete(AuthService.ACCESS_TOKEN_SECRET);
      await this.context.secrets.delete(AuthService.REFRESH_TOKEN_SECRET);
      await this.context.secrets.delete(AuthService.USER_SECRET);
    } catch (error) {
      console.error("Error during sign out:", error);
      throw new Error("Failed to sign out. Please try again.");
    }
  }

  /**
   * Get the current authentication state
   */
  async getAuthenticationState(): Promise<AuthenticationState> {
    try {
      const accessToken = await this.context.secrets.get(
        AuthService.ACCESS_TOKEN_SECRET,
      );
      const userJson = await this.context.secrets.get(AuthService.USER_SECRET);
      if (!accessToken || !userJson) {
        return { isAuthenticated: false };
      }
      const user: XUser = JSON.parse(userJson);
      return {
        isAuthenticated: true,
        user,
        accessToken,
      };
    } catch (error) {
      console.error("Error getting authentication state:", error);
      return { isAuthenticated: false };
    }
  }

  /**
   * Get the stored access token
   */
  async getAccessToken(): Promise<string | undefined> {
    return await this.context.secrets.get(AuthService.ACCESS_TOKEN_SECRET);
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
