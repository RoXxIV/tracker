import mongoose from 'mongoose'

const timeEntrySchema = new mongoose.Schema(
  {
    // Jour du calendrier en clair, sans fuseau horaire
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Soit un projet, soit « Autre » avec un libellé libre
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    otherLabel: { type: String, trim: true, default: null },
    hours: { type: Number, required: true, min: 0.5, max: 24 },
  },
  { timestamps: true }
)

timeEntrySchema.index({ date: 1 })
timeEntrySchema.index({ projectId: 1, date: 1 })

export default mongoose.model('TimeEntry', timeEntrySchema)
