import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import "./styles.css";

interface UserProfile {
  username: string;
  name: string;
  profile_image_url?: string;
}

const App: React.FC = () => {
  const [text, setText] = useState("");
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const maxChars = 280;
  const remainingChars = maxChars - text.length;
  const isOverLimit = remainingChars < 0;
  const isEmpty = text.trim().length === 0;

  const handlePost = () => {
    if (isEmpty || isOverLimit) return;

    // Send message to extension
    const vscode = (window as any).acquireVsCodeApi();
    vscode.postMessage({
      type: "createPost",
      payload: { text: text.trim() },
    });

    setText("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handlePost();
    }
  };

  return (
    <div className="post-composer">
      <div className="composer-header">
        <h2>Create Post</h2>
        <button
          className="close-button"
          onClick={() => {
            const vscode = (window as any).acquireVsCodeApi();
            vscode.postMessage({ type: "signOut" });
          }}
        >
          ×
        </button>
      </div>
      <div className="composer-content">
        <textarea
          className="post-textarea"
          placeholder="What's happening?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={4}
        />
        <div className="composer-footer">
          <div className="char-count">
            <span
              className={`count ${isOverLimit ? "over-limit" : remainingChars <= 20 ? "warning" : ""}`}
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

ReactDOM.render(<App />, document.getElementById("app"));
