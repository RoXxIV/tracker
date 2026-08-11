import { Router } from 'express'
import TimeEntry from '../models/TimeEntry.js'
import DayComment from '../models/DayComment.js'
import User from '../models/User.js'
import Project from '../models/Project.js'

const router = Router()
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Lundi de la semaine d'une date "YYYY-MM-DD"
function weekStart(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mm}-${dd}`
}

// projectId "other" = toutes les saisies « Autre » (sans projet)
function entryFilter(projectId, { from, to }) {
  const filter = projectId === 'other' ? { projectId: null } : { projectId }
  if (DATE_RE.test(from || '') && DATE_RE.test(to || '')) {
    filter.date = { $gte: from, $lte: to }
  }
  return filter
}

// Seules les heures RÉELLES comptent — jamais le prévisionnel
router.get('/project/:id', async (req, res) => {
  const entries = await TimeEntry.find(entryFilter(req.params.id, req.query))

  const byUser = new Map()
  const byWeek = new Map()
  let totalHours = 0
  for (const e of entries) {
    totalHours += e.hours
    byUser.set(String(e.userId), (byUser.get(String(e.userId)) || 0) + e.hours)
    const week = weekStart(e.date)
    byWeek.set(week, (byWeek.get(week) || 0) + e.hours)
  }

  res.json({
    totalHours,
    userCount: byUser.size,
    byUser: [...byUser.entries()]
      .map(([userId, hours]) => ({ userId, hours }))
      .sort((a, b) => b.hours - a.hours),
    byWeek: [...byWeek.entries()]
      .map(([week, hours]) => ({ week, hours }))
      .sort((a, b) => a.week.localeCompare(b.week)),
  })
})

// Export CSV compatible Excel (séparateur ; et BOM UTF-8)
router.get('/export', async (req, res) => {
  const { projectId } = req.query
  if (!projectId) return res.status(400).json({ error: 'projectId requis' })

  const [entries, users, project] = await Promise.all([
    TimeEntry.find(entryFilter(projectId, req.query)).sort('date'),
    User.find(),
    projectId === 'other' ? null : Project.findById(projectId),
  ])
  const userName = Object.fromEntries(users.map((u) => [String(u._id), u.firstName]))

  const dates = [...new Set(entries.map((e) => e.date))]
  const comments = dates.length
    ? await DayComment.find({ date: { $in: dates } })
    : []
  const commentByKey = Object.fromEntries(
    comments.map((c) => [`${c.date}|${c.userId}`, c.text])
  )

  const quote = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [
    ['Date', 'Prénom', 'Projet', 'Heures', 'Commentaire du jour'].join(';'),
    ...entries.map((e) =>
      [
        e.date,
        quote(userName[String(e.userId)] || '?'),
        quote(project?.name || (e.otherLabel ? `Autre – ${e.otherLabel}` : 'Autre')),
        String(e.hours).replace('.', ','),
        quote(commentByKey[`${e.date}|${e.userId}`] || ''),
      ].join(';')
    ),
  ]

  const filename = `heures-${(project?.name || 'autre').replace(/[^\p{L}\p{N}-]+/gu, '_')}.csv`
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  // BOM UTF-8 pour qu'Excel détecte l'encodage
  res.send('﻿' + lines.join('\r\n'))
})

export default router
