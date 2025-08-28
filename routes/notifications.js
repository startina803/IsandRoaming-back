import { Router } from 'express'
import * as auth from '../middlewares/auth.js'
import {
  getMyNotifications,
  markAsRead,
  remove,
  getUnreadCount,
} from '../controllers/notifications.js'

const router = Router()

// ⭐️ 新增：取得未讀通知數量的路由
// 必須放在 /:id 路由之前，避免 Express 將 'unread-count' 誤判為 id
router.get('/unread-count', auth.token, getUnreadCount)

router.get('/', auth.token, getMyNotifications)
router.patch('/:id/read', auth.token, markAsRead)
router.delete('/:id', auth.token, remove)

export default router
