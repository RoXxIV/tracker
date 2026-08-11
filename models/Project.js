import mongoose from 'mongoose'

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    color: { type: String, required: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
)

export default mongoose.model('Project', projectSchema)
