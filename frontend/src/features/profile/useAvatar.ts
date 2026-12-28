import { useCallback, useState } from 'react'
import { deleteAvatar as deleteAvatarRequest, uploadAvatar as uploadAvatarRequest } from '../../api/profile'

export function useAvatar() {
  const [isUploading, setIsUploading] = useState(false)

  const upload = useCallback(async (file: File) => {
    setIsUploading(true)

    try {
      return await uploadAvatarRequest(file)
    } finally {
      setIsUploading(false)
    }
  }, [])

  const remove = useCallback(async () => {
    setIsUploading(true)

    try {
      await deleteAvatarRequest()
    } finally {
      setIsUploading(false)
    }
  }, [])

  return { uploadAvatar: upload, deleteAvatar: remove, isUploading }
}
