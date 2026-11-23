import React, { useRef, useEffect } from 'react';
import { Send, Square, SlidersHorizontal } from 'lucide-react';

export default function ChatInput({
  input,
  setInput,
  onSend,
  onStop,
  isLoading,
  onOpenSettings,
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className="chat-input-area">
      <div className="input-container">
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          rows={1}
          placeholder="Ask Groq AI anything... (Shift + Enter for new line)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
        />

        <div className="input-actions">
          <button
            className="icon-btn"
            onClick={onOpenSettings}
            title="Custom System Instructions"
            type="button"
          >
            <SlidersHorizontal size={16} />
          </button>

          {isLoading ? (
            <button
              className="send-btn"
              onClick={onStop}
              title="Stop generating"
              type="button"
              style={{ background: '#ef4444' }}
            >
              <Square size={14} fill="#fff" />
            </button>
          ) : (
            <button
              className="send-btn"
              onClick={onSend}
              disabled={!input.trim()}
              title="Send message"
              type="button"
            >
              <Send size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="input-footer-note">
        Powered by Groq High-Speed LPU Inference & MERN Stack (React + Express.js + MongoDB)
      </div>
    </div>
  );
}
