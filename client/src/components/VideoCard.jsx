import { useState } from 'react'
import { Heart, MessageCircle, Play, Pause, X, Send } from 'lucide-react'
import axios from 'axios'

const VideoCard = ({ video, onLike }) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [likesCount, setLikesCount] = useState(video.likes || 0)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)

  const togglePlay = () => {
    const videoEl = document.getElementById(`video-${video.id}`)
    if (isPlaying) {
      videoEl.pause()
    } else {
      videoEl.play()
    }
    setIsPlaying(!isPlaying)
  }

  const handleLike = async () => {
    try {
      const response = await axios.post(`/api/videos/${video.id}/like`)
      setIsLiked(response.data.liked)
      setLikesCount(prev => response.data.liked ? prev + 1 : prev - 1)
      if (onLike) onLike()
    } catch (error) {
      console.error('Error liking video:', error)
    }
  }

  const fetchComments = async () => {
    try {
      setLoadingComments(true)
      const response = await axios.get(`/api/videos/${video.id}/comments`)
      setComments(response.data)
    } catch (error) {
      console.error('Error fetching comments:', error)
    } finally {
      setLoadingComments(false)
    }
  }

  const handleCommentClick = () => {
    if (!showComments) {
      fetchComments()
    }
    setShowComments(!showComments)
  }

  const handleSubmitComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return

    try {
      const response = await axios.post(`/api/videos/${video.id}/comments`, { text: newComment })
      setComments(prev => [response.data, ...prev])
      setNewComment('')
    } catch (error) {
      console.error('Error adding comment:', error)
    }
  }

  return (
    <div className="bg-gray-900 rounded-xl overflow-hidden border border-gray-800 hover:border-gray-700 transition">
      <div 
        className="relative aspect-[9/16] bg-black cursor-pointer group"
        onClick={togglePlay}
      >
        <video
          id={`video-${video.id}`}
          src={`http://localhost:5000/uploads/${video.filename}`}
          loop
          className="w-full h-full object-cover"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition">
          {isPlaying ? (
            <Pause size={48} className="text-white drop-shadow-lg" />
          ) : (
            <Play size={48} className="text-white drop-shadow-lg" />
          )}
        </div>
        <div className="absolute bottom-2 right-2 bg-black/60 px-2 py-1 rounded text-xs">
          {video.duration.toFixed(1)}s
        </div>
      </div>
      
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-sm font-bold">
            {video.username?.[0]?.toUpperCase()}
          </div>
          <span className="font-semibold text-sm">{video.username}</span>
        </div>
        
        {video.caption && (
          <p className="text-gray-300 text-sm mb-3">{video.caption}</p>
        )}
        
        <div className="flex items-center gap-4">
          <button 
            onClick={handleLike}
            className={`flex items-center gap-2 transition ${isLiked ? 'text-pink-500' : 'text-gray-400 hover:text-pink-500'}`}
          >
            <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
            <span className="text-sm">{likesCount}</span>
          </button>
          <button 
            onClick={handleCommentClick}
            className="flex items-center gap-2 text-gray-400 hover:text-blue-500 transition"
          >
            <MessageCircle size={20} />
            <span className="text-sm">{video.comments || 0}</span>
          </button>
        </div>

        {showComments && (
          <div className="mt-4 pt-4 border-t border-gray-800">
            {loadingComments ? (
              <div className="text-center py-4 text-gray-500">Loading comments...</div>
            ) : (
              <>
                <div className="max-h-40 overflow-y-auto mb-3 space-y-2">
                  {comments.length === 0 ? (
                    <p className="text-gray-500 text-sm text-center py-2">No comments yet</p>
                  ) : (
                    comments.map(comment => (
                      <div key={comment.id} className="flex items-start gap-2">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {comment.username?.[0]?.toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-300">{comment.username}</p>
                          <p className="text-xs text-gray-400 break-words">{comment.text}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSubmitComment} className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-pink-500"
                    maxLength="200"
                  />
                  <button
                    type="submit"
                    disabled={!newComment.trim()}
                    className="p-2 bg-gradient-to-r from-pink-500 to-purple-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:from-pink-600 hover:to-purple-600 transition"
                  >
                    <Send size={16} className="text-white" />
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default VideoCard
