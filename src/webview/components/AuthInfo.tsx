import React from 'react';
import { XUser, WebviewMessage } from '../../types';

interface AuthInfoProps {
  user: XUser;
  onSignOut: (message: WebviewMessage) => void;
}

export const AuthInfo: React.FC<AuthInfoProps> = ({ user, onSignOut }) => {
  const handleSignOut = () => {
    onSignOut({
      type: 'signOut'
    });
  };

  return (
    <div className="auth-info">
      <h3>Welcome, {user.name}!</h3>
      <p>@{user.username}</p>
      <button
        className="sign-out-btn"
        onClick={handleSignOut}
      >
        Sign Out
      </button>
    </div>
  );
};
