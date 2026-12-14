// VITE_* values are public. Database settings belong to Spring Boot only.
const base = import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1'
export const apiBaseUrl = base.replace(/\/+$/, '') + '/'
