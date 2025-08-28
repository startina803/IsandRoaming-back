import Notification from '../models/Notification.js'
import { StatusCodes } from 'http-status-codes'

export const getMyNotifications = async (req, res) => {
  try {
    // ⭐️ 優化：使用 Promise.all 同時執行兩個查詢，更有效率
    const [rawResult, unreadCount] = await Promise.all([
      // 查詢 1：取得所有通知，並按時間倒序排列
      Notification.find({ user: req.user._id })
        .populate({
          path: 'related.id', // ⭐️ 第一層 populate：載入關聯的 Invitation 或 Application
          // ⭐️ 第二層 populate (nested)：載入 Invitation/Application 內部需要顯示的資料
          populate: [
            { path: 'from', select: 'nickname _id', strictPopulate: false },
            { path: 'to', select: 'nickname _id', strictPopulate: false },
            { path: 'applicant', select: 'nickname _id', strictPopulate: false },
            { path: 'host', select: 'nickname _id', strictPopulate: false },
            { path: 'job', model: 'Job', strictPopulate: false }, // ⭐️ 顯式指定 Job 模型以修正 ref 錯誤
            { path: 'resume', model: 'Resume', strictPopulate: false }, // ⭐️ 顯式指定 Resume 模型
          ],
        })
        .sort({ createdAt: -1 }),
      // 查詢 2：計算未讀通知的數量
      Notification.countDocuments({ user: req.user._id, read: false }),
    ])

    const result = rawResult.filter((notification) => {
      const rel = notification.related.id

      // 1. 檢查核心關聯文件 (邀請/應徵) 是否存在
      if (rel == null) {
        return false
      }
      // 2. 檢查關聯的「工作」是否存在 (最常見的懸空引用)
      if (rel.job == null) {
        return false
      }
      // 3. 檢查所有關聯的「使用者」和「履歷」是否存在
      if (notification.related.model === 'Invitation' && (rel.from == null || rel.to == null)) {
        return false
      }
      if (
        notification.related.model === 'Application' &&
        (rel.applicant == null || rel.host == null || rel.resume == null)
      ) {
        return false
      }
      return true
    })

    res.status(200).send({
      success: true,
      message: '',
      result: { list: result, unreadCount }, // ⭐️ 回傳一個包含列表和數量的物件
    })
  } catch (error) {
    console.error(error)
    res.status(500).send({ success: false, message: '伺服器錯誤' })
  }
}

// ⭐️ 新增：取得未讀通知數量
export const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      user: req.user._id,
      read: false,
    })
    res.status(StatusCodes.OK).json({ success: true, result: count })
  } catch (error) {
    console.error('Get unread notification count error:', error)
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: '伺服器內部錯誤' })
  }
}

export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
    if (!notification) {
      return res.status(404).send({ success: false, message: '找不到通知' })
    }
    // Ensure the user owns this notification
    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).send({ success: false, message: '無權限操作' })
    }
    notification.read = true
    await notification.save()
    res.status(200).send({ success: true, message: '已讀', result: notification })
  } catch (error) {
    console.error(error)
    if (error.name === 'ValidationError') {
      return res.status(400).send({ success: false, message: error.message })
    }
    res.status(500).send({ success: false, message: '伺服器錯誤' })
  }
}

export const remove = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    })
    if (!notification) {
      return res.status(404).send({ success: false, message: '找不到通知或無權限刪除' })
    }
    res.status(200).send({ success: true, message: '通知已刪除' })
  } catch (error) {
    console.error(error)
    res.status(500).send({ success: false, message: '伺服器錯誤' })
  }
}
