import { Cat, Dog } from 'lucide-react'

export default function SpeciesIcon({ species, size = 16, ...props }) {
  const Icon = species === 'Gato' ? Cat : Dog
  return <Icon size={size} aria-label={species || 'Perro'} role="img" {...props} />
}
