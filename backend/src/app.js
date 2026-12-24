import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { query } from './config/db.js'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js'
import appointmentsRoutes from './modules/appointments/appointments.routes.js'
import authRoutes from './modules/auth/auth.routes.js'
import barbersRoutes from './modules/barbers/barbers.routes.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((item) => item.trim()).filter(Boolean)

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true)
        if (allowedOrigins.includes(origin)) return callback(null, true)
        if (
          env.NODE_ENV === 'development' &&
          /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
        ) {
          return callback(null, true)
        }
        return callback(null, false)
      },
      credentials: true,
    })
  )
  app.use(express.json({ limit: '1mb' }))
  app.use(cookieParser())

  app.get('/api/health', async (_req, res, next) => {
    try {
      await query('SELECT 1')
      return res.status(200).json({
        status: 'ok',
        service: 'dragon-barber-backend',
        db: 'connected',
      })
    } catch (error) {
      return next(error)
    }
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/barbers', barbersRoutes)
  app.use('/api/appointments', appointmentsRoutes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
