# ⚡ Groq AI Chatbot — MERN Stack

An ultra-responsive, full-stack AI Chatbot built using the **MERN** stack (**MongoDB**, **Express.js**, **React**, **Node.js**) powered by the **Groq API**.

---

## 🌟 Key Features

- **Blazing-Fast Groq Inference**: Powered by Groq's high-throughput LPU models (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`).
- **Real-time Token Streaming**: Server-Sent Events (SSE) streaming for real-time typing responses with abort/stop controls.
- **MERN Architecture**:
  - **React 19 Frontend**: Built with Vite, modern dark theme, sidebar chat history, prompt templates, and markdown syntax highlighting.
  - **Express.js & Node.js Backend**: Modular routes, controllers, and streaming endpoints.
  - **MongoDB Integration (Mongoose)**: Persists conversations, messages, and titles. Features **smart hybrid fallback** (operates in in-memory mode seamlessly if MongoDB is not running, so chats work instantly out of the box).
- **Custom AI Personas**: Easily customize system prompt guidelines directly from the UI.
- **Chat Management**: Create new chats, switch between previous conversations, clear history, or delete individual threads.

---

## 📁 Project Structure

```
AI ChatBot/
├── backend/
│   ├── models/
│   │   └── Conversation.js     # Mongoose Schema for chats and messages
│   ├── routes/
│   │   └── chatRoutes.js       # /api/chat, /api/chat/stream, /api/models, /api/conversations
│   ├── services/
│   │   └── storageService.js   # Hybrid storage (MongoDB + In-Memory fallback)
│   ├── db.js                   # Mongoose connection with error handling
│   ├── server.js               # Express server entry point
│   ├── package.json
│   └── .env                    # Groq API Key & configuration
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatMessage.jsx # Markdown message bubble with copy action
│   │   │   ├── ChatInput.jsx   # Auto-resizing textarea with send/stop buttons
│   │   │   ├── Sidebar.jsx     # Chat history list & database indicator
│   │   │   └── SystemPromptModal.jsx # Persona customization modal
│   │   ├── App.jsx             # Main chat application logic & streaming reader
│   │   ├── index.css           # Modern glassmorphism / dark theme CSS
│   │   └── main.jsx
│   ├── vite.config.js          # Vite config with backend proxy on port 3000
│   └── package.json
├── package.json                # Root orchestration scripts
├── run.bat                     # Windows 1-click launcher for both servers
└── README.md
```

---

## 🚀 Quick Start

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. The `.env` file is already configured with your Groq API key:
   ```env
   PORT=5000
  GROQ_API_KEY=your_groq_api_key_here
   GROQ_MODEL=openai/gpt-oss-120b
   MONGO_URI=mongodb://127.0.0.1:27017/mern_ai_chatbot
   ```
3. Start the backend:
   ```bash
   npm run dev
   ```
   *The backend will be running at [http://localhost:5000](http://localhost:5000)*

### 2. Frontend Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The frontend will open at [http://localhost:3000](http://localhost:3000)*

---

### 💻 One-Click Windows Launcher
On Windows, you can simply double-click:
```bat
run.bat
```
This opens two terminal windows for both backend and frontend automatically!

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health status and MongoDB connection state |
| `GET` | `/api/models` | List of available Groq AI chat models |
| `GET` | `/api/conversations` | Fetch all chat conversation threads |
| `GET` | `/api/conversations/:id` | Fetch message history for a specific conversation |
| `POST` | `/api/chat` | Non-streaming completion |
| `POST` | `/api/chat/stream` | Server-Sent Events (SSE) real-time streaming completion |
| `DELETE` | `/api/conversations/:id` | Delete a single conversation thread |
| `DELETE` | `/api/conversations` | Clear all conversations |
