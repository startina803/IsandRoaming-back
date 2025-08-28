import { Router } from 'express'
import * as auth from '../middlewares/auth.js'
import { create, getById, updateStatus } from '../controllers/applications.js'

const router = Router()

// Backpackers apply for a job
router.post('/', auth.token, create)
router.get('/:id', auth.token, getById)
router.patch('/:id/status', auth.token, updateStatus)

export default router
