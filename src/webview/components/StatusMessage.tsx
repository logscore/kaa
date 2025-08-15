import React from 'react';

interface StatusMessageProps {
  type: 'success' | 'error' | null;
  message: string | null;
}

export const StatusMessage: React.FC<StatusMessageProps> = ({ type, message }) => {
  if (!type || !message) {
    return null;
  }

  return (
    <div className={`status ${type}`}>
      {message}
    </div>
  );
};
