import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Badge, Box, Button, Callout, Card, Flex, Heading, Skeleton, Table, Text } from '@radix-ui/themes'
import { Phone, Pill, TriangleAlert } from 'lucide-react'
import { api } from '../api.js'
import { age, formatDate, KIND_COLOR, vaccineStatus } from '../utils.js'
import { useAppearance } from '../theme.jsx'
import PetAvatar from '../components/PetAvatar.jsx'

// Ficha que abre el QR: no necesita sesión y solo muestra datos básicos
export default function PublicPet() {
  const { publicId } = useParams()
  const { appearance } = useAppearance()
  const [pet, setPet] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.getPublicPet(publicId).then(setPet).catch((e) => setError(e.message))
  }, [publicId])

  return (
    <div className="public-page">
      <header className="public-header">
        <img src={appearance === 'dark' ? '/brand/logo-light.png' : '/brand/logo.png'} alt="Vigor & Vitality Pets Health" />
      </header>
      <main className="public-main fade-in">
        {error && (
          <Callout.Root color="gray">
            <Callout.Text>Esta ficha no existe o su responsable la desactivó.</Callout.Text>
          </Callout.Root>
        )}
        {!pet && !error && <Skeleton height="420px" />}
        {pet && (
          <Flex direction="column" gap="4">
            <Card size="4">
              <Flex direction="column" align="center" gap="2" style={{ textAlign: 'center' }}>
                <PetAvatar pet={pet} size={128} />
                <Heading size="8" mt="2">{pet.name}</Heading>
                <Text color="gray">
                  {[pet.species, pet.breed, pet.sex, age(pet.birthDate)].filter(Boolean).join(' · ')}
                </Text>
              </Flex>
            </Card>

            {pet.allergies?.length > 0 && (
              <Callout.Root color="red">
                <Callout.Icon><TriangleAlert size={16} /></Callout.Icon>
                <Callout.Text><Text weight="bold">Alergias:</Text> {pet.allergies.join(', ')}</Callout.Text>
              </Callout.Root>
            )}

            <Card size="3">
              <Heading as="h2" size="4" mb="1">¿Encontraste a {pet.name}?</Heading>
              <Text as="p" size="2" color="gray" mb="3">
                Por favor avísale a {pet.owner.firstName || 'su responsable'}. ¡Gracias por ayudar!
              </Text>
              {pet.owner.phone ? (
                <Button size="3" asChild style={{ width: '100%' }}>
                  <a href={`tel:${pet.owner.phone.replace(/[^\d+]/g, '')}`}><Phone size={18} /> Llamar al {pet.owner.phone}</a>
                </Button>
              ) : (
                <Text size="2" color="gray">El responsable no registró un teléfono.</Text>
              )}
            </Card>

            {pet.medications?.length > 0 && (
              <Card size="3">
                <Heading as="h2" size="4" mb="3">Tratamientos actuales</Heading>
                <Flex direction="column" gap="2">
                  {pet.medications.map((m, i) => (
                    <Flex key={i} gap="3" align="center">
                      <span className="icon-tile" data-color="blue"><Pill size={18} aria-hidden="true" /></span>
                      <Box>
                        <Text as="div" weight="medium">{m.name}</Text>
                        <Text as="div" size="2" color="gray">{[m.dose, m.frequency].filter(Boolean).join(' · ')}</Text>
                      </Box>
                    </Flex>
                  ))}
                </Flex>
              </Card>
            )}

            <Card size="3">
              <Heading as="h2" size="4" mb="3">Vacunas</Heading>
              {pet.vaccines.length === 0 ? (
                <Text size="2" color="gray">Sin vacunas registradas.</Text>
              ) : (
                <Table.Root size="1">
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeaderCell>Vacuna</Table.ColumnHeaderCell>
                      <Table.ColumnHeaderCell>Aplicada</Table.ColumnHeaderCell>
                      <Table.ColumnHeaderCell>Estado</Table.ColumnHeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {pet.vaccines.map((v, i) => {
                      const s = vaccineStatus(v.nextDose)
                      return (
                        <Table.Row key={i}>
                          <Table.RowHeaderCell>{v.name}</Table.RowHeaderCell>
                          <Table.Cell>{formatDate(v.givenAt)}</Table.Cell>
                          <Table.Cell><Badge color={KIND_COLOR[s.kind]} variant="soft" radius="full">{s.label}</Badge></Table.Cell>
                        </Table.Row>
                      )
                    })}
                  </Table.Body>
                </Table.Root>
              )}
              {(pet.microchip || pet.clinic) && (
                <Text as="p" size="1" color="gray" mt="3">
                  {[pet.microchip && `Microchip ${pet.microchip}`, pet.clinic].filter(Boolean).join(' · ')}
                </Text>
              )}
            </Card>
          </Flex>
        )}
      </main>
    </div>
  )
}
