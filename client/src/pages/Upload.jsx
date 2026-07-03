import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Upload as UploadIcon, X, Film } from 'lucide-react'

const Upload = () => {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)
  const navigate = useNavigate()

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      if (selectedFile.size > 50 * 1024 * 1024) {
        setError('File size must be less than 50MB')
        return
      }
      setFile(selectedFile)
      setPreview(URL.createObjectURL(selectedFile))
      setError('')
    }
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) {
      setError('Please select a video file')
      return
    }

    setUploading(true)
    setError('')

    const formData = new FormData()
    formData.append('video', file)
    formData.append('caption', caption)

    try {
      await axios.post('/api/videos/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      navigate('/')
    } catch (error) {
      setError(error.response?.data?.message || 'Error uploading video')
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    setPreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="pt-20 pb-8 px-4 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
        Upload a Loop
      </h1>

      <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
        {!preview ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-700 rounded-xl p-12 text-center cursor-pointer hover:border-pink-500 hover:bg-gray-800/50 transition"
          >
            <Film size={48} className="mx-auto mb-4 text-gray-500" />
            <p className="text-gray-400 mb-2">Click to select a video</p>
            <p className="text-gray-600 text-sm">MP4, MOV, AVI, WebM (max 7 seconds, 50MB)</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        ) : (
          <div className="mb-4">
            <div className="relative aspect-[9/16] bg-black rounded-xl overflow-hidden mb-4">
              <video src={preview} className="w-full h-full object-cover" controls />
              <button
                onClick={handleRemoveFile}
                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 rounded-full p-2 transition"
              >
                <X size={20} className="text-white" />
              </button>
            </div>
            <p className="text-sm text-gray-400">{file.name}</p>
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Caption (optional)
            </label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="What's this loop about?"
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-pink-500 transition resize-none"
              rows="3"
              maxLength="150"
            />
            <p className="text-xs text-gray-500 mt-1">{caption.length}/150</p>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 rounded-lg px-4 py-3 text-red-500 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!file || uploading}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                Uploading...
              </>
            ) : (
              <>
                <UploadIcon size={20} />
                Upload Loop
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Upload
