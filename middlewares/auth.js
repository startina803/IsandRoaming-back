// back/middlewares/auth.js
import passport from 'passport'
import { StatusCodes } from 'http-status-codes'
import jwt from 'jsonwebtoken'

/**
 * 處理使用者登入的中介軟體
 * 透過 passport.authenticate('login') 策略驗證使用者
 */
export const login = (req, res, next) => {
  // 設置 session: false，因為我們使用 JWT，不需要 session
  passport.authenticate('login', { session: false }, (error, user, info) => {
    // 驗證失敗的處理
    if (!user || error) {
      if (info?.message === 'Missing credentials') {
        return res.status(StatusCodes.BAD_REQUEST).json({
          success: false,
          message: '請提供帳號密碼',
        })
      }
      if (info) {
        return res.status(StatusCodes.BAD_REQUEST).json({
          success: false,
          message: info.message,
        })
      }
      // 伺服器內部錯誤
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: '伺服器內部錯誤',
      })
    }

    // 驗證成功，將使用者資訊附加到請求物件
    req.user = user
    next()
  })(req, res, next)
}

/**
 * 驗證 JWT Token 的中介軟體
 * 透過 passport.authenticate('jwt') 策略驗證 token
 */
export const token = (req, res, next) => {
  // 設置 session: false，並使用 callback 處理結果
  passport.authenticate('jwt', { session: false }, (error, user, info) => {
    // 如果驗證失敗，user 會是 false 或 null
    if (!user || error) {
      if (info instanceof jwt.JsonWebTokenError) {
        return res.status(StatusCodes.UNAUTHORIZED).json({
          success: false,
          message: '無效的 token',
        })
      }
      if (info) {
        return res.status(StatusCodes.UNAUTHORIZED).json({
          success: false,
          message: info.message || '無效的 token',
        })
      }
      // 處理所有其他意外錯誤
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: '伺服器內部錯誤',
      })
    }

    // 驗證成功，將使用者和 token 附加到請求物件
    req.user = user
    req.token = req.headers.authorization.split(' ')[1]
    next()
  })(req, res, next)
}

/**
 * 驗證使用者是否為管理員（host）的中介軟體
 * 必須在 `token` 中介軟體之後使用
 */
export const admin = (req, res, next) => {
  if (req.user.role !== 'host') {
    return res.status(StatusCodes.FORBIDDEN).json({
      success: false,
      message: '沒有權限存取此資源',
    })
  }
  next()
}
