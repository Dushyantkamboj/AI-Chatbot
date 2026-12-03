import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  Sparkles,
  Bot,
  Trash2,
  Cpu,
  Code2,
  Lightbulb,
  Compass,
  FileText
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import SystemPromptModal from './components/SystemPromptModal';

const SUGGESTED_PROMPTS = [
  {
    title: 'Code Assistant',
    desc: 'Write an Express middleware to log API response times and status codes.',
    icon: Code2,
    prompt: 'Write an Express.js middleware in Node.js that logs request methods, paths, status codes, and execution time in milliseconds.'
  },
  {
    title: 'Explain Tech Concept',
    desc: 'How does Groq LPU (Language Processing Unit) achieve such high inference speeds?',
    icon: Cpu,
    prompt: 'Explain what makes Groq LPUs (Language Processing Units) different from traditional GPUs for AI inference, in simple terms.'
  },
  {
    title: 'Full-Stack Architecture',
    desc: 'Best practices for scalable MERN stack directory organization.',
    icon: Compass,
    prompt: 'What is the recommended modern architecture and folder structure for a scalable MERN application with authentication and caching?'
  },
  {
    title: 'Creative Writing',
    desc: 'Draft a welcoming onboarding guide for a new engineering hire.',
    icon: FileText,
    prompt: 'Draft an engaging first-day onboarding checklist and welcome note for a new software engineer joining our tech team.'
  }
];

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('openai/gpt-oss-120b');
  const [systemPrompt, setSystemPrompt] = useState(
    'You are an intelligent, helpful, and friendly AI assistant powered by Groq. Format your responses with markdown, code snippets, and clear explanations when helpful.'
  );
  const [dbConnected, setDbConnected] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Auto-scroll to bottom of message list
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initial data loading
  useEffect(() => {
    checkHealth();
    fetchModels();
    fetchConversations();
  }, []);

  const checkHealth = async () => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setDbConnected(Boolean(data.dbConnected));
    } catch {
      setDbConnected(false);
    }
  };

  const fetchModels = async () => {
    try {
      const res = await fetch('/api/models');
      const data = await res.json();
      if (data.models && data.models.length > 0) {
        setModels(data.models);
        if (data.defaultModel) {
          setSelectedModel(data.defaultModel);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch models:', err);
    }
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/conversations');
      const data = await res.json();
      if (data.conversations) {
        setConversations(data.conversations);
      }
    } catch (err) {
      console.warn('Failed to fetch conversations:', err);
    }
  };

  const loadConversation = async (id) => {
    try {
      const res = await fetch(`/api/conversations/${id}`);
      const data = await res.json();
      if (data.conversation) {
        setActiveConversationId(id);
        setMessages(data.conversation.messages || []);
        if (data.conversation.model) setSelectedModel(data.conversation.model);
        if (data.conversation.systemPrompt) setSystemPrompt(data.conversation.systemPrompt);
        if (window.innerWidth <= 768) {
          setSidebarOpen(false);
        }
      }
    } catch (err) {
      console.error('Failed to load conversation:', err);
    }
  };

  const handleNewChat = () => {
    if (isLoading) handleStop();
    setActiveConversationId(null);
    setMessages([]);
    setInput('');
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  const handleDeleteConversation = async (id) => {
    try {
      await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
      setConversations((prev) => prev.filter((c) => (c._id || c.id) !== id));
      if (activeConversationId === id) {
        handleNewChat();
      }
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to delete all chat history?')) return;
    try {
      await fetch('/api/conversations', { method: 'DELETE' });
      setConversations([]);
      handleNewChat();
    } catch (err) {
      console.error('Failed to clear conversations:', err);
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  };

  const sendMessage = async (userText) => {
    const text = userText || input;
    if (!text.trim() || isLoading) return;

    setInput('');
    setIsLoading(true);

    const userMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    // Add user message and empty placeholder for assistant
    const updatedMessages = [...messages, userMessage];
    setMessages([...updatedMessages, { role: 'assistant', content: '', timestamp: new Date().toISOString() }]);

    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortControllerRef.current.signal,
        body: JSON.stringify({
          message: text,
          conversationId: activeConversationId,
          model: selectedModel,
          systemPrompt,
          history: messages,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let botContent = '';
      let convId = activeConversationId;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const rawData = line.slice(6).trim();
            if (rawData === '[DONE]') continue;

            try {
              const parsed = JSON.parse(rawData);

              if (parsed.type === 'start' && parsed.conversationId) {
                convId = parsed.conversationId;
                setActiveConversationId(parsed.conversationId);
              }

              if (parsed.type === 'token') {
                botContent += parsed.token;
                setMessages((prev) => {
                  const copy = [...prev];
                  const lastIdx = copy.length - 1;
                  if (lastIdx >= 0) {
                    copy[lastIdx] = {
                      ...copy[lastIdx],
                      content: botContent,
                    };
                  }
                  return copy;
                });
              }

              if (parsed.type === 'done') {
                fetchConversations();
              }
            } catch {
              // Ignore non-json lines
            }
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted by user');
      } else {
        console.error('Chat stream error:', err);
        setMessages((prev) => {
          const copy = [...prev];
          const lastIdx = copy.length - 1;
          if (lastIdx >= 0) {
            copy[lastIdx] = {
              role: 'assistant',
              content: `⚠️ Error: ${err.message || 'Unable to connect to AI server.'}`,
              timestamp: new Date().toISOString(),
            };
          }
          return copy;
        });
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
      fetchConversations();
    }
  };

  const activeTitle = conversations.find((c) => (c._id || c.id) === activeConversationId)?.title || 'New Chat';

  return (
    <div className="app-container">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeId={activeConversationId}
        onSelectConversation={loadConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onClearAll={handleClearAll}
        dbConnected={dbConnected}
      />

      <main className="chat-main">
        {/* Top Header */}
        <header className="chat-header">
          <div className="header-left">
            <button
              className="icon-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              title="Toggle sidebar"
            >
              <Menu size={18} />
            </button>
            <div className="chat-title-text">{activeTitle}</div>
          </div>

          <div className="header-right">
            <div className="model-select-wrap">
              <Cpu size={14} color="#a5b4fc" />
              <select
                className="model-select"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={isLoading}
              >
                {models.length > 0 ? (
                  models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name || m.id}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="openai/gpt-oss-120b">GPT OSS 120B (Groq)</option>
                    <option value="openai/gpt-oss-20b">GPT OSS 20B (Groq)</option>
                    <option value="qwen/qwen3.8-27b">Qwen 3.8 27B</option>
                  </>
                )}
              </select>
            </div>

            {messages.length > 0 && (
              <button
                className="icon-btn"
                onClick={handleNewChat}
                title="Clear current view"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </header>

        {/* Messages Stream */}
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-logo">
                <Bot size={36} color="#ffffff" />
              </div>
              <h1 className="empty-title">What would you like to build?</h1>
              <p className="empty-subtitle">
                Supercharged with Groq's high-speed inference engine & MERN stack.
              </p>

              <div className="prompt-suggestions">
                {SUGGESTED_PROMPTS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      className="prompt-card"
                      onClick={() => sendMessage(item.prompt)}
                    >
                      <div className="prompt-card-title">
                        <Icon size={16} color="#a5b4fc" />
                        <span>{item.title}</span>
                      </div>
                      <div className="prompt-card-desc">{item.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isLastAssistant =
                isLoading && idx === messages.length - 1 && msg.role === 'assistant';
              return (
                <ChatMessage
                  key={idx}
                  message={msg}
                  isStreaming={isLastAssistant}
                />
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <ChatInput
          input={input}
          setInput={setInput}
          onSend={() => sendMessage()}
          onStop={handleStop}
          isLoading={isLoading}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      </main>

      {/* System Instructions / Persona Modal */}
      <SystemPromptModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        systemPrompt={systemPrompt}
        onSave={(prompt) => setSystemPrompt(prompt)}
      />
    </div>
  );
}
