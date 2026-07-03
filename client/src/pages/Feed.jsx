import { useEffect, useState, useRef, useCallback } from 'react'
import axios from 'axios'
import VideoCard from '../components/VideoCard'
import { Flame, Clock } from 'lucide-react'

const Feed = () => {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(0)
  const [activeTab, setActiveTab] = useState('recent')
  const observer = useRef()

  useEffect(() => {
    setVideos([])
    setPage(0)
    setHasMore(true)
    fetchVideos(0, true)
  }, [activeTab])

  const fetchVideos = async (pageNum = page, reset = false) => {
    try {
      if (reset) setLoading(true)
      const limit = 10
      const offset = pageNum * limit
      const endpoint = activeTab === 'trending' ? '/api/feed/trending' : '/api/feed'
      const response = await axios.get(`${endpoint}?offset=${offset}&limit=${limit}`)
      
      if (reset) {
        setVideos(response.data)
      } else {
        setVideos(prev => [...prev, ...response.data])
      }
      
      setHasMore(response.data.length === limit)
      setPage(pageNum)
    } catch (error) {
      console.error('Error fetching videos:', error)
    } finally {
      setLoading(false)
    }
  }

  const lastVideoElementRef = useCallback(node => {
    if (loading) return
    if (observer.current) observer.current.disconnect()
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        fetchVideos(page + 1)
      }
    })
    
    if (node) observer.current.observe(node)
  }, [loading, hasMore, page])

  return (
    <div className="pt-20 pb-8 px-4 max-w-6xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => setActiveTab('recent')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition ${
            activeTab === 'recent' 
              ? 'bg-white text-black' 
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <Clock size={18} />
          Recent
        </button>
        <button
          onClick={() => setActiveTab('trending')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition ${
            activeTab === 'trending' 
              ? 'bg-white text-black' 
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          <Flame size={18} />
          Trending
        </button>
      </div>

      {loading && videos.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pink-500"></div>
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <p className="text-xl mb-2">No videos yet</p>
          <p>Be the first to upload a loop!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {videos.map((video, index) => {
            if (index === videos.length - 1) {
              return (
                <div ref={lastVideoElementRef} key={video.id}>
                  <VideoCard video={video} onLike={() => fetchVideos(page, true)} />
                </div>
              )
            }
            return <VideoCard key={video.id} video={video} onLike={() => fetchVideos(page, true)} />
          })}
        </div>
      )}

      {loading && videos.length > 0 && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-pink-500"></div>
        </div>
      )}

      {!hasMore && videos.length > 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>You've reached the end</p>
        </div>
      )}
    </div>
  )
}

export default Feed
