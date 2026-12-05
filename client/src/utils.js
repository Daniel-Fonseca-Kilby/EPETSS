export function formatDate(value, opts = { day: '2-digit', month: 'short', year: 'numeric' }) {
  return new Date(value).toLocaleDateString('es-CR', opts)
}

export function formatTime(value) {
  return new Date(value).toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' })
}

export function daysUntil(value) {
  const start = new Date().setHours(0, 0, 0, 0)
  return Math.round((new Date(value).setHours(0, 0, 0, 0) - start) / (24 * 3600 * 1000))
}

export function age(birthDate) {
  if (!birthDate) return null
  const months = Math.floor((Date.now() - new Date(birthDate)) / (30.44 * 24 * 3600 * 1000))
  if (months < 12) return months <= 1 ? '1 mes' : `${months} meses`
  const years = Math.floor(months / 12)
  return years === 1 ? '1 año' : `${years} años`
}

// Colores de Radix para cada estado
export const KIND_COLOR = { ok: 'green', warn: 'amber', danger: 'red', neutral: 'gray' }

// Estado de una vacuna según su próxima dosis
export function vaccineStatus(nextDose) {
  if (!nextDose) return { label: 'Sin refuerzo', kind: 'neutral' }
  const days = daysUntil(nextDose)
  if (days < 0) return { label: 'Vencida', kind: 'danger' }
  if (days <= 30) return { label: 'Por vencer', kind: 'warn' }
  return { label: 'Al día', kind: 'ok' }
}

// Resumen para la tarjeta de la mascota
export function petStatus(pet) {
  const vaccines = pet.vaccines || []
  if (vaccines.length === 0) return { label: 'Sin vacunas registradas', kind: 'neutral' }
  const pending = vaccines
    .map((v) => ({ v, s: vaccineStatus(v.nextDose) }))
    .filter(({ s }) => s.kind === 'warn' || s.kind === 'danger')
  if (pending.length === 0) return { label: 'Vacunas al día', kind: 'ok' }
  const worst = pending.find(({ s }) => s.kind === 'danger') || pending[0]
  return { label: `${worst.v.name}: ${worst.s.label.toLowerCase()}`, kind: worst.s.kind }
}

// Un tratamiento está activo si no tiene fecha de fin o si termina hoy o después
export const isActiveMed = (m) => !m.endDate || daysUntil(m.endDate) >= 0

export function medEndLabel(m) {
  if (!m.endDate) return 'Sin fecha de fin'
  const days = daysUntil(m.endDate)
  if (days < 0) return `Terminó el ${formatDate(m.endDate, { day: 'numeric', month: 'short' })}`
  if (days === 0) return 'Termina hoy'
  return days === 1 ? 'Termina mañana' : `Termina en ${days} días`
}

export function petSubtitle(pet) {
  return [pet.breed, age(pet.birthDate)].filter(Boolean).join(' · ') || 'Sin datos todavía'
}
