import React, { useState } from 'react';
import { X, Check } from 'lucide-react';

export default function SystemPromptModal({ isOpen, onClose, systemPrompt, onSave }) {
  const [val, setVal] = useState(systemPrompt);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">AI System Instructions</h3>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>
            Customize the behavior, persona, or guidelines that Groq AI should follow during conversations.
          </p>
          <textarea
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="e.g. You are an expert full-stack developer who provides clean, robust code examples..."
          />
        </div>

        <div className="modal-footer">
          <button
            className="btn-secondary"
            onClick={() => {
              setVal('You are an intelligent, helpful, and friendly AI assistant powered by Groq. Format your responses with markdown, code snippets, and clear explanations when helpful.');
            }}
          >
            Reset Default
          </button>
          <button
            className="btn-primary"
            onClick={() => {
              onSave(val);
              onClose();
            }}
          >
            Save Persona
          </button>
        </div>
      </div>
    </div>
  );
}
