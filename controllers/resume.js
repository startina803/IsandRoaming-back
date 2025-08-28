//back/controllers/resume.js
import Resume from '../models/Resume.js'
import User from '../models/User.js' // ⭐️ 新增：為了使用 aggregation，需要引入 User 模型
import { StatusCodes } from 'http-status-codes'
import validator from 'validator'

// 輔助函式：用來將 req.body 中的 JSON 字串轉換為物件
const parseResumeData = (body, files) => {
  const photos = files && files.length > 0 ? files.map((file) => file.path) : []
  return {
    basicInfo: JSON.parse(body.basicInfo),
    education: body.education,
    licenses: JSON.parse(body.licenses),
    languages: JSON.parse(body.languages),
    experience: body.experience,
    preferences: JSON.parse(body.preferences),
    hostelType: JSON.parse(body.hostelType),
    expectedBenefits: JSON.parse(body.expectedBenefits),
    interests: JSON.parse(body.interests),
    personality: JSON.parse(body.personality),
    motivation: body.motivation,
    socialLink: body.socialLink, // <-- 修正變數名稱並移除 JSON.parse
    isPublic: body.isPublic === 'true', // 將字串 'true' 轉換為布林值 true
    photos: photos.length > 0 ? photos : undefined, // 如果沒有新圖片，則設為 undefined
  }
}

// 建立履歷
export const create = async (req, res) => {
  console.log('當前登入使用者:', req.user) // <-- 加入這一行
  console.log('當前使用者 ID:', req.user._id)
  try {
    // 檢查是否有上傳檔案
    if (!req.files || req.files.length === 0) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '請至少上傳一張個人照片',
      })
    }

    const resumeData = parseResumeData(req.body, req.files) // ⬅️ 修正點：在建立履歷時，將登入者的 _id 綁定到履歷上
    const resume = await Resume.create({ ...resumeData, user: req.user._id })

    res.status(StatusCodes.CREATED).json({
      success: true,
      message: '履歷建立成功',
      result: resume,
    })
  } catch (error) {
    console.error('Create resume error:', error)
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

// 取得所有公開履歷
export const getAll = async (req, res) => {
  // ⭐️ 核心修改：
  // 採用與「載入應徵者」相似的「以使用者為中心」的邏輯。
  // 這樣可以根本性地解決履歷與使用者資料對不上的問題，並且回傳的資料結構更適合「尋找小幫手」頁面。
  try {
    const usersWithResumes = await User.aggregate([
      // 第 1 步：只尋找「背包客」角色的使用者
      {
        $match: { role: 'backpacker' }
      },
      // 第 2 步：使用 $lookup 將履歷資料合併進來
      {
        $lookup: {
          from: 'resumes', // MongoDB 中 resumes collection 的名稱
          localField: '_id', // User collection 的 _id
          foreignField: 'user', // Resume collection 中關聯 user 的欄位
          as: 'resumeInfo' // 合併後的資料暫存名稱
        }
      },
      // 第 3 步：$lookup 會回傳一個陣列，使用 $unwind 將其展開成單一物件
      {
        $unwind: '$resumeInfo'
      },
      // 第 4 步：只留下那些「履歷是公開」的使用者
      {
        $match: { 'resumeInfo.isPublic': true }
      },
      // 第 5 步：整理要回傳給前端的資料，避免傳送過多不必要的資訊
      {
        $project: {
          // User 的資訊
          _id: 1,
          account: 1,
          nickname: 1,
          // 履歷的資訊 (放在 resumeInfo 物件中)
          resumeInfo: '$resumeInfo'
        }
      }
    ])

    res.status(StatusCodes.OK).json({
      success: true,
      message: '公開履歷列表取得成功',
      result: usersWithResumes,
    })
  } catch (error) {
    console.error('Get all resumes error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 取得指定 ID 履歷
export const getById = async (req, res) => {
  try {
    // 檢查 ID 格式
    if (!validator.isMongoId(req.params.id)) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '無效的履歷 ID',
      })
    } // ⬅️ 修正點：增加 isPublic 檢查，並使用 populate 取得帳號資訊

    const resume = await Resume.findOne({
      _id: req.params.id,
      isPublic: true, // 確保只有公開的履歷才能被外部存取
    }).populate('user', 'account')

    if (!resume) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到履歷',
      })
    }

    res.status(StatusCodes.OK).json({
      success: true,
      message: '履歷取得成功',
      result: resume,
    })
  } catch (error) {
    console.error('Get resume by ID error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 更新履歷
export const update = async (req, res) => {
  try {
    // 檢查 ID 格式
    if (!validator.isMongoId(req.params.id)) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '無效的履歷 ID',
      })
    } // 如果有上傳新圖片，Multer 會將圖片放到 req.files

    const resumeData = parseResumeData(req.body, req.files) // ⬅️ 修正點：確保只有履歷擁有者能更新自己的履歷

    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { ...resumeData },
      { new: true, runValidators: true },
    )

    if (!resume) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到履歷',
      })
    }

    res.status(StatusCodes.OK).json({
      success: true,
      message: '履歷更新成功',
      result: resume,
    })
  } catch (error) {
    console.error('Update resume error:', error)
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

// 刪除履歷
export const remove = async (req, res) => {
  try {
    // 檢查 ID 格式
    if (!validator.isMongoId(req.params.id)) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '無效的履歷 ID',
      })
    } // ⬅️ 修正點：確保只有履歷擁有者能刪除自己的履歷

    const resume = await Resume.findOneAndDelete({ _id: req.params.id, user: req.user._id })
    if (!resume) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到履歷',
      })
    }

    res.status(StatusCodes.OK).json({
      success: true,
      message: '履歷已成功刪除',
    })
  } catch (error) {
    console.error('Remove resume error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤',
    })
  }
}

