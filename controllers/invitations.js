import Invitation from '../models/Invitation.js'
import Notification from '../models/Notification.js'
import User from '../models/User.js'
import { StatusCodes } from 'http-status-codes'

export const create = async (req, res) => {
  try {
    // to: backpacker's user id
    // from: host's user id (from jwt)
    // job: job id
    const { to, job, message } = req.body
    const from = req.user._id

    // Optional: Check if an invitation already exists for this job
    const existingInvitation = await Invitation.findOne({ from, to, job })
    if (existingInvitation) {
      return res
        .status(StatusCodes.CONFLICT)
        .json({ success: false, message: '您已經邀請過這位小幫手應徵此工作' })
    }

    const newInvitation = await Invitation.create({
      from,
      to,
      job,
      message,
      status: 'pending',
    })

    // Get the host's nickname to use in the notification
    const host = await User.findById(from, 'nickname').lean()
    if (host) {
      // Create a notification for the backpacker
      await Notification.create({
        user: to, // The backpacker's ID
        type: 'invitation',
        content: `「${host.nickname}」邀請您來換宿！`,
        related: {
          model: 'Invitation', // The Model name for Invitation model
          id: newInvitation._id,
        },
      })
    }

    res.status(StatusCodes.CREATED).json({ success: true, message: '邀請已成功送出' })
  } catch (error) {
    console.error('Create invitation error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器錯誤' })
  }
}

export const getById = async (req, res) => {
  try {
    const invitation = await Invitation.findById(req.params.id)
      .populate('from', 'nickname') // 取得旅宿業者暱稱
      .populate('job') // 取得完整工作資訊
      .lean()

    if (!invitation) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: '找不到邀請' })
    }

    // 確保請求者是邀請的接收人
    if (invitation.to.toString() !== req.user._id.toString()) {
      return res.status(StatusCodes.FORBIDDEN).json({ success: false, message: '無權限查看此邀請' })
    }

    res.status(StatusCodes.OK).json({ success: true, result: invitation })
  } catch (error) {
    console.error('Get invitation by ID error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器錯誤' })
  }
}

export const updateStatus = async (req, res) => {
  try {
    const { status, replyMessage } = req.body
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: '無效的狀態' })
    }

    const invitation = await Invitation.findById(req.params.id).populate('to', 'nickname')

    if (!invitation) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: '找不到邀請' })
    }

    // 確保更新者是邀請的接收人
    if (invitation.to._id.toString() !== req.user._id.toString()) {
      return res.status(StatusCodes.FORBIDDEN).json({ success: false, message: '無權限操作' })
    }

    if (invitation.status !== 'pending') {
      return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: '邀請已被處理' })
    }

    invitation.status = status
    await invitation.save()

    // 通知旅宿業者
    await Notification.create({
      user: invitation.from, // 旅宿業者的 ID
      type: 'application_status', // 重用此類型
      content: `「${invitation.to.nickname}」已${status === 'accepted' ? '接受' : '拒絕'}了您的換宿邀請。${replyMessage ? ` 回覆：「${replyMessage}」` : ''}`,
      related: {
        model: 'Invitation',
        id: invitation._id
      }
    })

    res.status(StatusCodes.OK).json({ success: true, message: `邀請已${status === 'accepted' ? '接受' : '拒絕'}` })
  } catch (error) {
    console.error('Update invitation status error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器錯誤' })
  }
}
