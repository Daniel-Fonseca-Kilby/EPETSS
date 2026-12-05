import { useState } from 'react'
import { Avatar, Box, Button, Callout, Card, Flex, Grid, Heading, Text, TextField } from '@radix-ui/themes'
import { Info, Lock, Mail, Phone, User } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import { Field } from '../components/FormDialog.jsx'
import { formatDate } from '../utils.js'

const DEMO_EMAIL = 'demo@epets.com'

const initials = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

const Icon = ({ as: I }) => (
  <TextField.Slot>
    <I size={16} aria-hidden="true" />
  </TextField.Slot>
)

export default function Profile() {
  const { user, setUser } = useAuth()
  const isDemo = user.email === DEMO_EMAIL
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function saveProfile(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    if (isDemo) delete data.email
    setSaving(true)
    setError(null)
    try {
      setUser(await api.updateProfile(data))
      toast.success('Perfil actualizado')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Flex direction="column" gap="5" className="fade-in" style={{ maxWidth: 720 }}>
      <Flex align="center" gap="4">
        <Avatar fallback={initials(user.name)} radius="full" size="6" variant="solid" />
        <Box>
          <Heading size="7">{user.name}</Heading>
          <Text color="gray" size="2">
            {user.email}
            {user.createdAt && ` · Miembro desde ${formatDate(user.createdAt, { month: 'long', year: 'numeric' })}`}
          </Text>
        </Box>
      </Flex>

      {isDemo && (
        <Callout.Root variant="surface">
          <Callout.Icon><Info size={16} /></Callout.Icon>
          <Callout.Text>
            Estás en la cuenta demo: puedes cambiar el nombre y el teléfono, pero el correo y la contraseña quedan fijos
            para que todos puedan seguir entrando con ella.
          </Callout.Text>
        </Callout.Root>
      )}

      <Card size="3">
        <Heading as="h2" size="5" mb="1">Datos personales</Heading>
        <Text as="p" size="2" color="gray" mb="4">
          Tu nombre y teléfono aparecen en el carné PDF y en la ficha pública (QR) de tus mascotas.
        </Text>
        <form onSubmit={saveProfile}>
          <Grid columns={{ initial: '1', sm: '2' }} gap="4">
            <Field label="Nombre completo">
              <TextField.Root size="3" name="name" defaultValue={user.name} autoComplete="name" required>
                <Icon as={User} />
              </TextField.Root>
            </Field>
            <Field label="Teléfono">
              <TextField.Root size="3" type="tel" name="phone" defaultValue={user.phone} autoComplete="tel" placeholder="Ej. 8888-8888">
                <Icon as={Phone} />
              </TextField.Root>
            </Field>
            <Box gridColumn={{ sm: 'span 2' }}>
              <Field label="Correo" hint={isDemo ? '(fijo en la cuenta demo)' : undefined}>
                <TextField.Root size="3" type="email" name="email" defaultValue={user.email} autoComplete="email" required disabled={isDemo}>
                  <Icon as={Mail} />
                </TextField.Root>
              </Field>
            </Box>
          </Grid>
          {error && <Text as="p" color="red" size="2" mt="3" role="alert">{error}</Text>}
          <Flex justify="end" mt="4">
            <Button size="3" type="submit" loading={saving}>Guardar cambios</Button>
          </Flex>
        </form>
      </Card>

      <PasswordCard disabled={isDemo} />
    </Flex>
  )
}

function PasswordCard({ disabled }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setError(null)
    if (data.newPassword !== data.confirm) {
      setError('Las contraseñas nuevas no coinciden')
      return
    }
    setSaving(true)
    try {
      await api.changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword })
      form.reset()
      toast.success('Contraseña actualizada')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card size="3">
      <Heading as="h2" size="5" mb="4">Cambiar contraseña</Heading>
      <form onSubmit={handleSubmit}>
        <fieldset disabled={disabled} style={{ border: 0, padding: 0, margin: 0 }}>
          <Grid columns={{ initial: '1', sm: '3' }} gap="4">
            <Field label="Contraseña actual">
              <TextField.Root size="3" type="password" name="currentPassword" autoComplete="current-password" required disabled={disabled}>
                <Icon as={Lock} />
              </TextField.Root>
            </Field>
            <Field label="Nueva contraseña">
              <TextField.Root size="3" type="password" name="newPassword" autoComplete="new-password" minLength={6} placeholder="Mínimo 6" required disabled={disabled} />
            </Field>
            <Field label="Repite la nueva">
              <TextField.Root size="3" type="password" name="confirm" autoComplete="new-password" minLength={6} required disabled={disabled} />
            </Field>
          </Grid>
        </fieldset>
        {error && <Text as="p" color="red" size="2" mt="3" role="alert">{error}</Text>}
        <Flex justify="end" mt="4">
          <Button size="3" type="submit" variant="soft" loading={saving} disabled={disabled}>Cambiar contraseña</Button>
        </Flex>
      </form>
    </Card>
  )
}
