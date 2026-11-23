const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const router = express.Router();
const Groq = require('groq-sdk');
const storageService = require('../services/storageService');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const DEFAULT_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

// Get available models
router.get('/models', async (req, res) => {
  try {
    const list = await groq.models.list();
    // Filter text/chat generation models
    const chatModels = list.data
      .filter(m => !m.id.includes('whisper') && !m.id.includes('guard'))
      .map(m => ({
        id: m.id,
        name: m.id,
        owned_by: m.owned_by,
      }));
    return res.json({ models: chatModels, defaultModel: DEFAULT_MODEL });
  } catch (err) {
    console.error('Error fetching models from Groq:', err.message);
    // Fallback list of known supported models
    return res.json({
      models: [
        { id: 'openai/gpt-oss-120b', name: 'GPT OSS 120B (High Intelligence)' },
        { id: 'openai/gpt-oss-20b', name: 'GPT OSS 20B (Fast & Efficient)' },
        { id: 'qwen/qwen3.8-27b', name: 'Qwen 3.8 27B' },
      ],
      defaultModel: DEFAULT_MODEL,
    });
  }
});

// Get all conversations
router.get('/conversations', async (req, res) => {
  try {
    const conversations = await storageService.getAllConversations();
    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversations: ' + err.message });
  }
});

// Get a single conversation
router.get('/conversations/:id', async (req, res) => {
  try {
    const conv = await storageService.getConversationById(req.params.id);
    if (!conv) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    res.json({ conversation: conv });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversation: ' + err.message });
  }
});

// Create a new conversation
router.post('/conversations', async (req, res) => {
  try {
    const { title, model, systemPrompt } = req.body;
    const conv = await storageService.createConversation({
      title,
      model: model || DEFAULT_MODEL,
      systemPrompt,
    });
    res.status(201).json({ conversation: conv });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create conversation: ' + err.message });
  }
});

// Delete a conversation
router.delete('/conversations/:id', async (req, res) => {
  try {
    await storageService.deleteConversation(req.params.id);
    res.json({ success: true, message: 'Conversation deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete conversation: ' + err.message });
  }
});

// Clear all conversations
router.delete('/conversations', async (req, res) => {
  try {
    await storageService.clearAll();
    res.json({ success: true, message: 'All conversations cleared' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear conversations: ' + err.message });
  }
});

// Standard non-streaming chat endpoint
router.post('/chat', async (req, res) => {
  try {
    const { message, conversationId, model, systemPrompt, history = [] } = req.body;

    if (!message && (!history || history.length === 0)) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const selectedModel = model || DEFAULT_MODEL;
    const sysPrompt = systemPrompt || 'You are an intelligent, helpful, and friendly AI assistant powered by Groq. Format your responses with markdown, code snippets, and clear explanations when helpful.';

    // Construct message history for Groq
    const groqMessages = [
      { role: 'system', content: sysPrompt },
      ...history.map(m => ({ role: m.role, content: m.content })),
    ];

    if (message) {
      groqMessages.push({ role: 'user', content: message });
    }

    const completion = await groq.chat.completions.create({
      messages: groqMessages,
      model: selectedModel,
      temperature: 0.7,
      max_completion_tokens: 4096,
    });

    const reply = completion.choices[0]?.message?.content || 'No response generated.';

    let activeConvId = conversationId;
    if (!activeConvId) {
      const newConv = await storageService.createConversation({
        title: message ? message.slice(0, 32) : 'Chat',
        model: selectedModel,
        systemPrompt: sysPrompt,
      });
      activeConvId = newConv._id.toString();
    }

    const newEntries = [];
    if (message) {
      newEntries.push({ role: 'user', content: message });
    }
    newEntries.push({ role: 'assistant', content: reply });

    await storageService.addMessages(activeConvId, newEntries);

    res.json({
      role: 'assistant',
      content: reply,
      conversationId: activeConvId,
      model: selectedModel,
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({
      error: err.message || 'Error communicating with Groq AI API',
    });
  }
});

// Real-time streaming chat endpoint (SSE)
router.post('/chat/stream', async (req, res) => {
  try {
    const { message, conversationId, model, systemPrompt, history = [] } = req.body;

    if (!message && (!history || history.length === 0)) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const selectedModel = model || DEFAULT_MODEL;
    const sysPrompt = systemPrompt || 'You are an intelligent, helpful, and friendly AI assistant powered by Groq. Format your responses with markdown, code snippets, and clear explanations when helpful.';

    const groqMessages = [
      { role: 'system', content: sysPrompt },
      ...history.map(m => ({ role: m.role, content: m.content })),
    ];

    if (message) {
      groqMessages.push({ role: 'user', content: message });
    }

    // Set headers for Server-Sent Events
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let activeConvId = conversationId;
    if (!activeConvId) {
      const newConv = await storageService.createConversation({
        title: message ? message.slice(0, 32) : 'Chat',
        model: selectedModel,
        systemPrompt: sysPrompt,
      });
      activeConvId = newConv._id.toString();
    }

    // Inform client about conversationId
    res.write(`data: ${JSON.stringify({ type: 'start', conversationId: activeConvId })}\n\n`);

    const stream = await groq.chat.completions.create({
      messages: groqMessages,
      model: selectedModel,
      temperature: 0.7,
      max_completion_tokens: 4096,
      stream: true,
    });

    let fullReply = '';

    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content || '';
      if (token) {
        fullReply += token;
        res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
      }
    }

    // Save user message and complete assistant response to storage
    const newEntries = [];
    if (message) {
      newEntries.push({ role: 'user', content: message });
    }
    newEntries.push({ role: 'assistant', content: fullReply });
    await storageService.addMessages(activeConvId, newEntries);

    res.write(`data: ${JSON.stringify({ type: 'done', fullReply, conversationId: activeConvId })}\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    console.error('Streaming error:', err);
    res.write(`data: ${JSON.stringify({ type: 'error', error: err.message || 'Stream error' })}\n\n`);
    res.end();
  }
});

module.exports = router;
