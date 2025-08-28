import { Router } from 'express'
import * as auth from '../middlewares/auth.js'
import { create, getById, updateStatus } from '../controllers/invitations.js'

const router = Router()

// Assuming only hosts can invite. The `auth.admin` middleware probably checks for role 'host'.
router.post('/', auth.token, auth.admin, create)

// 背包客根據 ID 取得邀請
router.get('/:id', auth.token, getById)

// 背包客更新邀請狀態 (接受/拒絕)
router.patch('/:id/status', auth.token, updateStatus)

export default router
