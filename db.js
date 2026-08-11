import mongoose from 'mongoose'

let status = 'disconnected'

export function dbStatus() {
  return status
}

export async function connectDb(uri) {
  // URI absente ou contenant encore un placeholder du type <...> → non configurée
  if (!uri || /<[^>]+>/.test(uri)) {
    status = 'unconfigured'
    console.warn('MONGODB_URI absent ou mot de passe non renseigné dans server/.env — mode hors ligne')
    return
  }
  mongoose.connection.on('connected', () => {
    status = 'connected'
    console.log('MongoDB connecté')
  })
  mongoose.connection.on('disconnected', () => {
    status = 'disconnected'
    console.warn('MongoDB déconnecté')
  })
  try {
    status = 'connecting'
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 7000 })
  } catch (err) {
    status = 'disconnected'
    console.error('Connexion MongoDB impossible :', err.message)
  }
}
