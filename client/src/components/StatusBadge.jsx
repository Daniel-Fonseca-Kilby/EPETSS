import { Badge } from '@radix-ui/themes'
import { ShieldCheck, Syringe, TriangleAlert } from 'lucide-react'
import { KIND_COLOR } from '../utils.js'

const ICONS = { ok: ShieldCheck, warn: TriangleAlert, danger: TriangleAlert, neutral: Syringe }

export default function StatusBadge({ status, size = '2' }) {
  const Icon = ICONS[status.kind]
  return (
    <Badge color={KIND_COLOR[status.kind]} variant="soft" size={size} radius="full">
      <Icon size={13} aria-hidden="true" />
      {status.label}
    </Badge>
  )
}
