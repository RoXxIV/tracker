import { Router } from 'express'
import mongoose from 'mongoose'
import User from '../models/User.js'
import { PALETTE } from '../palette.js'

const router = Router()

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

router.get('/', async (req, res) => {
  const users = await User.find().collation({ locale: 'fr' }).sort('firstName')
  res.json(users)
})

router.post('/', async (req, res) => {
  const firstName = (req.body.firstName || '').trim()
  if (!firstName) return res.status(400).json({ error: 'Le prénom est obligatoire' })
  const existing = await User.findOne({
    firstName: new RegExp(`^${escapeRegex(firstName)}$`, 'i'),
  })
  if (existing) return res.status(409).json({ error: `« ${existing.firstName} » existe déjà` })
  const count = await User.countDocuments()
  const color = req.body.color || PALETTE[count % PALETTE.length]
  const user = await User.create({ firstName, color })
  res.status(201).json(user)
})

router.patch('/:id', async (req, res) => {
  const updates = {}
  if (req.body.firstName !== undefined) {
    const firstName = req.body.firstName.trim()
    if (!firstName) return res.status(400).json({ error: 'Le prénom est obligatoire' })
    updates.firstName = firstName
  }
  if (req.body.color !== undefined) updates.color = req.body.color
  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true })
  if (!user) return res.status(404).json({ error: 'Salarié introuvable' })
  res.json(user)
})

router.delete('/:id', async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) return res.status(404).json({ error: 'Salarié introuvable' })
  // Garde-fou : pas de suppression si des heures existent
  const userId = new mongoose.Types.ObjectId(req.params.id)
  const count = await mongoose.connection.db
    .collection('timeentries')
    .countDocuments({ userId })
  if (count > 0) {
    return res.status(409).json({
      error: `${user.firstName} a des heures enregistrées — suppression impossible`,
    })
  }
  await user.deleteOne()
  res.status(204).end()
})

export default router
