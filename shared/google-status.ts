import type { GoogleProperties, GoogleReports } from './google'

export type GoogleStatus = {
  configured: boolean
  connected: boolean
  properties?: GoogleProperties
  error?: string
}

export type ReportResult = {
  connected: boolean
  reports?: GoogleReports
  error?: string
}
