import type { Category } from '../types/category'
import type { Emotion } from '../types/emotion'
import { getData } from './client'

export function isNamed(value: unknown): value is Category | Emotion {
  return !!value && typeof value === 'object' && 'id' in value && 'name' in value
    && Number.isSafeInteger(value.id) && typeof value.name === 'string'
}

function isCatalog(value: unknown): value is Category[] | Emotion[] {
  return Array.isArray(value) && value.every(isNamed)
}

export function getCategories(signal: AbortSignal) {
  return getData<Category[]>('categories', signal, isCatalog)
}

export function getEmotions(signal: AbortSignal) {
  return getData<Emotion[]>('emotions', signal, isCatalog)
}
