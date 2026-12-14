import ky from 'ky'
import { apiBaseUrl } from '../config/env'

export const client = ky.create({
  baseUrl: apiBaseUrl,
  credentials: 'include',
  retry: 0,
  timeout: 8000,
  headers: { Accept: 'application/json' },
})
