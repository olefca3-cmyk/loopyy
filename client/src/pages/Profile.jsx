import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import VideoCard from '../components/VideoCard'
import { useAuth } from '../context/AuthContext'
import { Edit2, User as UserIcon, UserPlus, UserCheck } from 'lucide-react'

const Profile = () => {
  const { id } = useParams()
  const { user: currentUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isOwnProfile, setIsOwnProfile] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)

  useEffect(() => {
    fetchProfile()
    if (currentUser && !isOwnProfile) {
      checkFollowing()
    }
  }, [id, currentUser])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`/api/users/${id}`)
      setProfile(response.data)
      setIsOwnProfile(currentUser?.id === parseInt(id))
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkFollowing = async () => {
    try {
      const response = await axios.get(`/api/users/${id}/following`)
      setIsFollowing(response.data.following)
    } catch (error) {
      console.error('Error checking follow status:', error)
    }
  }

  const handleFollow = async () => {
    try {
      setFollowLoading(true)
      const response = await axios.post(`/api/users/${id}/follow`)
      setIsFollowing(response.data.following)
      // Update follower count
      setProfile(prev => ({
        ...prev,
        followers_count: response.data.following ? prev.followers_count + 1 : prev.followers_count - 1
      }))
    } catch (error) {
      console.error('Error following/unfollowing:', error)
    } finally {
      setFollowLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="pt-20 flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pink-500"></div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="pt-20 text-center py-20 text-gray-500">
        <p className="text-xl">User not found</p>
      </div>
    )
  }

  return (
    <div className="pt-20 pb-8 px-4 max-w-4xl mx-auto">
      {/* Profile Header */}
      <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800 mb-6">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-4xl font-bold">
            {profile.username?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold">{profile.username}</h1>
              {isOwnProfile && (
                <button className="p-2 hover:bg-gray-800 rounded-full transition">
                  <Edit2 size={18} className="text-gray-400" />
                </button>
              )}
              {!isOwnProfile && currentUser && (
                <button
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full font-semibold transition ${
                    isFollowing
                      ? 'bg-gray-700 hover:bg-gray-600 text-white'
                      : 'bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white'
                  }`}
                >
                  {followLoading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                  ) : isFollowing ? (
                    <>
                      <UserCheck size={16} />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} />
                      Follow
                    </>
                  )}
                </button>
              )}
            </div>
            {profile.bio && (
              <p className="text-gray-400 mb-4">{profile.bio}</p>
            )}
            <div className="flex gap-6 text-sm">
              <div>
                <span className="font-bold text-white">{profile.videos_count || 0}</span>
                <span className="text-gray-400 ml-1">loops</span>
              </div>
              <div>
                <span className="font-bold text-white">{profile.followers_count || 0}</span>
                <span className="text-gray-400 ml-1">followers</span>
              </div>
              <div>
                <span className="font-bold text-white">{profile.following_count || 0}</span>
                <span className="text-gray-400 ml-1">following</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Videos Grid */}
      <div>
        <h2 className="text-xl font-bold mb-4">Loops</h2>
        {profile.videos && profile.videos.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {profile.videos.map(video => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-gray-500 bg-gray-900 rounded-2xl border border-gray-800">
            <UserIcon size={48} className="mx-auto mb-4 text-gray-600" />
            <p className="text-lg mb-2">No loops yet</p>
            <p className="text-sm">When this user uploads loops, they'll appear here</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Profile
