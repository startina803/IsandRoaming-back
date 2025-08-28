import { Schema, model } from 'mongoose'
import bcrypt from 'bcrypt'
import Notification from './Notification.js' // 修正：引入正確的通知模型

const userSchema = new Schema(
  {
    account: {
      type: String,
      required: [true, '帳號是必填的'],
      minlength: [4, '帳號至少需要 4個字元'],
      maxlength: [20, '帳號名最多只能有 50 個字元'],
      trim: true,
      validate: {
        validator(value) {
          return /^[a-zA-Z0-9]+$/.test(value)
        },
        message: '用戶名只能包含字母和數字',
      },
    },
    email: {
      type: String,
      required: [true, '電子郵件是必填的'],
      unique: true,
      trim: true,
      validate: {
        validator(value) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        },
        message: '請輸入有效的電子郵件地址',
      },
    },
    password: {
      type: String,
      required: [true, '密碼是必填的'],
    },
    nickname: {
      type: String,
      trim: true,
      maxlength: [10, '名稱最多10個字元'],
      default: '', // 預設空字符串
      required: true, // 確保必填
    },
    identity: {
      type: String,
      enum: ['打工換宿者', '旅宿業者'], // 修正身分選項
      default: '打工換宿者', // 預設值
      required: true, // 確保必填
    },
    tokens: {
      type: [String],
      default: [], // 確保默認為空陣列
    },
    role: {
      type: String,
      enum: ['seeker', 'host'],
      default: 'seeker',
    },
    favoritesJob: {
      type: [Schema.Types.ObjectId],
      ref: 'Job',
    },
    favoritesPost: {
      type: [Schema.Types.ObjectId],
      ref: 'Posts',
    },
    resumes: [{ type: Schema.Types.ObjectId, ref: 'Resume' }],
    invitations: {
      // 修正：欄位名稱改為小寫開頭
      type: [Schema.Types.ObjectId],
      ref: 'Invitation', // 修正：關聯到 'Invitation' 模型
    },
    jobs: [{ type: Schema.Types.ObjectId, ref: 'Job' }],
    posts: [{ type: Schema.Types.ObjectId, ref: 'Posts' }],
    notifications: [{ type: Schema.Types.ObjectId, ref: 'Notification' }], // 修正：欄位名稱與關聯
    notificationCount: {
      type: Number,
      default: 0, // 預設為 0
      min: 0, // 確保非負數
    },
  },
  {
    versionKey: false,
    timestamps: true,
  },
)

// 在保存前根據 identity 設置 role 並處理其他邏輯
userSchema.pre('save', async function (next) {
  const user = this
  try {
    // 如果 identity 改變，更新 role
    if (user.isModified('identity')) {
      if (user.identity === '打工換宿者') {
        user.role = 'seeker'
      } else if (user.identity === '旅宿業者') {
        user.role = 'host'
      }
    }

    // 如果密碼欄位有修改，進行加密
    if (user.isModified('password')) {
      if (user.password.length < 4 || user.password.length > 20) {
        const error = new Error('ValidationError')
        error.errors = {
          password: new Error('ValidatorError { message: "密碼長度必須在 4 到 20 個字元之間" }'),
        }
        return next(error)
      }
      user.password = bcrypt.hashSync(user.password, 10)
    }

    // 限制有效 token 數量
    if (user.isModified('tokens') && user.tokens.length > 3) {
      user.tokens.shift()
    }

    // 動態更新 notificationCount 基於 invitationsNotifications
    if (user.isModified('notifications')) {
      // 修正：使用正確的欄位名稱
      const unreadCount = await Notification.countDocuments({
        // 修正：使用正確的模型
        _id: { $in: user.notifications }, // 修正：使用正確的欄位名稱
        read: false, // 假設有 read 字段表示是否已讀
      }).catch((err) => {
        console.error('Error counting unread notifications:', err)
        return 0
      })
      user.notificationCount = unreadCount
    }

    next()
  } catch (error) {
    console.error('Pre-save hook error:', error)
    next(error)
  }
})

export default model('User', userSchema) // 移動到檔案結尾
