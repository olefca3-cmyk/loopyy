const express = require('express');
const auth = require('../middleware/auth');
const db = require('../database');

const router = express.Router();

// Get user profile
router.get('/:id', (req, res) => {
  db.get('SELECT id, username, email, avatar, bio, created_at FROM users WHERE id = ?', [req.params.id], (err, user) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Get user's videos
    db.all('SELECT * FROM videos WHERE user_id = ? ORDER BY created_at DESC', [req.params.id], (err, videos) => {
      if (err) return res.status(500).json({ message: 'Database error' });

      // Get followers and following counts
      db.get('SELECT COUNT(*) as followers FROM followers WHERE following_id = ?', [req.params.id], (err, followers) => {
        if (err) return res.status(500).json({ message: 'Database error' });

        db.get('SELECT COUNT(*) as following FROM followers WHERE follower_id = ?', [req.params.id], (err, following) => {
          if (err) return res.status(500).json({ message: 'Database error' });

          res.json({
            ...user,
            videos,
            videos_count: videos.length,
            followers_count: followers.followers,
            following_count: following.following
          });
        });
      });
    });
  });
});

// Update user profile
router.put('/profile', auth, (req, res) => {
  const { bio, avatar } = req.body;
  
  db.run('UPDATE users SET bio = ?, avatar = ? WHERE id = ?', 
    [bio || null, avatar || null, req.userId], 
    (err) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      res.json({ message: 'Profile updated' });
    }
  );
});

// Get current user
router.get('/me/current', auth, (req, res) => {
  db.get('SELECT id, username, email, avatar, bio FROM users WHERE id = ?', [req.userId], (err, user) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  });
});

// Follow/Unfollow user
router.post('/:id/follow', auth, (req, res) => {
  const targetUserId = parseInt(req.params.id);
  const currentUserId = req.userId;

  if (targetUserId === currentUserId) {
    return res.status(400).json({ message: 'Cannot follow yourself' });
  }

  db.get('SELECT id FROM followers WHERE follower_id = ? AND following_id = ?', 
    [currentUserId, targetUserId], 
    (err, follow) => {
      if (err) return res.status(500).json({ message: 'Database error' });

      if (follow) {
        // Unfollow
        db.run('DELETE FROM followers WHERE follower_id = ? AND following_id = ?', 
          [currentUserId, targetUserId], 
          (err) => {
            if (err) return res.status(500).json({ message: 'Database error' });
            res.json({ following: false });
          }
        );
      } else {
        // Follow
        db.run('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', 
          [currentUserId, targetUserId], 
          (err) => {
            if (err) return res.status(500).json({ message: 'Database error' });
            res.json({ following: true });
          }
        );
      }
    }
  );
});

// Check if following
router.get('/:id/following', auth, (req, res) => {
  const targetUserId = parseInt(req.params.id);
  const currentUserId = req.userId;

  db.get('SELECT id FROM followers WHERE follower_id = ? AND following_id = ?', 
    [currentUserId, targetUserId], 
    (err, follow) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      res.json({ following: !!follow });
    }
  );
});

// Get followers count and following count
router.get('/:id/stats', (req, res) => {
  const userId = req.params.id;

  db.get('SELECT COUNT(*) as followers FROM followers WHERE following_id = ?', [userId], (err, followers) => {
    if (err) return res.status(500).json({ message: 'Database error' });

    db.get('SELECT COUNT(*) as following FROM followers WHERE follower_id = ?', [userId], (err, following) => {
      if (err) return res.status(500).json({ message: 'Database error' });

      res.json({
        followers_count: followers.followers,
        following_count: following.following
      });
    });
  });
});

module.exports = router;
