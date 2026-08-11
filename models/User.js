import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    color: { type: String, required: true },
  },
  { timestamps: true }
)

export default mongoose.model('User', userSchema)
