const express = require('express');
const router = express.Router();
const multer = require('multer');
const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');
const { authenticateToken } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/chat');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow common file types
    const allowedTypes = /jpeg|jpg|png|gif|pdf|txt|doc|docx|xls|xlsx|csv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and documents are allowed.'));
    }
  }
});

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'your-openai-api-key-here'
});

// POST /api/chat - Stream chat responses with optional file attachments
router.post('/', authenticateToken, upload.array('files', 5), async (req, res) => {
  try {
    const { messages } = req.body;
    const files = req.files || [];

    // Parse messages if it's a string
    const parsedMessages = typeof messages === 'string' ? JSON.parse(messages) : messages;

    // Prepare messages for OpenAI
    const openaiMessages = parsedMessages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // Add file context to the last user message if files were uploaded
    if (files.length > 0) {
      const fileList = files.map(f => `- ${f.originalname} (${(f.size / 1024).toFixed(2)} KB)`).join('\n');
      const lastUserMsgIndex = openaiMessages.findIndex((m, i) => m.role === 'user' && i === openaiMessages.length - 1);

      if (lastUserMsgIndex !== -1) {
        openaiMessages[lastUserMsgIndex].content += `\n\n[User attached ${files.length} file(s):\n${fileList}]`;
      }
    }

    // Set headers for streaming
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Create streaming completion
    const stream = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // or gpt-4 if available
      messages: [
        {
          role: 'system',
          content: 'You are a helpful AI assistant for the Data Doves alumni management system. You help employees with their questions about the system, alumni data, events, surveys, and general tasks. Be concise, friendly, and professional.'
        },
        ...openaiMessages
      ],
      stream: true,
      temperature: 0.7,
      max_tokens: 1000
    });

    // Stream the response
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        res.write(content);
      }
    }

    res.end();

    // Cleanup uploaded files after response (optional - you may want to keep them)
    setTimeout(() => {
      files.forEach(file => {
        fs.unlink(file.path, (err) => {
          if (err) console.error('Error deleting file:', err);
        });
      });
    }, 60000); // Delete after 1 minute

  } catch (error) {
    console.error('Chat error:', error);

    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to process chat request' });
    } else {
      res.end();
    }
  }
});

// GET /api/chat/history - Get chat history for current user (optional feature)
router.get('/history', authenticateToken, async (req, res) => {
  try {
    // For now, return empty array. You can implement chat history storage in DB if needed
    res.json({ history: [] });
  } catch (error) {
    console.error('Chat history error:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

module.exports = router;
