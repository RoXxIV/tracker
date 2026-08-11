import mongoose from 'mongoose'

const teamNoteSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, unique: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
)

export default mongoose.model('TeamNote', teamNoteSchema)
