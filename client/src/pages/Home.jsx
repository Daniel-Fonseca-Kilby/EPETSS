import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Box, Button, Callout, Card, DropdownMenu, Flex, Grid, Heading, IconButton, Skeleton, Text } from '@radix-ui/themes'
import { CalendarDays, CalendarPlus, EllipsisVertical, PawPrint, Pill, Plus, Syringe, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import { daysUntil, formatDate, formatTime, isActiveMed, medEndLabel, vaccineStatus } from '../utils.js'
import PetCard from '../components/PetCard.jsx'
import AppointmentDialog from '../components/AppointmentDialog.jsx'

const byDate = (a, b) => new Date(a.date) - new Date(b.date)

export default function Home() {
  const { user } = useAuth()
  const [pets, setPets] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([api.getPets(), api.getAppointments()])
      .then(([p, a]) => {
        setPets(p)
        setAppointments(a)
      })
      .catch((e) => setError(e.message))
  }, [])

  if (error) {
    return (
      <Callout.Root color="red">
        <Callout.Icon><TriangleAlert size={16} /></Callout.Icon>
        <Callout.Text>No se pudo cargar la información: {error}</Callout.Text>
      </Callout.Root>
    )
  }

  const loading = pets === null
  const reminders = (pets || [])
    .flatMap((pet) => pet.vaccines.map((v) => ({ pet, v, status: vaccineStatus(v.nextDose) })))
    .filter((r) => r.status.kind === 'warn' || r.status.kind === 'danger')
    .sort((a, b) => new Date(a.v.nextDose) - new Date(b.v.nextDose))
  const activeMeds = (pets || []).flatMap((pet) => (pet.medications || []).filter(isActiveMed).map((m) => ({ pet, m })))

  async function updateStatus(ap, status) {
    try {
      await api.updateAppointment(ap._id, { status })
      if (status === 'Cancelada') {
        setAppointments((list) => list.filter((x) => x._id !== ap._id))
        toast('Cita cancelada', { description: `${ap.reason} · ${ap.pet?.name}` })
      } else {
        setAppointments((list) => list.map((x) => (x._id === ap._id ? { ...x, status } : x)))
        toast.success('Cita confirmada')
      }
    } catch (e) {
      toast.error(e.message)
    }
  }

  const todayRaw = formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })
  const today = todayRaw.charAt(0).toUpperCase() + todayRaw.slice(1)

  return (
    <Flex direction="column" gap="6" className="fade-in">
      <Flex justify="between" align="end" wrap="wrap" gap="4">
        <Box>
          <Text size="2" color="gray">{today}</Text>
          <Heading size="8" style={{ letterSpacing: '-0.03em' }}>Hola, {user.name.split(' ')[0]}</Heading>
        </Box>
        <Flex gap="3" wrap="wrap">
          {pets?.length > 0 && (
            <AppointmentDialog
              pets={pets}
              onCreated={(a) => setAppointments((list) => [...list, a].sort(byDate))}
              trigger={<Button size="3" variant="soft"><CalendarPlus size={18} /> Agendar cita</Button>}
            />
          )}
          <Button size="3" asChild>
            <Link to="/mascotas/nueva"><Plus size={18} /> Registrar mascota</Link>
          </Button>
        </Flex>
      </Flex>

      <Grid columns={{ initial: '1', xs: '2', md: '4' }} gap="4">
        <Stat icon={PawPrint} label="Mascotas" value={pets?.length} loading={loading} />
        <Stat icon={CalendarDays} color="blue" label="Próximas citas" value={appointments.length} loading={loading} />
        <Stat icon={Syringe} color={reminders.length ? 'amber' : undefined} label="Vacunas por atender" value={reminders.length} loading={loading} />
        <Stat icon={Pill} color="crimson" label="Tratamientos activos" value={activeMeds.length} loading={loading} />
      </Grid>

      <Flex direction="column" gap="3">
        <Heading as="h2" size="5">Mis mascotas</Heading>
        <Grid columns={{ initial: '1', xs: '2', md: '4' }} gap="4">
          {loading && [0, 1, 2].map((i) => <Skeleton key={i} height="200px" />)}
          {pets?.map((pet) => <PetCard key={pet._id} pet={pet} to={`/mascotas/${pet._id}`} />)}
          {!loading && (
            <Link to="/mascotas/nueva" className="add-card">
              <Plus size={26} aria-hidden="true" />
              {pets.length ? 'Registrar otra mascota' : 'Registra tu primera mascota'}
            </Link>
          )}
        </Grid>
      </Flex>

      <div className="two-col">
        <Card size="3" className="main-col">
          <Heading as="h2" size="5" mb="3">Próximas citas</Heading>
          {loading && <Skeleton height="140px" />}
          {!loading && appointments.length === 0 && (
            <Text as="p" color="gray" size="2">No tienes citas programadas.</Text>
          )}
          {appointments.map((ap) => {
            const d = new Date(ap.date)
            return (
              <div key={ap._id} className="list-row">
                <div className="date-chip">
                  <div className="m">{d.toLocaleDateString('es-CR', { month: 'short' }).replace('.', '')}</div>
                  <div className="d">{d.getDate()}</div>
                </div>
                <Box flexGrow="1" minWidth="0">
                  <Text as="div" weight="medium" truncate>{ap.reason}</Text>
                  <Text as="div" size="2" color="gray" truncate>
                    {[ap.pet?.name, ap.vet, formatTime(ap.date)].filter(Boolean).join(' · ')}
                  </Text>
                </Box>
                <Badge color={ap.status === 'Confirmada' ? 'green' : 'amber'} variant="soft" radius="full">{ap.status}</Badge>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger>
                    <IconButton variant="ghost" color="gray" aria-label={`Opciones de la cita ${ap.reason}`}>
                      <EllipsisVertical size={16} />
                    </IconButton>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content align="end">
                    {ap.status !== 'Confirmada' && (
                      <DropdownMenu.Item onSelect={() => updateStatus(ap, 'Confirmada')}>Marcar como confirmada</DropdownMenu.Item>
                    )}
                    <DropdownMenu.Item color="red" onSelect={() => updateStatus(ap, 'Cancelada')}>Cancelar cita</DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Root>
              </div>
            )
          })}
        </Card>

        <Card size="3" className="side-col">
          <Heading as="h2" size="5" mb="3">Recordatorios</Heading>
          {loading && <Skeleton height="100px" />}
          {!loading && reminders.length === 0 && activeMeds.length === 0 && (
            <Text as="p" color="gray" size="2">Todo al día: sin vacunas pendientes ni tratamientos activos.</Text>
          )}
          <Flex direction="column" gap="2">
            {reminders.map(({ pet, v, status }) => {
              const days = daysUntil(v.nextDose)
              return (
                <Callout.Root key={pet._id + v._id} color={status.kind === 'danger' ? 'red' : 'amber'} size="1">
                  <Callout.Icon><Syringe size={16} /></Callout.Icon>
                  <Callout.Text>
                    <Text weight="bold">{v.name}</Text> de{' '}
                    <Link to={`/mascotas/${pet._id}`} style={{ textDecoration: 'underline' }}>{pet.name}</Link>
                    <br />
                    {days < 0 ? `Venció hace ${-days} días` : days === 0 ? 'Vence hoy' : `Vence en ${days} días`}
                  </Callout.Text>
                </Callout.Root>
              )
            })}
            {activeMeds.map(({ pet, m }) => (
              <Callout.Root key={pet._id + m._id} color="blue" size="1">
                <Callout.Icon><Pill size={16} /></Callout.Icon>
                <Callout.Text>
                  <Text weight="bold">{m.name}</Text> para{' '}
                  <Link to={`/mascotas/${pet._id}`} style={{ textDecoration: 'underline' }}>{pet.name}</Link>
                  <br />
                  {[m.dose, m.frequency].filter(Boolean).join(' · ')}
                  {m.endDate ? ` · ${medEndLabel(m).toLowerCase()}` : ''}
                </Callout.Text>
              </Callout.Root>
            ))}
          </Flex>
        </Card>
      </div>
    </Flex>
  )
}

function Stat({ icon: Icon, label, value, color, loading }) {
  return (
    <Card size="2">
      <Flex align="center" gap="3">
        <span className="icon-tile" data-color={color}><Icon size={20} aria-hidden="true" /></span>
        <Box>
          <Text as="div" size="2" color="gray">{label}</Text>
          <Skeleton loading={loading}>
            <Heading as="p" size="7">{value ?? 0}</Heading>
          </Skeleton>
        </Box>
      </Flex>
    </Card>
  )
}
