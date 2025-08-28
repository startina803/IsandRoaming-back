import { Router } from 'express'
import * as user from '../controllers/user.js'
import * as auth from '../middlewares/auth.js'

const router = Router()

router.post('/', user.create)
router.post('/login', auth.login, user.login)
router.get('/profile', auth.token, user.profile)
router.patch('/refresh', auth.token, user.refresh)

// @route  GET /users/public-backpackers
// @desc   公開取得所有背包客的個人檔案 (可依地區篩選)
// @access Public
router.get('/public-backpackers', user.getPublicBackpackers)

export default router
