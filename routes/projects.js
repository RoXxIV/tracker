import { Router } from 'express'
import mongoose from 'mongoose'
import Project from '../models/Project.js'
import { PALETTE } from '../palette.js'

const router = Router()

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Sans filtre : tous les projets (la vue Projets affiche actifs + archivés)
router.get('/', async (req, res) => {
  const filter = {}
  if (req.query.archived === 'true') filter.archived = true
  if (req.query.archived === 'false') filter.archived = false
  const projects = await Project.find(filter).collation({ locale: 'fr' }).sort('name')
  res.json(projects)
})

router.post('/', async (req, res) => {
  const name = (req.body.name || '').trim()
  if (!name) return res.status(400).json({ error: 'Le nom du projet est obligatoire' })
  const existing = await Project.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') })
  if (existing) return res.status(409).json({ error: `« ${existing.name} » existe déjà` })
  const count = await Project.countDocuments()
  const color = req.body.color || PALETTE[count % PALETTE.length]
  const project = await Project.create({ name, color })
  res.status(201).json(project)
})

router.patch('/:id', async (req, res) => {
  const updates = {}
  if (req.body.name !== undefined) {
    const name = req.body.name.trim()
    if (!name) return res.status(400).json({ error: 'Le nom du projet est obligatoire' })
    updates.name = name
  }
  if (req.body.color !== undefined) updates.color = req.body.color
  if (req.body.archived !== undefined) updates.archived = !!req.body.archived
  const project = await Project.findByIdAndUpdate(req.params.id, updates, { new: true })
  if (!project) return res.status(404).json({ error: 'Projet introuvable' })
  res.json(project)
})

router.delete('/:id', async (req, res) => {
  const project = await Project.findById(req.params.id)
  if (!project) return res.status(404).json({ error: 'Projet introuvable' })
  const projectId = new mongoose.Types.ObjectId(req.params.id)
  const count = await mongoose.connection.db
    .collection('timeentries')
    .countDocuments({ projectId })
  if (count > 0) {
    return res.status(409).json({
      error: `« ${project.name} » a des heures enregistrées — archive-le plutôt`,
    })
  }
  await project.deleteOne()
  res.status(204).end()
})

export default router
