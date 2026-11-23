const Conversation = require('../models/Conversation');
const { isDBConnected } = require('../db');

// In-memory fallback storage
const memoryStore = new Map();

const storageService = {
  async getAllConversations() {
    if (isDBConnected()) {
      return await Conversation.find()
        .select('title model createdAt updatedAt messages')
        .sort({ updatedAt: -1 });
    }
    const list = Array.from(memoryStore.values()).map(c => ({
      _id: c._id,
      title: c.title,
      model: c.model,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      messages: c.messages,
    }));
    return list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  async getConversationById(id) {
    if (isDBConnected()) {
      return await Conversation.findById(id);
    }
    return memoryStore.get(id) || null;
  },

  async createConversation({ title = 'New Conversation', model = 'openai/gpt-oss-120b', systemPrompt } = {}) {
    if (isDBConnected()) {
      const conv = new Conversation({
        title,
        model,
        systemPrompt: systemPrompt || 'You are an intelligent, helpful, and friendly AI assistant powered by Groq.',
        messages: [],
      });
      return await conv.save();
    }
    const id = 'conv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    const conv = {
      _id: id,
      title,
      model,
      systemPrompt: systemPrompt || 'You are an intelligent, helpful, and friendly AI assistant powered by Groq.',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.set(id, conv);
    return conv;
  },

  async addMessages(id, newMessages = []) {
    if (isDBConnected()) {
      const conv = await Conversation.findById(id);
      if (!conv) return null;
      for (const msg of newMessages) {
        conv.messages.push({
          role: msg.role,
          content: msg.content,
          timestamp: new Date(),
        });
      }
      conv.updatedAt = new Date();
      // Auto-title if it's the first user message and title is default
      if (conv.messages.length > 0 && (conv.title === 'New Conversation' || !conv.title)) {
        const firstUserMsg = conv.messages.find(m => m.role === 'user');
        if (firstUserMsg) {
          conv.title = firstUserMsg.content.slice(0, 32) + (firstUserMsg.content.length > 32 ? '...' : '');
        }
      }
      return await conv.save();
    }

    const conv = memoryStore.get(id);
    if (!conv) return null;
    for (const msg of newMessages) {
      conv.messages.push({
        role: msg.role,
        content: msg.content,
        timestamp: new Date(),
      });
    }
    conv.updatedAt = new Date();
    if (conv.messages.length > 0 && (conv.title === 'New Conversation' || !conv.title)) {
      const firstUserMsg = conv.messages.find(m => m.role === 'user');
      if (firstUserMsg) {
        conv.title = firstUserMsg.content.slice(0, 32) + (firstUserMsg.content.length > 32 ? '...' : '');
      }
    }
    memoryStore.set(id, conv);
    return conv;
  },

  async deleteConversation(id) {
    if (isDBConnected()) {
      return await Conversation.findByIdAndDelete(id);
    }
    const exists = memoryStore.has(id);
    memoryStore.delete(id);
    return exists;
  },

  async clearAll() {
    if (isDBConnected()) {
      return await Conversation.deleteMany({});
    }
    memoryStore.clear();
    return true;
  },
};

module.exports = storageService;
