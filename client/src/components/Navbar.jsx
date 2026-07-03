import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Home, Upload, User, LogOut, MessageSquare } from 'lucide-react'

const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="fixed top-0 left-0 right-0 bg-black/80 backdrop-blur-lg border-b border-gray-800 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
          Loopy
        </Link>
        
        {user && (
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 text-gray-300 hover:text-white transition">
              <Home size={20} />
              <span className="hidden sm:inline">Feed</span>
            </Link>
            <Link to="/upload" className="flex items-center gap-2 text-gray-300 hover:text-white transition">
              <Upload size={20} />
              <span className="hidden sm:inline">Upload</span>
            </Link>
            <Link to="/messages" className="flex items-center gap-2 text-gray-300 hover:text-white transition">
              <MessageSquare size={20} />
              <span className="hidden sm:inline">Messages</span>
            </Link>
            <Link to={`/profile/${user.id}`} className="flex items-center gap-2 text-gray-300 hover:text-white transition">
              <User size={20} />
              <span className="hidden sm:inline">Profile</span>
            </Link>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 text-gray-300 hover:text-white transition"
            >
              <LogOut size={20} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar
