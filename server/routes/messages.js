const express = require('express');
const auth = require('../middleware/auth');
const db = require('../database');

const router = express.Router();

// Get all conversations for current user
router.get('/conversations', auth, (req, res) => {
  const userId = req.userId;

  db.all(`
    SELECT c.*, 
    u1.username as user1_username, u1.avatar as user1_avatar,
    u2.username as user2_username, u2.avatar as user2_avatar,
    (SELECT text FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
    (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_time,
    (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND sender_id != ? AND read = 0) as unread_count
    FROM conversations c
    JOIN users u1 ON c.user1_id = u1.id
    JOIN users u2 ON c.user2_id = u2.id
    WHERE c.user1_id = ? OR c.user2_id = ?
    ORDER BY last_message_time DESC
  `, [userId, userId, userId], (err, conversations) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    
    // Format conversations to show the other user's info
    const formatted = conversations.map(conv => ({
      ...conv,
      other_user: conv.user1_id === userId 
        ? { id: conv.user2_id, username: conv.user2_username, avatar: conv.user2_avatar }
        : { id: conv.user1_id, username: conv.user1_username, avatar: conv.user1_avatar }
    }));
    
    res.json(formatted);
  });
});

// Get or create conversation with another user
router.post('/conversations/:userId', auth, (req, res) => {
  const currentUserId = req.userId;
  const otherUserId = parseInt(req.params.userId);

  if (currentUserId === otherUserId) {
    return res.status(400).json({ message: 'Cannot create conversation with yourself' });
  }

  // Try to find existing conversation
  db.get(`
    SELECT * FROM conversations 
    WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)
  `, [currentUserId, otherUserId, otherUserId, currentUserId], (err, conversation) => {
    if (err) return res.status(500).json({ message: 'Database error' });

    if (conversation) {
      return res.json(conversation);
    }

    // Create new conversation
    db.run('INSERT INTO conversations (user1_id, user2_id) VALUES (?, ?)',
      [currentUserId, otherUserId],
      function(err) {
        if (err) return res.status(500).json({ message: 'Database error' });
        
        db.get('SELECT * FROM conversations WHERE id = ?', [this.lastID], (err, newConv) => {
          if (err) return res.status(500).json({ message: 'Database error' });
          res.status(201).json(newConv);
        });
      }
    );
  });
});

// Get messages for a conversation
router.get('/conversations/:conversationId/messages', auth, (req, res) => {
  const conversationId = req.params.conversationId;
  const userId = req.userId;

  // Verify user is part of conversation
  db.get('SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
    [conversationId, userId, userId],
    (err, conversation) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      if (!conversation) return res.status(403).json({ message: 'Not authorized' });

      db.all(`
        SELECT m.*, u.username, u.avatar
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE m.conversation_id = ?
        ORDER BY m.created_at ASC
      `, [conversationId], (err, messages) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        res.json(messages);
      });
    }
  );
});

// Send message
router.post('/conversations/:conversationId/messages', auth, (req, res) => {
  const conversationId = req.params.conversationId;
  const userId = req.userId;
  const { text } = req.body;

  if (!text || text.trim().length === 0) {
    return res.status(400).json({ message: 'Message cannot be empty' });
  }

  // Verify user is part of conversation
  db.get('SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
    [conversationId, userId, userId],
    (err, conversation) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      if (!conversation) return res.status(403).json({ message: 'Not authorized' });

      db.run('INSERT INTO messages (conversation_id, sender_id, text) VALUES (?, ?, ?)',
        [conversationId, userId, text.trim()],
        function(err) {
          if (err) return res.status(500).json({ message: 'Database error' });

          db.get(`
            SELECT m.*, u.username, u.avatar
            FROM messages m
            JOIN users u ON m.sender_id = u.id
            WHERE m.id = ?
          `, [this.lastID], (err, message) => {
            if (err) return res.status(500).json({ message: 'Database error' });
            res.status(201).json(message);
          });
        }
      );
    }
  );
});

// Mark messages as read
router.put('/conversations/:conversationId/read', auth, (req, res) => {
  const conversationId = req.params.conversationId;
  const userId = req.userId;

  // Verify user is part of conversation
  db.get('SELECT * FROM conversations WHERE id = ? AND (user1_id = ? OR user2_id = ?)',
    [conversationId, userId, userId],
    (err, conversation) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      if (!conversation) return res.status(403).json({ message: 'Not authorized' });

      // Mark all messages from other user as read
      db.run(`
        UPDATE messages 
        SET read = 1 
        WHERE conversation_id = ? AND sender_id != ?
      `, [conversationId, userId], (err) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        res.json({ message: 'Messages marked as read' });
      });
    }
  );
});

module.exports = router;
