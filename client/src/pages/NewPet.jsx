import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Box, Button, Card, Flex, Grid, Heading, RadioCards, Switch, Text, TextField } from '@radix-ui/themes'
import { ArrowLeft, Cat, Dog, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../api.js'
import { resizeImage } from '../lib/image.js'
import PetAvatar from '../components/PetAvatar.jsx'
import { Field, todayISO } from '../components/FormDialog.jsx'
import PetCard from '../components/PetCard.jsx'

const COLORS = ['#F3D9A4', '#E7CDB8', '#D5DDE8', '#CFE3D4', '#E9D3E4', '#F1D0C4', '#D9D4F0', '#C9E6EE']
const BREEDS = {
  Perro: ['Mestizo', 'Labrador Retriever', 'Golden Retriever', 'Pastor Alemán', 'Beagle', 'Bulldog Francés', 'Poodle', 'Chihuahua', 'Schnauzer', 'Husky Siberiano', 'Dachshund', 'Shih Tzu', 'Pug', 'Border Collie', 'Rottweiler'],
  Gato: ['Doméstico de pelo corto', 'Doméstico de pelo largo', 'Siamés', 'Persa', 'Maine Coon', 'Bengalí', 'Ragdoll', 'Esfinge', 'British Shorthair', 'Angora'],
}

export default function NewPet() {
  const navigate = useNavigate()
  const [preview, setPreview] = useState({ species: 'Perro', name: '', breed: '', birthDate: '', color: COLORS[0], photo: null })
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) => setPreview((p) => ({ ...p, [key]: e.target.value }))

  async function pickPhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const photo = await resizeImage(file)
      setPreview((p) => ({ ...p, photo }))
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    data.sterilized = data.sterilized === 'on'
    data.color = preview.color
    data.species = preview.species
    if (preview.photo) data.photo = preview.photo
    setSaving(true)
    setError(null)
    try {
      const pet = await api.createPet(data)
      toast.success(`¡${pet.name} ya tiene expediente!`)
      navigate(`/mascotas/${pet._id}`)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <Flex direction="column" gap="5" className="fade-in">
      <Button variant="ghost" color="gray" asChild style={{ alignSelf: 'flex-start' }}>
        <Link to="/"><ArrowLeft size={16} /> Mis mascotas</Link>
      </Button>

      <Grid columns={{ initial: '1', md: 'minmax(0, 1fr) 300px' }} gap="6" align="start">
        <Card size="4">
          <Heading size="7" mb="1">Registrar mascota</Heading>
          <Text as="p" color="gray" mb="5">Solo la especie y el nombre son obligatorios; lo demás lo puedes completar después.</Text>

          <form onSubmit={handleSubmit}>
            <Grid columns={{ initial: '1', sm: '2' }} gap="4">
              <Box gridColumn={{ sm: 'span 2' }}>
                <Text as="div" size="2" weight="medium" mb="2">Especie</Text>
                <RadioCards.Root
                  value={preview.species}
                  onValueChange={(species) => setPreview((p) => ({ ...p, species, breed: '' }))}
                  columns="2"
                  size="2"
                  aria-label="Especie"
                >
                  <RadioCards.Item value="Perro"><Dog size={20} aria-hidden="true" /> Perro</RadioCards.Item>
                  <RadioCards.Item value="Gato"><Cat size={20} aria-hidden="true" /> Gato</RadioCards.Item>
                </RadioCards.Root>
              </Box>

              <Box gridColumn={{ sm: 'span 2' }}>
                <Text as="div" size="2" weight="medium" mb="2">Foto <Text color="gray" weight="regular">(opcional)</Text></Text>
                <div className="photo-picker">
                  <PetAvatar pet={preview} size={72} />
                  <Button type="button" variant="soft" onClick={() => document.getElementById('pet-photo').click()}>
                    <ImagePlus size={16} /> {preview.photo ? 'Cambiar foto' : 'Subir foto'}
                  </Button>
                  {preview.photo && (
                    <Button type="button" variant="ghost" color="gray" onClick={() => setPreview((p) => ({ ...p, photo: null }))}>
                      Quitar
                    </Button>
                  )}
                  <input id="pet-photo" className="visually-hidden" type="file" accept="image/*" onChange={pickPhoto} tabIndex={-1} />
                </div>
              </Box>

              <Field label="Nombre">
                <TextField.Root size="3" name="name" required value={preview.name} onChange={set('name')} placeholder="Ej. Luna" />
              </Field>
              <Field label="Raza">
                <TextField.Root size="3" name="breed" list="breeds" value={preview.breed} onChange={set('breed')} placeholder={preview.species === 'Gato' ? 'Ej. Siamés' : 'Ej. Mestizo'} />
                <datalist id="breeds">{BREEDS[preview.species].map((b) => <option key={b} value={b} />)}</datalist>
              </Field>

              <Box gridColumn={{ sm: 'span 2' }}>
                <Text as="div" size="2" weight="medium" mb="2">Sexo</Text>
                <RadioCards.Root name="sex" columns="2" size="1">
                  <RadioCards.Item value="Macho">Macho</RadioCards.Item>
                  <RadioCards.Item value="Hembra">Hembra</RadioCards.Item>
                </RadioCards.Root>
              </Box>

              <Field label="Fecha de nacimiento">
                <TextField.Root size="3" type="date" name="birthDate" max={todayISO()} value={preview.birthDate} onChange={set('birthDate')} />
              </Field>
              <Field label="Peso actual" hint="(kg)">
                <TextField.Root size="3" type="number" name="weight" min="0" step="0.1" placeholder="Ej. 12.5" />
              </Field>
              <Field label="Microchip">
                <TextField.Root size="3" name="microchip" inputMode="numeric" placeholder="15 dígitos" />
              </Field>
              <Field label="Veterinaria de confianza">
                <TextField.Root size="3" name="clinic" placeholder="Ej. Clínica Veterinaria Central" />
              </Field>
              <Box gridColumn={{ sm: 'span 2' }}>
                <Field label="Alergias" hint="(separadas por coma)">
                  <TextField.Root size="3" name="allergies" placeholder="Ej. Pollo, Penicilina" />
                </Field>
              </Box>

              <Box gridColumn={{ sm: 'span 2' }}>
                <Text as="label" size="2">
                  <Flex gap="3" align="center">
                    <Switch name="sterilized" size="2" /> Está esterilizado(a)
                  </Flex>
                </Text>
              </Box>

              <Box gridColumn={{ sm: 'span 2' }}>
                <Text as="div" size="2" weight="medium" mb="2" id="color-label">Color de su ficha</Text>
                <div className="swatches" role="group" aria-labelledby="color-label">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="swatch"
                      aria-label={`Color ${c}`}
                      aria-pressed={preview.color === c}
                      style={{ background: c }}
                      onClick={() => setPreview((p) => ({ ...p, color: c }))}
                    />
                  ))}
                </div>
              </Box>
            </Grid>

            {error && <Text as="p" color="red" size="2" mt="4" role="alert">{error}</Text>}
            <Flex gap="3" mt="6" justify="end">
              <Button size="3" variant="soft" color="gray" asChild>
                <Link to="/">Cancelar</Link>
              </Button>
              <Button size="3" type="submit" loading={saving}>Registrar mascota</Button>
            </Flex>
          </form>
        </Card>

        <Box className="sticky-preview" display={{ initial: 'none', md: 'block' }}>
          <Text as="div" size="2" color="gray" mb="2" weight="medium">Vista previa</Text>
          <PetCard pet={{ ...preview, birthDate: preview.birthDate || undefined }} />
        </Box>
      </Grid>
    </Flex>
  )
}
