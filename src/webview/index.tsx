import React, { useState, useEffect } from "react";

import { createRoot } from "react-dom/client";
import "./styles.css";

interface UserProfile {
  username: string;
  name: string;
  profile_image_url?: string;
}

interface VsCodeApi {
  postMessage: (message: any) => void;
}

const vscode = (window as any).acquireVsCodeApi() as VsCodeApi;

const appRoot = document.getElementById("app");
const logoUri = appRoot?.dataset.logoUri || "";

const App: React.FC = () => {
  const [text, setText] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  const maxChars = 280;
  const remainingChars = maxChars - text.length;
  const isOverLimit = remainingChars < 0;
  const isEmpty = text.trim().length === 0;
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Get authentication state from VS Code
  const getAuthState = () => {
    vscode.postMessage({ type: "getAuthState" });
  };

  useEffect(() => {
    getAuthState(); // initial load

    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      switch (message.type) {
        case "authState":
          setIsAuthenticated(message.payload.isAuthenticated);
          break;
        case "postCreated":
          setText(""); // Clear text on successful post
          break;
        case "postError":
          alert(message.error); // Show error to user
          break;
        case "refresh":
          getAuthState(); // Refresh auth state
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handlePost = () => {
    if (isEmpty || isOverLimit) return;

    vscode.postMessage({
      type: "createPost",
      payload: {
        text: text.trim(),
        media: image || undefined,
      },
    });
  };

  const handleSignIn = () => {
    vscode.postMessage({ type: "signIn" });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handlePost();
    }
  };


  if (!isAuthenticated) {
    return (
      <div className="container">
        <div className="unauthenticated-view">
          <img src={logoUri} alt="Kaa Logo" className="logo" />
          <h1>Welcome to Kaa</h1>
          <p>Yap and ship at the same time.</p>
          <button className="post-button" onClick={handleSignIn}>
            Sign In with X
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="post-composer">
      <h2>Create Post</h2>
      <div className="composer-content">
        <textarea
          className="post-textarea"
          placeholder="What's happening?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={4}
          aria-label="Post content"
        />
        {/* {image && (
          <div className="image-preview">
            <img src={image} alt="Preview" />
            <button className="remove-image-button" onClick={handleRemoveImage}>
              X
            </button>
          </div>
        )} */}
        <div className="composer-footer">
          {/* <div className="actions">
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={handleFileChange}
              accept="image/*"
            ></input>
            <button
              className="attach-button"
              onClick={() => fileInputRef.current?.click()}
            >
              Attach
            </button>
          </div> */}
          <div className="char-count">
            <span
              className={`count ${
                isOverLimit
                  ? "over-limit"
                  : remainingChars <= 20
                    ? "warning"
                    : ""
              }`}
            >
              {remainingChars}
            </span>
          </div>
          <button
            className={`post-button ${isEmpty || isOverLimit ? "disabled" : ""}`}
            onClick={handlePost}
            disabled={isEmpty || isOverLimit}
          >
            Post
          </button>
        </div>
      </div>
    </div>
  );
};

if (appRoot) {
  const root = createRoot(appRoot);
  root.render(<App />);
}
