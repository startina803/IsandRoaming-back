import { Schema, model } from 'mongoose'

const postSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User', // 引用 user 集合
      required: [true, 'User ID 是必填的'],
    },
    title: {
      type: String,
      required: [true, '標題是必填的'],
      trim: true,
      maxlength: [20, '標題最多 20 個字元'],
    },
    content: {
      type: String,
      required: [true, '內容是必填的'],
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    photoUrl: {
      type: String,
      trim: true,
    },
  },
  {
    versionKey: false,
    timestamps: true, // 自動生成 createdAt 和 updatedAt
  },
)

export default model('Posts', postSchema)
