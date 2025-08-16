import React, { useState, useEffect } from "react";
import { PostForm } from "./PostForm";
import { AuthInfo } from "./AuthInfo";
import { StatusMessage } from "./StatusMessage";
import {
  WebviewMessage,
  WebviewResponse,
  AuthenticationState,
} from "../../types";

declare global {
  interface Window {
    acquireVsCodeApi: () => {
      postMessage: (message: WebviewMessage) => void;
    };
  }
}

const vscode = window.acquireVsCodeApi();

export const App: React.FC = () => {
  const [authState, setAuthState] = useState<AuthenticationState>({
    isAuthenticated: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error" | null;
    message: string | null;
  }>({ type: null, message: null });

  useEffect(() => {
    // Request initial authentication state
    vscode.postMessage({ type: "getAuthState" });

    // Listen for messages from the extension
    const handleMessage = (event: MessageEvent<WebviewResponse>) => {
      const { type, payload, error } = event.data;

      switch (type) {
        case "authState":
          setAuthState(payload);
          break;
        case "postCreated":
          setIsSubmitting(false);
          setStatusMessage({
            type: "success",
            message: "Post created successfully!",
          });
          setTimeout(
            () => setStatusMessage({ type: null, message: null }),
            3000,
          );
          break;
        case "postError":
          setIsSubmitting(false);
          setStatusMessage({
            type: "error",
            message: error || "Failed to create post.",
          });
          setTimeout(
            () => setStatusMessage({ type: null, message: null }),
            5000,
          );
          break;
        case "signOutSuccess":
          setAuthState({ isAuthenticated: false });
          setStatusMessage({
            type: "success",
            message: "Signed out successfully.",
          });
          setTimeout(
            () => setStatusMessage({ type: null, message: null }),
            3000,
          );
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleSubmit = (message: WebviewMessage) => {
    setIsSubmitting(true);
    setStatusMessage({ type: null, message: null });
    vscode.postMessage(message);
  };

  const handleSignOut = (message: WebviewMessage) => {
    vscode.postMessage(message);
  };

  if (!authState.isAuthenticated) {
    return (
      <div className="auth-info">
        <h3>Not Authenticated</h3>
        <p>
          Please use the "Kaa: Sign In" command to authenticate with your X
          account (OAuth 2.0).
        </p>
      </div>
    );
  }

  return (
    <div>
      <AuthInfo user={authState.user!} onSignOut={handleSignOut} />
      <PostForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
      <StatusMessage
        type={statusMessage.type}
        message={statusMessage.message}
      />
    </div>
  );
};
