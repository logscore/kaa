import React, { useState } from 'react';
import { WebviewMessage } from '../../types';

interface PostFormProps {
  onSubmit: (message: WebviewMessage) => void;
  isSubmitting: boolean;
}

export const PostForm: React.FC<PostFormProps> = ({ onSubmit, isSubmitting }) => {
  const [text, setText] = useState('');
  const maxLength = 280;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !isSubmitting) {
      onSubmit({
        type: 'createPost',
        payload: { text: text.trim() }
      });
      setText('');
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= maxLength) {
      setText(value);
    }
  };

  const getCharCountClass = () => {
    const remaining = maxLength - text.length;
    if (remaining <= 20) return 'warning';
    if (remaining <= 0) return 'error';
    return '';
  };

  const canSubmit = text.trim().length > 0 && text.length <= maxLength && !isSubmitting;

  return (
    <form onSubmit={handleSubmit} className="post-form">
      <div className="form-group">
        <label htmlFor="post-text">What's happening?</label>
        <textarea
          id="post-text"
          value={text}
          onChange={handleTextChange}
          placeholder="Share your thoughts..."
          disabled={isSubmitting}
        />
        <div className={`char-count ${getCharCountClass()}`}>
          {text.length}/{maxLength}
        </div>
      </div>
      
      <button
        type="submit"
        className="submit-btn"
        disabled={!canSubmit}
      >
        {isSubmitting ? 'Posting...' : 'Post to X'}
      </button>
    </form>
  );
};
