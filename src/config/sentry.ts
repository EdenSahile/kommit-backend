import * as Sentry from '@sentry/node'
import { config } from './env.js'

if (config.SENTRY_DSN) {
  Sentry.init({
    dsn: config.SENTRY_DSN,
    environment: config.SENTRY_ENVIRONMENT,
  })
}