// 取得自己的履歷
export const getMyResume = async (req, res) => {
  try {
    // req.user._id 是從 token middleware 來的
    const resume = await Resume.findOne({ user: req.user._id }).populate('user', 'account')

    if (!resume) {
      // 這裡回傳 404 是正常的，因為使用者可能還沒建立履歷
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到您的履歷',
        result: null // 明確回傳 null，讓前端好判斷
      })
    }

    res.status(StatusCodes.OK).json({
      success: true,
      message: '履歷取得成功',
      result: resume
    })
  } catch (error) {
    console.error('Get my resume error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器內部錯誤' })
  }
}

// 新增：公開取得指定「使用者」的履歷
export const getPublicByUserId = async (req, res) => {
  try {
    const id = req.params.userId // The ID from the URL can be either a userId or a resumeId
    if (!validator.isMongoId(id)) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '無效的 ID 格式',
      })
    }

    // ⭐️ 智慧查詢：
    // 1. 優先假設傳入的是 User ID，這是最常見的情況 (例如從「尋找小幫手」頁面點擊)。
    let resume = await Resume.findOne({
      user: id,
      isPublic: true,
    }).populate('user', 'account nickname') // 填充使用者資訊

    // 2. 如果用 User ID 找不到，則嘗試用 Resume ID 查詢。
    //    這可以處理像「通知」頁面可能傳入 Resume ID 的情況，讓 API 更具彈性。
    if (!resume) {
      resume = await Resume.findOne({
        _id: id,
        isPublic: true,
      }).populate('user', 'account nickname')
    }

    if (!resume) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到對應的履歷，或履歷未公開',
      })
    }

    res.status(StatusCodes.OK).json({ success: true, message: '成功取得履歷', result: resume })
  } catch (error) {
    console.error('Get public resume by user/resume ID error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器內部錯誤' })
  }
}

// 新增：公開取得指定「履歷」
export const getPublicById = async (req, res) => {
  try {
    if (!validator.isMongoId(req.params.id)) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: '無效的履歷 ID',
      })
    }

    const resume = await Resume.findOne({
      _id: req.params.id,
      isPublic: true,
    }).populate('user', 'account nickname') // Populate user info for display

    if (!resume) {
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: '找不到履歷或履歷未公開',
      })
    }

    res.status(StatusCodes.OK).json({ success: true, message: '', result: resume })
  } catch (error) {
    console.error('Get public resume by ID error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器內部錯誤' })
  }
}
