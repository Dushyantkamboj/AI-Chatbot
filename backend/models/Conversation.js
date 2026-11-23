const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const conversationSchema = new mongoose.Schema({
  title: {
    type: String,
    default: 'New Conversation',
  },
  model: {
    type: String,
    default: 'openai/gpt-oss-120b',
  },
  systemPrompt: {
    type: String,
    default: 'You are an intelligent, helpful, and friendly AI assistant powered by Groq.',
  },
  messages: [messageSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Conversation', conversationSchema);
