import { Schema, model } from 'mongoose'

const invitationSchema = new Schema(
  {
    from: {
      type: Schema.Types.ObjectId,
      ref: 'User', // The host who sends the invitation
      required: true,
    },
    to: {
      type: Schema.Types.ObjectId,
      ref: 'User', // The backpacker who receives the invitation
      required: true,
    },
    job: {
      type: Schema.Types.ObjectId,
      ref: 'Job', // The job being invited for
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    message: {
      type: String,
      default: '',
    },
  },
  { timestamps: true, versionKey: false },
)

export default model('Invitation', invitationSchema)
