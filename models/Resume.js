// back/models/resume.js
import { Schema, model } from 'mongoose'

const resumeSchema = new Schema(
  {
    // ⬅️ 修正點：新增 user 欄位，將履歷與使用者帳號綁定
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    photos: {
      type: [String], // 陣列儲存1到5張照片網址
      required: true,
      validate: {
        validator: (v) => v.length > 0 && v.length <= 5,
        message: '上傳照片最少1張最多5張',
      },
    },
    basicInfo: {
      name: { type: String, required: true },
      age: { type: Number, required: true, min: 0 },
    },
    education: { type: String, required: true },
    licenses: { type: [String], required: true }, // 駕照和證照
    languages: { type: [String], required: true },
    experience: { type: String, required: true },
    preferences: {
      location: { type: [String], required: true }, // 希望地點陣列
      time: { type: String, required: true }, // 希望時間
    },
    hostelType: { type: [String], required: true }, // 換宿類型
    expectedBenefits: { type: [String], required: true }, // 期望待遇
    interests: { type: [String], required: true },
    personality: { type: [String], required: true },
    motivation: { type: String, required: true }, // 換宿動機
    socialLink: { type: String }, // 社群網址
    isPublic: { type: Boolean, default: true, required: true },
  },
  {
    versionKey: false,
    timestamps: true,
  },
)

export default model('Resume', resumeSchema)
