//back/routes/resume.js
import express from 'express'
import { body } from 'express-validator'
import {
  create,
  getMyResume,
  update,
  getAll,
  getPublicByUserId,
  getPublicById,
} from '../controllers/resume.js'
import * as auth from '../middlewares/auth.js'
import upload from '../middlewares/upload.js'

const router = express.Router()

// 建立履歷
router.post(
  '/',
  auth.token,
  upload.array('images', 5),
  [
    body('basicInfo').not().isEmpty().withMessage('基本資訊是必填的'),
    body('education').not().isEmpty().withMessage('學歷是必填的'),
    body('preferences').not().isEmpty().withMessage('期望是必填的'),
    body('hostelType').isArray().not().isEmpty().withMessage('換宿類型至少選擇一種'),
    body('expectedBenefits').isArray().not().isEmpty().withMessage('期望待遇至少選擇一種'),
    body('motivation').not().isEmpty().withMessage('換宿動機是必填的'),
    // ⭐️ 修正：由於 multipart/form-data 會將布林值轉為字串 'true' 或 'false'
    // 因此改用 isIn 來驗證，確保傳入的是這兩個字串之一
    body('isPublic').isIn(['true', 'false']).withMessage('是否公開履歷的格式不正確'),
  ],
  create,
)

// 更新履歷
router.patch(
  '/:id',
  auth.token,
  upload.array('images', 5),
  [
    body('basicInfo').not().isEmpty().withMessage('基本資訊是必填的'),
    body('education').not().isEmpty().withMessage('學歷是必填的'),
    body('preferences').not().isEmpty().withMessage('期望是必填的'),
    body('hostelType').isArray().not().isEmpty().withMessage('換宿類型至少選擇一種'),
    body('expectedBenefits').isArray().not().isEmpty().withMessage('期望待遇至少選擇一種'),
    body('motivation').not().isEmpty().withMessage('換宿動機是必填的'),
    // ⭐️ 修正：同樣修正更新路由的驗證
    body('isPublic').isIn(['true', 'false']).withMessage('是否公開履歷的格式不正確'),
  ],
  update,
)

// --- 私有路由 (需要驗證) ---

// 取得自己的履歷
router.get('/my', auth.token, getMyResume)

// --- 公開路由 (不需驗證) ---

// ⭐️ 注意路由順序：將較具體的路由放在前面，避免匹配錯誤

// 公開取得指定「使用者」的履歷 (給雇主點擊背包客後查看)
router.get('/public/user/:userId', getPublicByUserId)

// 公開取得指定「履歷」的詳細資訊 (模仿 job 的 /public/:id 模式)
router.get('/public/:id', getPublicById)

// 取得所有公開履歷
router.get('/', getAll)

export default router
