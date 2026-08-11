import mongoose from 'mongoose'

const dayCommentSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
)

// Un seul commentaire par personne et par jour
dayCommentSchema.index({ date: 1, userId: 1 }, { unique: true })

export default mongoose.model('DayComment', dayCommentSchema)
