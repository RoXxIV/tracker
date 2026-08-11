import { Router } from 'express'
import TimeEntry from '../models/TimeEntry.js'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function validHours(hours) {
  return typeof hours === 'number' && hours >= 0.5 && hours <= 24 && (hours * 2) % 1 === 0
}

const router = Router()

router.get('/', async (req, res) => {
  const { from, to } = req.query
  if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '')) {
    return res.status(400).json({ error: 'Paramètres from/to requis (YYYY-MM-DD)' })
  }
  const entries = await TimeEntry.find({ date: { $gte: from, $lte: to } })
  res.json(entries)
})

router.post('/', async (req, res) => {
  const { date, userIds, projectId, hours } = req.body
  const otherLabel = (req.body.otherLabel || '').trim()
  if (!DATE_RE.test(date || '')) {
    return res.status(400).json({ error: 'Date invalide (YYYY-MM-DD attendu)' })
  }
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'Sélectionne au moins une personne' })
  }
  if (!projectId && !otherLabel) {
    return res.status(400).json({ error: 'Sélectionne un projet ou décris « Autre »' })
  }
  if (!validHours(hours)) {
    return res.status(400).json({ error: 'Heures invalides (entre 0,5 et 24, par pas de 0,5)' })
  }
  const docs = await TimeEntry.insertMany(
    userIds.map((userId) => ({
      date,
      userId,
      projectId: projectId || null,
      otherLabel: projectId ? null : otherLabel,
      hours,
    }))
  )
  res.status(201).json(docs)
})

router.patch('/:id', async (req, res) => {
  const updates = {}
  if (req.body.hours !== undefined) {
    if (!validHours(req.body.hours)) {
      return res.status(400).json({ error: 'Heures invalides (entre 0,5 et 24, par pas de 0,5)' })
    }
    updates.hours = req.body.hours
  }
  if (req.body.projectId !== undefined || req.body.otherLabel !== undefined) {
    const projectId = req.body.projectId || null
    const otherLabel = (req.body.otherLabel || '').trim()
    if (!projectId && !otherLabel) {
      return res.status(400).json({ error: 'Sélectionne un projet ou décris « Autre »' })
    }
    updates.projectId = projectId
    updates.otherLabel = projectId ? null : otherLabel
  }
  const entry = await TimeEntry.findByIdAndUpdate(req.params.id, updates, { new: true })
  if (!entry) return res.status(404).json({ error: 'Saisie introuvable' })
  res.json(entry)
})

router.delete('/:id', async (req, res) => {
  const entry = await TimeEntry.findByIdAndDelete(req.params.id)
  if (!entry) return res.status(404).json({ error: 'Saisie introuvable' })
  res.status(204).end()
})

export default router
