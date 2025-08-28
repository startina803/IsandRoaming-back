// back/middlewares/upload.js
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { CloudinaryStorage } from 'multer-storage-cloudinary'

// 設定 cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

// 上傳設定
const upload = multer({
  storage: new CloudinaryStorage({
    cloudinary,
  }),
  fileFilter(req, file, callback) {
    if (file.mimetype.startsWith('image/')) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg']
      if (allowedTypes.includes(file.mimetype)) {
        callback(null, true)
      } else {
        // 如果檔案類型不符，傳遞一個錯誤
        callback(new Error('檔案類型不正確，只允許上傳 JPEG 或 PNG 格式的圖片'))
      }
    } else {
      callback(new Error('檔案類型不正確，只允許上傳圖片'))
    }
  },
  limits: {
    fileSize: 1024 * 1024, // 限制單一檔案大小為 1MB
  },
})

// ⭐ 最終修正：只匯出 multer 實例
// 這樣在路由中，我們就可以使用 upload.array() 或 upload.single() 來處理檔案
export default upload
