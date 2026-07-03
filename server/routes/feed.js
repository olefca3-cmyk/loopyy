const express = require('express');
const auth = require('../middleware/auth');
const db = require('../database');

const router = express.Router();

// Get feed (all videos)
router.get('/', (req, res) => {
  const offset = parseInt(req.query.offset) || 0;
  const limit = parseInt(req.query.limit) || 10;
  
  db.all(`
    SELECT v.*, u.username, u.avatar,
    (SELECT COUNT(*) FROM likes WHERE video_id = v.id) as likes,
    (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comments
    FROM videos v
    JOIN users u ON v.user_id = u.id
    ORDER BY v.created_at DESC
    LIMIT ? OFFSET ?
  `, [limit, offset], (err, videos) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    res.json(videos);
  });
});

// Get trending videos
router.get('/trending', (req, res) => {
  db.all(`
    SELECT v.*, u.username, u.avatar,
    (SELECT COUNT(*) FROM likes WHERE video_id = v.id) as likes,
    (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comments
    FROM videos v
    JOIN users u ON v.user_id = u.id
    ORDER BY v.likes_count DESC
    LIMIT 20
  `, (err, videos) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    res.json(videos);
  });
});

module.exports = router;
