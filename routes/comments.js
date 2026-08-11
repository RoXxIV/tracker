import { Router } from 'express'
import DayComment from '../models/DayComment.js'
import TeamNote from '../models/TeamNote.js'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function rangeQuery(req, res) {
  const { from, to } = req.query
  if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '')) {
    res.status(400).json({ error: 'Paramètres from/to requis (YYYY-MM-DD)' })
    return null
  }
  return { date: { $gte: from, $lte: to } }
}

// ---- Commentaires perso (« ma journée ») : 1 par personne et par jour ----
export const dayCommentsRouter = Router()

dayCommentsRouter.get('/', async (req, res) => {
  const query = rangeQuery(req, res)
  if (query) res.json(await DayComment.find(query))
})

// Upsert : texte vide = suppression
dayCommentsRouter.put('/', async (req, res) => {
  const { date, userId } = req.body
  const text = (req.body.text || '').trim()
  if (!DATE_RE.test(date || '') || !userId) {
    return res.status(400).json({ error: 'date et userId requis' })
  }
  if (!text) {
    await DayComment.deleteOne({ date, userId })
    return res.status(204).end()
  }
  const comment = await DayComment.findOneAndUpdate(
    { date, userId },
    { text },
    { new: true, upsert: true }
  )
  res.json(comment)
})

// ---- Note d'équipe : 1 par jour, modifiable par tout le monde ----
export const teamNotesRouter = Router()

teamNotesRouter.get('/', async (req, res) => {
  const query = rangeQuery(req, res)
  if (query) res.json(await TeamNote.find(query))
})

teamNotesRouter.put('/', async (req, res) => {
  const { date } = req.body
  const text = (req.body.text || '').trim()
  if (!DATE_RE.test(date || '')) return res.status(400).json({ error: 'date requise' })
  if (!text) {
    await TeamNote.deleteOne({ date })
    return res.status(204).end()
  }
  const note = await TeamNote.findOneAndUpdate({ date }, { text }, { new: true, upsert: true })
  res.json(note)
})
