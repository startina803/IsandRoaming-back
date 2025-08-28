//back/controllers/job.js
import Job from '../models/Job.js'
import { StatusCodes } from 'http-status-codes'
import validator from 'validator'

// 輔助函式：解析 Job 數據
const parseJobData = (body, files) => {
  const photos = files && files.length > 0 ? files.map((file) => file.path) : []

  const ensureString = (value) => {
    if (Array.isArray(value)) return value.join('\n') // 陣列 → 字串
    if (value === null || value === undefined) return '' // null/undefined → 空字串
    return String(value) // 其他 → 字串
  }

  return {
    title: ensureString(body.title),
    location: ensureString(body.location),
    detailedLocation: ensureString(body.detailedLocation),
    workPeriod: ensureString(body.workPeriod),
    requiredPeopleCount: ensureString(body.requiredPeopleCount),
    workContent: ensureString(body.workContent),
    helperBenefits: ensureString(body.helperBenefits),
    notes: ensureString(body.notes),
    socialLink: ensureString(body.socialLink),
    status: body.status || 'closed', // 預設值與前端一致
    photos: photos.length > 0 ? photos : undefined, // 如果無新照片，設為 undefined
  }
}

// 建立工作機會
export const create = async (req, res) => {
  console.log('當前登入使用者:', req.user)
  console.log('當前使用者 ID:', req.user._id)
  console.log('Uploaded files:', req.files) // 檢查上傳檔案
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '請至少上傳一張旅宿照片',
      })
    }

    const jobData = parseJobData(req.body, req.files)
    const job = await Job.create({ ...jobData, hostId: req.user._id })

    res.status(StatusCodes.CREATED).json({
      success: true,
      message: '工作機會建立成功',
      result: job,
    })
  } catch (error) {
    console.error('Create job error:', error)
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message)
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: messages.join(', '),
      })
    }
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 取得所有工作機會 (僅限自己的)
export const getAll = async (req, res) => {
  try {
    const jobs = await Job.find({ hostId: req.user._id })
    res.status(StatusCodes.OK).json({
      success: true,
      message: '工作機會列表取得成功',
      result: jobs,
    })
  } catch (error) {
    console.error('Get all jobs error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 取得指定 ID 工作機會
export const getById = async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, hostId: req.user._id })
    if (!job) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到工作機會',
      })
    }
    res.status(StatusCodes.OK).json({
      success: true,
      message: '工作機會取得成功',
      result: job,
    })
  } catch (error) {
    console.error('Get job by ID error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 公開取得所有開放中的工作 (可依地區篩選)
export const getPublicAll = async (req, res) => {
  try {
    const query = { status: 'open' }
    if (req.query.location) {
      // 使用正規表示式進行不分大小寫的模糊搜尋
      query.location = new RegExp(req.query.location, 'i')
    }

    const jobs = await Job.find(query)
    res.status(StatusCodes.OK).json({
      success: true,
      message: '成功取得所有開放工作',
      result: jobs,
    })
  } catch (error) {
    console.error('Get all public jobs error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// ⭐️ 新增：公開取得指定 ID 工作機會
export const getPublicById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
    if (!job || job.status !== 'open') {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到工作機會或此工作未開放',
      })
    }
    res.status(StatusCodes.OK).json({
      success: true,
      message: '工作機會取得成功',
      result: job,
    })
  } catch (error) {
    console.error('Get public job by ID error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 更新工作機會
export const update = async (req, res) => {
  try {
    // 檢查 ID 格式
    if (!validator.isMongoId(req.params.id)) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '無效的工作 ID',
      })
    }

    // 如果有上傳新圖片，Multer 會將圖片放到 req.files
    const jobData = parseJobData(req.body, req.files)

    // 只能更新自己發布的工作
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, hostId: req.user._id }, // ✅ 這裡修正
      { ...jobData },
      { new: true, runValidators: true },
    )

    if (!job) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到此工作的資料（可能不是你的工作或 ID 錯誤）',
      })
    }

    res.status(StatusCodes.OK).json({
      success: true,
      message: '工作更新成功',
      result: job,
    })
  } catch (error) {
    console.error('Update job error:', error)
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message)
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: messages.join(', '),
      })
    }
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 刪除工作機會
export const remove = async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({ _id: req.params.id, hostId: req.user._id })
    if (!job) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到工作機會',
      })
    }
    res.status(StatusCodes.OK).json({
      success: true,
      message: '工作機會已成功刪除',
    })
  } catch (error) {
    console.error('Remove job error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}
