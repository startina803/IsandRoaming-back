// back/routes/job.js
import { Router } from 'express'
import mongoose from 'mongoose'
import Job from '../models/Job.js'
import {
  create,
  update,
  getPublicAll,
  getPublicById,
  getAll,
  getById,
  remove,
} from '../controllers/job.js'
import * as auth from '../middlewares/auth.js'
import upload from '../middlewares/upload.js'

const router = Router()

// @route  POST /jobs
// @desc 新增一個工作機會
// @access Private (host only)
router.post('/', auth.token, auth.admin, upload.array('images', 5), create)

// @route PATCH /jobs/:id
// @desc 編輯指定工作機會
// @access Private (host only, owner only)
router.patch('/:id', auth.token, auth.admin, upload.array('images', 5), update)

// @route DELETE /jobs/:id
// @desc 刪除一個工作機會
// @access Private (host only, owner only)
router.delete('/:id', auth.token, auth.admin, remove)

// --- GET 路由，最精確的放最前面 ---

// @route  GET /jobs/my
// @desc   取得自己發布的所有工作
// @access Private (host only)
router.get('/my', auth.token, auth.admin, getAll)

// @route  GET /jobs/public/:id
// @desc   公開取得單一工作機會的詳細資訊
// @access Public
router.get('/public/:id', getPublicById)

// @route  GET /jobs/:id
// @desc   取得自己發布的單一工作 (供編輯使用)
// @access Private (host only)
router.get('/:id', auth.token, auth.admin, getById)

// @route  GET /jobs
// @desc   公開取得所有工作機會
// @access Public
// ⭐️ 這是給訪客查看列表用的路由，應放在最後
router.get('/', getPublicAll)

export default router
