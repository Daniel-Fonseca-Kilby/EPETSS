import { Card, Flex, Heading, Inset, Text } from '@radix-ui/themes'
import { PawPrint } from 'lucide-react'
import { Link } from 'react-router-dom'
import { petStatus, petSubtitle } from '../utils.js'
import PetAvatar from './PetAvatar.jsx'
import StatusBadge from './StatusBadge.jsx'

// Tarjeta de mascota. Con "to" es un enlace; sin "to" es solo vista previa.
export default function PetCard({ pet, to }) {
  const content = (
    <>
      <Inset side="top" pb="current">
        <div className="pet-band" style={{ background: pet.color }}>
          <PawPrint className="paw-watermark" size={84} aria-hidden="true" />
        </div>
      </Inset>
      <PetAvatar pet={pet} size={68} lifted />
      <Heading as="h3" size="5" mt="2" truncate>
        {pet.name || 'Nombre'}
      </Heading>
      <Text as="p" size="2" color="gray" truncate>
        {petSubtitle(pet)}
      </Text>
      <Flex mt="3">
        <StatusBadge status={petStatus(pet)} size="1" />
      </Flex>
    </>
  )

  if (!to) return <Card size="2" className="pet-card">{content}</Card>
  return (
    <Card asChild size="2" className="pet-card hoverable">
      <Link to={to}>{content}</Link>
    </Card>
  )
}
