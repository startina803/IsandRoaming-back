import { Router } from 'express'
import * as post from '../controllers/post.js'
import * as auth from '../middlewares/auth.js'

const router = Router()

router.post('/', auth.token, post.create)
router.get('/', auth.token, post.getAll)
router.get('/:id', auth.token, post.getById)
router.patch('/:id', auth.token, post.update)
router.delete('/:id', auth.token, post.remove)
router.get('/location', auth.token, post.getByLocation) // 新增根據地區查詢路由

export default router
