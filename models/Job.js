// back/models/Job.js
import mongoose from 'mongoose'

const jobSchema = new mongoose.Schema(
  {
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, '缺少發布者 ID'],
    },
    title: {
      type: String,
      required: [true, '缺少旅宿名稱'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, '缺少旅宿地點'],
      trim: true,
    },
    detailedLocation: {
      type: String,
      trim: true,
    },
    workPeriod: {
      type: String,
      trim: true,
    },
    requiredPeopleCount: {
      type: String, // 這裡從 Number 改為 String
      required: [true, '缺少需求人數'],
      trim: true,
    },
    workContent: {
      type: String,
      trim: true,
    },
    helperBenefits: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    socialLink: {
      type: String,
      trim: true,
    },
    photos: {
      type: [String], // 陣列儲存1到5張照片網址
      required: true,
      validate: {
        validator: (v) => v.length > 0 && v.length <= 5,
        message: '上傳照片最少1張最多5張',
      },
    },
    status: {
      type: String,
      enum: ['open', 'closed', 'paused'],
      default: 'open',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

export default mongoose.model('Job', jobSchema)
