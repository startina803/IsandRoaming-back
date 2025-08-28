import { Schema, model } from 'mongoose'

const relatedSchema = new Schema({
  model: {
    type: String,
    required: true,
    enum: ['Invitation', 'Application', 'Message'], // Use Model names
  },
  id: {
    type: Schema.Types.ObjectId,
    required: true,
    refPath: 'related.model',
  },
})

const schema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['invitation', 'application_status', 'message'],
    },
    content: { type: String, required: true },
    read: { type: Boolean, default: false },
    related: relatedSchema,
  },
  { timestamps: true, versionKey: false },
)

export default model('Notification', schema)
