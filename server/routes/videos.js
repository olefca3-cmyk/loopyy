const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');
const exec = promisify(require('child_process').exec);
const auth = require('../middleware/auth');
const db = require('../database');

const router = express.Router();

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.mp4', '.mov', '.avi', '.webm'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only video files are allowed.'));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Get video duration using ffprobe
async function getVideoDuration(filePath) {
  try {
    const { stdout } = await exec(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${filePath}"`);
    return parseFloat(stdout.trim());
  } catch (error) {
    console.error('Error getting video duration:', error);
    return 0;
  }
}

// Upload video
router.post('/upload', auth, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No video file uploaded' });
    }

    const videoPath = req.file.path;
    const duration = await getVideoDuration(videoPath);

    // Validate 7-second limit
    if (duration > 7.5) {
      fs.unlinkSync(videoPath);
      return res.status(400).json({ message: 'Video must be 7 seconds or less' });
    }

    const { caption } = req.body;

    db.run('INSERT INTO videos (user_id, filename, caption, duration) VALUES (?, ?, ?, ?)',
      [req.userId, req.file.filename, caption || '', duration],
      function(err) {
        if (err) {
          fs.unlinkSync(videoPath);
          return res.status(500).json({ message: 'Error saving video' });
        }

        res.status(201).json({
          id: this.lastID,
          filename: req.file.filename,
          caption,
          duration,
          message: 'Video uploaded successfully'
        });
      }
    );
  } catch (error) {
    console.error('Upload error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Error uploading video' });
  }
});

// Get single video
router.get('/:id', (req, res) => {
  db.get(`
    SELECT v.*, u.username, u.avatar,
    (SELECT COUNT(*) FROM likes WHERE video_id = v.id) as likes,
    (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comments
    FROM videos v
    JOIN users u ON v.user_id = u.id
    WHERE v.id = ?
  `, [req.params.id], (err, video) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.json(video);
  });
});

// Like/unlike video
router.post('/:id/like', auth, (req, res) => {
  const videoId = req.params.id;
  const userId = req.userId;

  db.get('SELECT id FROM likes WHERE user_id = ? AND video_id = ?', [userId, videoId], (err, like) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (like) {
      // Unlike
      db.run('DELETE FROM likes WHERE user_id = ? AND video_id = ?', [userId, videoId], (err) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        db.run('UPDATE videos SET likes_count = CASE WHEN likes_count > 0 THEN likes_count - 1 ELSE 0 END WHERE id = ?', [videoId]);
        res.json({ liked: false });
      });
    } else {
      // Like
      db.run('INSERT INTO likes (user_id, video_id) VALUES (?, ?)', [userId, videoId], (err) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        db.run('UPDATE videos SET likes_count = likes_count + 1 WHERE id = ?', [videoId]);
        res.json({ liked: true });
      });
    }
  });
});

// Delete video
router.delete('/:id', auth, (req, res) => {
  db.get('SELECT * FROM videos WHERE id = ?', [req.params.id], (err, video) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!video) return res.status(404).json({ message: 'Video not found' });
    if (video.user_id !== req.userId) return res.status(403).json({ message: 'Not authorized' });

    const filePath = path.join(__dirname, '../uploads', video.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    db.run('DELETE FROM videos WHERE id = ?', [req.params.id], (err) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      res.json({ message: 'Video deleted' });
    });
  });
});

// Get comments for a video
router.get('/:id/comments', (req, res) => {
  db.all(`
    SELECT c.*, u.username, u.avatar
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.video_id = ?
    ORDER BY c.created_at DESC
  `, [req.params.id], (err, comments) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    res.json(comments);
  });
});

// Add comment to a video
router.post('/:id/comments', auth, (req, res) => {
  const { text } = req.body;
  const videoId = req.params.id;
  const userId = req.userId;

  if (!text || text.trim().length === 0) {
    return res.status(400).json({ message: 'Comment cannot be empty' });
  }

  db.run('INSERT INTO comments (user_id, video_id, text) VALUES (?, ?, ?)',
    [userId, videoId, text.trim()],
    function(err) {
      if (err) return res.status(500).json({ message: 'Database error' });

      // Update comments count
      db.run('UPDATE videos SET comments_count = comments_count + 1 WHERE id = ?', [videoId]);

      // Return the new comment with user info
      db.get(`
        SELECT c.*, u.username, u.avatar
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.id = ?
      `, [this.lastID], (err, comment) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        res.status(201).json(comment);
      });
    }
  );
});

// Delete comment
router.delete('/:videoId/comments/:commentId', auth, (req, res) => {
  const { videoId, commentId } = req.params;

  db.get('SELECT * FROM comments WHERE id = ?', [commentId], (err, comment) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    if (comment.user_id !== req.userId) return res.status(403).json({ message: 'Not authorized' });

    db.run('DELETE FROM comments WHERE id = ?', [commentId], (err) => {
      if (err) return res.status(500).json({ message: 'Database error' });
      
      // Update comments count
      db.run('UPDATE videos SET comments_count = CASE WHEN comments_count > 0 THEN comments_count - 1 ELSE 0 END WHERE id = ?', [videoId]);
      
      res.json({ message: 'Comment deleted' });
    });
  });
});

module.exports = router;
