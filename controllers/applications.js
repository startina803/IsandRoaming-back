import Application from '../models/Application.js'
import Job from '../models/Job.js'
import Notification from '../models/Notification.js'
import User from '../models/User.js'
import Resume from '../models/Resume.js'; // Import Resume model
import { StatusCodes } from 'http-status-codes'

export const create = async (req, res) => {
  try {
    console.log('--- [CREATE APP] Start ---');
    console.log('[CREATE APP] Request body:', JSON.stringify(req.body, null, 2));
    const { jobId, message, resumeId } = req.body
    const applicantId = req.user._id

    if (!resumeId) {
      console.error('[CREATE APP] Error: Resume ID is missing.');
      return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: '缺少履歷 ID' })
    }

    const job = await Job.findById(jobId).lean()
    if (!job) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: '找不到工作' })
    }

    const existingApplication = await Application.findOne({ applicant: applicantId, job: jobId })
    if (existingApplication) {
      return res.status(StatusCodes.CONFLICT).json({ success: false, message: '您已應徵過此工作' })
    }

    const newApplication = await Application.create({
      job: jobId,
      applicant: applicantId,
      host: job.hostId,
      resume: resumeId,
      message,
      status: 'pending',
    })
    console.log('[CREATE APP] Successfully created application:', JSON.stringify(newApplication, null, 2));

    const applicant = await User.findById(applicantId, 'nickname').lean()
    if (applicant) {
      await Notification.create({
        user: job.hostId,
        type: 'application_status',
        content: `「${applicant.nickname}」應徵了您的「${job.title}」工作`,
        related: {
          model: 'Application',
          id: newApplication._id,
        },
      })
    }

    console.log('--- [CREATE APP] End ---');
    res.status(StatusCodes.CREATED).json({ success: true, message: '應徵已成功送出' })
  } catch (error) {
    console.error('[CREATE APP] Error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器錯誤' })
  }
}

export const getById = async (req, res) => {
  try {
    console.log('--- [GET APP] Start ---');
    const applicationId = req.params.id;
    console.log(`[GET APP] Fetching application with ID: ${applicationId}`);

    const application = await Application.findById(applicationId).lean();

    if (!application) {
      console.error(`[GET APP] Error: Application with ID ${applicationId} not found.`);
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: '找不到應徵紀錄' });
    }
    console.log('[GET APP] Found application:', JSON.stringify(application, null, 2));

    if (application.host.toString() !== req.user._id.toString()) {
      console.error(`[GET APP] Error: User ${req.user._id} is not authorized to view application ${applicationId}.`);
      return res.status(StatusCodes.FORBIDDEN).json({ success: false, message: '無權限查看此應徵' });
    }

    // Manual population
    const applicant = await User.findById(application.applicant).select('nickname').lean();
    const job = await Job.findById(application.job).select('title location _id').lean();
    
    console.log(`[GET APP] Attempting to find resume with ID: ${application.resume}`);
    const resume = await Resume.findById(application.resume).lean();
    console.log('[GET APP] Resume find result:', JSON.stringify(resume, null, 2));

    // Combine into a final result object
    const result = {
      ...application,
      applicant,
      job,
      resume,
    };

    console.log('--- [GET APP] End ---');
    res.status(StatusCodes.OK).json({ success: true, result });
  } catch (error) {
    console.error('[GET APP] Error:', error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器錯誤' });
  }
}

export const updateStatus = async (req, res) => {
  try {
    const { status, replyMessage } = req.body
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: '無效的狀態' })
    }

    const application = await Application.findById(req.params.id)
      .populate('applicant', 'nickname')
      .populate('job', 'title') // ⭐️ 修正：預先載入工作標題，以產生正確的通知內容

    if (!application) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: '找不到應徵紀錄' })
    }

    // Ensure the updater is the host
    if (application.host.toString() !== req.user._id.toString()) {
      return res.status(StatusCodes.FORBIDDEN).json({ success: false, message: '無權限操作' })
    }

    if (application.status !== 'pending') {
      return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: '此應徵已被處理' })
    }

    application.status = status
    await application.save()

    // Notify the applicant
    await Notification.create({
      user: application.applicant._id,
      type: 'application_status',
      content: `您對「${application.job.title}」的應徵已${status === 'accepted' ? '接受' : '拒絕'}。${replyMessage ? ` 旅宿主人回覆：「${replyMessage}」` : ''}`,
      related: {
        model: 'Application',
        id: application._id
      }
    })

    res.status(StatusCodes.OK).json({ success: true, message: `應徵已${status === 'accepted' ? '接受' : '拒絕'}` })
  } catch (error) {
    console.error('Update application status error:', error)
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: '伺服器錯誤' })
  }
}
