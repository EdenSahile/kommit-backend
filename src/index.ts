import './config/sentry.js'
import { app } from './app.js'
import { config } from './config/env.js'

app.listen(config.PORT, () => {
  console.log(`kommit-backend listening on port ${config.PORT}`)
})
