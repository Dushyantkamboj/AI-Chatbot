import React from 'react';
import { Plus, MessageSquare, Trash2, Bot, Database, Sparkles, X } from 'lucide-react';

export default function Sidebar({
  isOpen,
  onClose,
  conversations,
  activeId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onClearAll,
  dbConnected,
}) {
  return (
    <aside className={`sidebar ${isOpen ? '' : 'closed'}`}>
      <div className="sidebar-header">
        <div className="brand">
          <div className="brand-info">
            <div className="brand-icon">
              <Sparkles size={18} />
            </div>
            <span className="brand-title">Groq MERN AI</span>
          </div>
          {onClose && (
            <button
              className="icon-btn sidebar-close-btn"
              onClick={onClose}
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button className="new-chat-btn" onClick={onNewChat}>
          <Plus size={18} />
          <span>New Chat</span>
        </button>
      </div>

      <div className="sidebar-content">
        <div className="sidebar-section-title">Chat History</div>

        {conversations.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', padding: '12px 10px', textAlign: 'center' }}>
            No conversations yet. Start a new chat!
          </div>
        ) : (
          conversations.map((c) => {
            const id = c._id || c.id;
            const isActive = id === activeId;
            return (
              <div
                key={id}
                className={`history-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectConversation(id)}
              >
                <div className="history-item-content">
                  <MessageSquare size={16} />
                  <span>{c.title || 'Untitled Chat'}</span>
                </div>
                <button
                  className="delete-chat-btn"
                  title="Delete chat"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteConversation(id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="sidebar-footer">
        <div className="status-badge" title={dbConnected ? 'Connected to MongoDB database' : 'Using in-memory cache'}>
          <Database size={14} color={dbConnected ? '#10b981' : '#f59e0b'} />
          <span style={{ flex: 1, fontSize: '0.78rem' }}>
            {dbConnected ? 'MongoDB Connected' : 'In-Memory Mode'}
          </span>
          <span className={`status-dot ${dbConnected ? 'connected' : 'memory'}`} />
        </div>

        {conversations.length > 0 && (
          <button className="clear-all-btn" onClick={onClearAll}>
            <Trash2 size={14} />
            <span>Clear History</span>
          </button>
        )}
      </div>
    </aside>
  );
}
