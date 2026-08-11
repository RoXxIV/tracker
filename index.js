import dotenv from 'dotenv'
import { dirname, join } from 'node:path'
import express from 'express'
import cors from 'cors'
import { connectDb, dbStatus } from './db.js'

// Dev : server/.env. Empaqueté en exe : tracking.env à côté de l'exécutable,
// modifiable sans recompiler (dotenv n'écrase jamais une valeur déjà chargée).
dotenv.config()
dotenv.config({ path: join(dirname(process.execPath), 'tracking.env') })
import usersRouter from './routes/users.js'
import projectsRouter from './routes/projects.js'
import entriesRouter from './routes/entries.js'
import { dayCommentsRouter, teamNotesRouter } from './routes/comments.js'
import statsRouter from './routes/stats.js'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: dbStatus() })
})

// Toutes les routes métier exigent la BDD — réponse claire plutôt qu'un timeout
app.use('/api', (req, res, next) => {
  if (dbStatus() !== 'connected') {
    return res.status(503).json({ error: 'Base de données injoignable — vérifie ta connexion' })
  }
  next()
})

app.use('/api/users', usersRouter)
app.use('/api/projects', projectsRouter)
app.use('/api/entries', entriesRouter)
app.use('/api/day-comments', dayCommentsRouter)
app.use('/api/team-notes', teamNotesRouter)
app.use('/api/stats', statsRouter)

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Erreur serveur inattendue' })
})

const port = process.env.PORT || 3717
// Écoute uniquement en local : en déploiement VPS, seul le reverse proxy
// (Caddy) atteint l'API — le port n'est jamais exposé en clair sur internet.
// En usage bureau, le front Tauri tourne sur la même machine, donc localhost suffit.
const host = process.env.HOST || '127.0.0.1'

const server = app.listen(port, host, () => {
  console.log(`API démarrée sur http://${host}:${port}`)
  connectDb(process.env.MONGODB_URI)
})

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Le port ${port} est déjà utilisé — l'app est probablement déjà lancée.`)
    process.exit(1)
  }
  throw err
})
