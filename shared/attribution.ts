// Campaign names are public labels, never free-form form contents.
export const utmPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/
export const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign'] as const
