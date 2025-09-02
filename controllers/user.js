import User from '../models/User.js'
import { StatusCodes } from 'http-status-codes'
import jwt from 'jsonwebtoken'
import Resume from '../models/Resume.js'
// import validator from 'validator'

export const create = async (req, res) => {
  try {
    // ⭐️ 修正：從 req.body 解構需要的欄位
    const { account, email, password, nickname, role } = req.body

    // ⭐️ 新增：根據傳入的 role，對應到 model 需要的 identity (中文)
    let identity = ''
    if (role === 'seeker') {
      identity = '打工換宿者'
    } else if (role === 'host') {
      identity = '旅宿業者'
    } else {
      // 如果傳入的 role 不合法，直接回傳錯誤
      return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: '無效的身分' })
    }

    await User.create({
      account,
      email,
      password,
      nickname, // 傳入 nickname
      identity, // 傳入轉換後的 identity
      role, // 直接傳入 role
    })
    res.status(StatusCodes.CREATED).json({
      success: true,
      message: '註冊成功',
    })
  } catch (error) {
    console.log('controllers/user.js create')
    console.error(error)
    if (error.name === 'ValidationError') {
      const key = Object.keys(error.errors)[0]
      res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: error.errors[key].message,
      })
    } else if (error.name === 'MongoServerError' && error.code === 11000) {
      res.status(StatusCodes.CONFLICT).json({
        success: false,
        message: '使用者已存在',
      })
    } else {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: '伺服器內部錯誤',
      })
    }
  }
}

export const login = async (req, res) => {
  try {
    // https://github.com/auth0/node-jsonwebtoken?tab=readme-ov-file#jwtsignpayload-secretorprivatekey-options-callback
    const token = jwt.sign({ _id: req.user._id }, process.env.JWT_SECRET, { expiresIn: '7 days' })
    req.user.tokens.push(token)
    await req.user.save()
    res.status(StatusCodes.OK).json({
      success: true,
      message: '登入成功',
      user: {
        account: req.user.account,
        nickname: req.user.nickname, // 新增暱稱
        identity: req.user.identity, // 新增身分
        role: req.user.role,
        token,
        notificationCount: req.user.notificationCount || 0,
      },
    })
  } catch (error) {
    console.log('controllers/user.js login')
    console.error(error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: '伺服器內部錯誤',
    })
  }
}

export const getPublicBackpackers = async (req, res) => {
  try {
    // 基礎查詢條件：公開的履歷
    const query = {
      isPublic: true
    }

    // 如果有地區查詢參數，加入篩選條件
    // 假設地點儲存在 Resume 模型的 preferences.locations 欄位中
    if (req.query.location) {
      query['preferences.location'] = req.query.location
    }

    // 查詢履歷，並填充其擁有者的資訊
    const resumes = await Resume.find(query).populate({
      path: 'user',
      select: 'nickname role', // 從 User 模型中選取 nickname 和 role
      match: { role: 'seeker' } // 只選擇角色為 'seeker' (打工換宿者) 的使用者
    })

    // 過濾掉使用者不符或不存在的履歷 (例如該履歷的擁有者是 host)
    const backpackerResumes = resumes.filter(resume => resume.user)

    // 將資料重塑為前端卡片需要的格式
    const result = backpackerResumes.map(resume => ({
      _id: resume.user._id, // 使用者的 ID，用於前端路由
      name: resume.user.nickname,
      photos: resume.photos, // 履歷中的照片
      desiredLocations: resume.preferences?.location || [], // 履歷中的期望地點
      bio: resume.motivation // 使用 motivation 作為簡介
    }))

    res.status(StatusCodes.OK).json({
      success: true,
      message: '成功取得背包客列表',
      result
    })
  } catch (error) {
    console.error('Get public backpackers error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message || '伺服器內部錯誤'
    })
  }
}

export const profile = async (req, res) => {
  try {
    console.log('--- [PROFILE] Start ---');
    const userId = req.user._id;
    console.log(`[PROFILE] Fetching profile for user ID: ${userId}`);

    const userProfile = {
      account: req.user.account,
      nickname: req.user.nickname,
      identity: req.user.identity,
      role: req.user.role,
      notificationCount: req.user.notificationCount || 0,
    };

    const resumes = await Resume.find({ user: userId }).select('_id').lean();
    console.log(`[PROFILE] Found resumes for user ${userId}:`, JSON.stringify(resumes, null, 2));

    const resumeIds = resumes.map(r => r._id);
    userProfile.resumes = resumeIds;
    console.log(`[PROFILE] Returning resume IDs:`, JSON.stringify(resumeIds, null, 2));

    console.log('--- [PROFILE] End ---');
    res.status(StatusCodes.OK).json({
      success: true,
      user: userProfile,
    });
  } catch (error) {
    console.error('[PROFILE] Error:', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: '取得個人資料失敗',
    });
  }
}

export const refresh = async (req, res) => {
  try {
    const i = req.user.tokens.indexOf(req.token)
    const token = jwt.sign({ _id: req.user._id }, process.env.JWT_SECRET, { expiresIn: '7 days' })
    req.user.tokens[i] = token
    await req.user.save()
    res.status(StatusCodes.OK).json({
      success: true,
      message: '',
      token,
      notificationCount: req.user.notificationCount || 0, // 確保包含通知數
    })
  } catch (error) {
    console.log('controllers/user.js refresh')
    console.error(error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: '伺服器內部錯誤',
    })
  }
}

export const logout = async (req, res) => {
  try {
    // 從 tokens 中移除當前的 token
    console.log(req.user)
    req.user.tokens = req.user.tokens.filter((token) => token !== req.token)
    await req.user.save()
    res.status(StatusCodes.OK).json({
      success: true,
      message: '登出成功',
    })
  } catch (error) {
    console.log('controllers/user.js logout')
    console.error(error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: '伺服器內部錯誤',
    })
  }
}
