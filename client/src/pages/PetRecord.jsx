import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertDialog, Badge, Box, Button, Callout, Card, DataList, DropdownMenu, Flex, Grid, Heading, IconButton,
  Select, Separator, Skeleton, Table, Tabs, Text, TextArea, TextField,
} from '@radix-ui/themes'
import {
  ArrowLeft, Cake, CalendarDays, CalendarPlus, Camera, CircleCheck, ClipboardList, FileDown, HeartPulse, Hospital,
  Microchip, Pencil, Pill, Plus, Scale, Stethoscope, Syringe, Trash2, TriangleAlert,
} from 'lucide-react'
import { resizeImage } from '../lib/image.js'
import ShareDialog, { publicUrlFor } from '../components/ShareDialog.jsx'
import SpeciesIcon from '../components/SpeciesIcon.jsx'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { api } from '../api.js'
import { age, formatDate, formatTime, isActiveMed, KIND_COLOR, medEndLabel, petStatus, vaccineStatus } from '../utils.js'
import PetAvatar from '../components/PetAvatar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import AppointmentDialog from '../components/AppointmentDialog.jsx'
import FormDialog, { Field, todayISO } from '../components/FormDialog.jsx'

const VISIT_TYPES = {
  Consulta: { icon: Stethoscope, color: 'blue' },
  Vacuna: { icon: Syringe, color: 'jade' },
  Procedimiento: { icon: HeartPulse, color: 'crimson' },
  Control: { icon: ClipboardList, color: 'amber' },
}
const VACCINES = ['Antirrábica', 'Quíntuple (DHPPi+L)', 'Séxtuple', 'Bordetella', 'Leptospirosis', 'Parvovirus', 'Moquillo', 'Influenza canina']

export default function PetRecord() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [pet, setPet] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [error, setError] = useState(null)
  const [makingPdf, setMakingPdf] = useState(false)

  useEffect(() => {
    Promise.all([api.getPet(id), api.getAppointments(id)])
      .then(([p, a]) => {
        setPet(p)
        setAppointments(a)
      })
      .catch((e) => setError(e.message))
  }, [id])

  const back = (
    <Button variant="ghost" color="gray" asChild style={{ alignSelf: 'flex-start' }}>
      <Link to="/"><ArrowLeft size={16} /> Mis mascotas</Link>
    </Button>
  )

  if (error) {
    return (
      <Flex direction="column" gap="4">
        {back}
        <Callout.Root color="red"><Callout.Icon><TriangleAlert size={16} /></Callout.Icon><Callout.Text>{error}</Callout.Text></Callout.Root>
      </Flex>
    )
  }
  if (!pet) {
    return (
      <Flex direction="column" gap="4">
        {back}
        <Skeleton height="220px" />
        <Skeleton height="360px" />
      </Flex>
    )
  }

  const lastWeight = pet.weights.at(-1)
  const visits = [...pet.visits].sort((a, b) => new Date(b.date) - new Date(a.date))

  async function downloadCard() {
    setMakingPdf(true)
    try {
      const { downloadVaccineCard } = await import('../lib/vaccineCard.js')
      await downloadVaccineCard(pet, pet.publicId ? publicUrlFor(pet.publicId) : null)
      toast.success('Carné descargado')
    } catch (e) {
      console.error(e)
      toast.error('No se pudo generar el PDF')
    } finally {
      setMakingPdf(false)
    }
  }

  async function handleDelete() {
    try {
      await api.deletePet(id)
      toast.success(`Se eliminó el expediente de ${pet.name}`)
      navigate('/')
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <Flex direction="column" gap="5" className="fade-in">
      {back}

      <Card size="3">
        <Flex gap="5" wrap="wrap" align="center">
          <AvatarEditor pet={pet} onSaved={setPet} />
          <Box flexGrow="1" minWidth="220px">
            <Flex align="center" gap="3" wrap="wrap">
              <Heading size="8" style={{ letterSpacing: '-0.03em' }}>{pet.name}</Heading>
              <StatusBadge status={petStatus(pet)} />
            </Flex>
            <Text as="p" color="gray" size="3" mt="1">
              <SpeciesIcon species={pet.species} size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              {[pet.species || 'Perro', pet.breed, pet.sex, pet.sterilized && (pet.sex === 'Macho' ? 'Esterilizado' : 'Esterilizada')].filter(Boolean).join(' · ') || 'Sin datos de raza'}
            </Text>
          </Box>
          <Flex gap="2" wrap="wrap">
            <Button variant="soft" asChild>
              <Link to={`/mascotas/${id}/editar`}><Pencil size={16} /> Editar</Link>
            </Button>
            <Button variant="soft" onClick={downloadCard} loading={makingPdf}><FileDown size={16} /> Carné PDF</Button>
            <ShareDialog pet={pet} onChange={(publicId) => setPet((p) => ({ ...p, publicId }))} />
            <AppointmentDialog
              pets={[pet]}
              onCreated={(a) => setAppointments((list) => [...list, a].sort((x, y) => new Date(x.date) - new Date(y.date)))}
              trigger={<Button variant="soft"><CalendarPlus size={16} /> Agendar cita</Button>}
            />
            <AlertDialog.Root>
              <AlertDialog.Trigger>
                <IconButton variant="soft" color="red" aria-label={`Eliminar a ${pet.name}`}><Trash2 size={16} /></IconButton>
              </AlertDialog.Trigger>
              <AlertDialog.Content maxWidth="420px">
                <AlertDialog.Title>¿Eliminar a {pet.name}?</AlertDialog.Title>
                <AlertDialog.Description size="2">
                  Se borrará su expediente completo y sus citas. Esta acción no se puede deshacer.
                </AlertDialog.Description>
                <Flex gap="3" mt="4" justify="end">
                  <AlertDialog.Cancel><Button variant="soft" color="gray">Cancelar</Button></AlertDialog.Cancel>
                  <AlertDialog.Action><Button color="red" onClick={handleDelete}>Eliminar</Button></AlertDialog.Action>
                </Flex>
              </AlertDialog.Content>
            </AlertDialog.Root>
          </Flex>
        </Flex>

        <Separator size="4" my="5" />

        <Grid columns={{ initial: '2', md: '4' }} gap="4">
          <Fact icon={Cake} label="Edad" value={age(pet.birthDate) || '—'} sub={pet.birthDate && formatDate(pet.birthDate)} />
          <Fact icon={Scale} label="Peso" value={lastWeight ? `${lastWeight.kg} kg` : '—'} sub={lastWeight && formatDate(lastWeight.date)} />
          <Fact icon={Microchip} label="Microchip" value={pet.microchip || '—'} />
          <Fact icon={Hospital} label="Veterinaria" value={pet.clinic || '—'} />
        </Grid>
      </Card>

      {pet.allergies.length > 0 && (
        <Callout.Root color="red" variant="surface">
          <Callout.Icon><TriangleAlert size={16} /></Callout.Icon>
          <Callout.Text><Text weight="bold">Alergias:</Text> {pet.allergies.join(', ')}</Callout.Text>
        </Callout.Root>
      )}

      <div className="two-col">
        <Card size="3" className="main-col">
          <Tabs.Root defaultValue="historial">
            <Tabs.List>
              <Tabs.Trigger value="historial">Historial <Count n={pet.visits.length} /></Tabs.Trigger>
              <Tabs.Trigger value="vacunas">Vacunas <Count n={pet.vaccines.length} /></Tabs.Trigger>
              <Tabs.Trigger value="tratamientos">Tratamientos <Count n={pet.medications.filter(isActiveMed).length} /></Tabs.Trigger>
              <Tabs.Trigger value="peso">Peso</Tabs.Trigger>
              <Tabs.Trigger value="citas">Citas <Count n={appointments.length} /></Tabs.Trigger>
            </Tabs.List>

            <Box pt="5">
              <Tabs.Content value="historial">
                <SectionHead title="Historial clínico" action={<VisitDialog petId={id} onSaved={setPet} />} />
                {visits.length === 0 && <Empty icon={Stethoscope} text="Todavía no hay consultas registradas." />}
                {visits.map((v) => {
                  const t = VISIT_TYPES[v.type] || VISIT_TYPES.Consulta
                  return (
                    <div key={v._id} className="tl-item">
                      <span className="icon-tile" data-color={t.color === 'jade' ? undefined : t.color} style={{ borderRadius: '50%', width: 40, height: 40 }}>
                        <t.icon size={18} aria-hidden="true" />
                      </span>
                      <Box pt="1">
                        <Flex gap="2" align="center" wrap="wrap">
                          <Heading as="h3" size="3">{v.title}</Heading>
                          <Badge color={t.color} variant="soft">{v.type}</Badge>
                          <Text size="1" color="gray" ml="auto">{formatDate(v.date)}</Text>
                        </Flex>
                        {v.notes && <Text as="p" size="2" mt="1">{v.notes}</Text>}
                        {v.vet && <Text as="p" size="1" color="gray" mt="1">{v.vet}</Text>}
                      </Box>
                    </div>
                  )
                })}
              </Tabs.Content>

              <Tabs.Content value="vacunas">
                <SectionHead title="Esquema de vacunación" action={<VaccineDialog petId={id} onSaved={setPet} />} />
                {pet.vaccines.length === 0 ? (
                  <Empty icon={Syringe} text="No hay vacunas registradas." />
                ) : (
                  <Table.Root variant="surface">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell>Vacuna</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>Aplicada</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>Próxima dosis</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>Estado</Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {pet.vaccines.map((v) => {
                        const s = vaccineStatus(v.nextDose)
                        return (
                          <Table.Row key={v._id} align="center">
                            <Table.RowHeaderCell><Text weight="medium">{v.name}</Text></Table.RowHeaderCell>
                            <Table.Cell>{formatDate(v.givenAt)}</Table.Cell>
                            <Table.Cell>{v.nextDose ? formatDate(v.nextDose) : '—'}</Table.Cell>
                            <Table.Cell><Badge color={KIND_COLOR[s.kind]} variant="soft" radius="full">{s.label}</Badge></Table.Cell>
                          </Table.Row>
                        )
                      })}
                    </Table.Body>
                  </Table.Root>
                )}
              </Tabs.Content>

              <Tabs.Content value="tratamientos">
                <SectionHead title="Medicamentos y tratamientos" action={<MedicationDialog petId={id} onSaved={setPet} />} />
                <MedicationsList pet={pet} onSaved={setPet} />
              </Tabs.Content>

              <Tabs.Content value="peso">
                <SectionHead title="Evolución del peso" action={<WeightDialog petId={id} onSaved={setPet} />} />
                <WeightChart weights={pet.weights} />
              </Tabs.Content>

              <Tabs.Content value="citas">
                <SectionHead title="Próximas citas" />
                {appointments.length === 0 && <Empty icon={CalendarDays} text="No hay citas programadas para esta mascota." />}
                {appointments.map((ap) => (
                  <div key={ap._id} className="list-row">
                    <span className="icon-tile" data-color="blue"><CalendarDays size={18} aria-hidden="true" /></span>
                    <Box flexGrow="1" minWidth="0">
                      <Text as="div" weight="medium">{ap.reason}</Text>
                      <Text as="div" size="2" color="gray">
                        {formatDate(ap.date, { weekday: 'long', day: 'numeric', month: 'long' })} · {formatTime(ap.date)}{ap.vet ? ` · ${ap.vet}` : ''}
                      </Text>
                    </Box>
                    <Badge color={ap.status === 'Confirmada' ? 'green' : 'amber'} variant="soft" radius="full">{ap.status}</Badge>
                  </div>
                ))}
              </Tabs.Content>
            </Box>
          </Tabs.Root>
        </Card>

        <Flex direction="column" gap="4" className="side-col">
          <Card size="3">
            <Heading as="h2" size="4" mb="4">Responsable</Heading>
            <DataList.Root orientation={{ initial: 'vertical', xs: 'horizontal' }} size="2">
              <DataList.Item>
                <DataList.Label minWidth="80px">Nombre</DataList.Label>
                <DataList.Value>{pet.owner?.name}</DataList.Value>
              </DataList.Item>
              <DataList.Item>
                <DataList.Label minWidth="80px">Correo</DataList.Label>
                <DataList.Value>{pet.owner?.email}</DataList.Value>
              </DataList.Item>
              <DataList.Item>
                <DataList.Label minWidth="80px">Teléfono</DataList.Label>
                <DataList.Value>{pet.owner?.phone || '—'}</DataList.Value>
              </DataList.Item>
            </DataList.Root>
          </Card>
          <VaccineSummary vaccines={pet.vaccines} />
        </Flex>
      </div>
    </Flex>
  )
}

function Fact({ icon: Icon, label, value, sub }) {
  return (
    <Flex gap="3" align="start" minWidth="0">
      <span className="icon-tile"><Icon size={18} aria-hidden="true" /></span>
      <Box minWidth="0">
        <Text as="div" size="1" color="gray">{label}</Text>
        <Text as="div" size="3" weight="bold" style={{ overflowWrap: 'anywhere' }}>{value}</Text>
        {sub && <Text as="div" size="1" color="gray">{sub}</Text>}
      </Box>
    </Flex>
  )
}

const Count = ({ n }) => (n ? <Badge ml="2" size="1" color="gray" variant="soft" radius="full">{n}</Badge> : null)

function SectionHead({ title, action }) {
  return (
    <Flex justify="between" align="center" gap="3" mb="4" wrap="wrap">
      <Heading as="h2" size="5">{title}</Heading>
      {action}
    </Flex>
  )
}

function Empty({ icon: Icon, text }) {
  return (
    <Flex direction="column" align="center" gap="2" py="7">
      <span className="icon-tile" style={{ background: 'var(--gray-a3)', color: 'var(--gray-10)' }}><Icon size={20} aria-hidden="true" /></span>
      <Text color="gray" size="2">{text}</Text>
    </Flex>
  )
}

function VaccineSummary({ vaccines }) {
  const counts = { ok: 0, warn: 0, danger: 0 }
  vaccines.forEach((v) => {
    const k = vaccineStatus(v.nextDose).kind
    if (k in counts) counts[k] += 1
  })
  const rows = [
    { k: 'ok', label: 'Al día' },
    { k: 'warn', label: 'Por vencer (30 días)' },
    { k: 'danger', label: 'Vencidas' },
  ]
  return (
    <Card size="3">
      <Heading as="h2" size="4" mb="3">Vacunas</Heading>
      <Flex direction="column" gap="2">
        {rows.map(({ k, label }) => (
          <Flex key={k} justify="between" align="center">
            <Text size="2">{label}</Text>
            <Badge color={KIND_COLOR[k]} variant={counts[k] ? 'solid' : 'soft'} radius="full">{counts[k]}</Badge>
          </Flex>
        ))}
      </Flex>
    </Card>
  )
}

function WeightChart({ weights }) {
  if (weights.length === 0) return <Empty icon={Scale} text="Agrega la primera medición de peso." />
  const data = weights.map((w) => ({ label: formatDate(w.date, { day: 'numeric', month: 'short' }), kg: w.kg }))
  const first = weights[0].kg
  const last = weights.at(-1).kg
  const diff = +(last - first).toFixed(1)

  return (
    <Box>
      <Flex gap="5" mb="4" wrap="wrap">
        <Box>
          <Text as="div" size="1" color="gray">Actual</Text>
          <Heading as="p" size="6">{last} kg</Heading>
        </Box>
        {weights.length > 1 && (
          <Box>
            <Text as="div" size="1" color="gray">Cambio desde el primer control</Text>
            <Heading as="p" size="6">{diff > 0 ? '+' : ''}{diff} kg</Heading>
          </Box>
        )}
      </Flex>
      <div role="img" aria-label={`Peso en ${weights.length} controles: de ${first} a ${last} kg`} style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
            <defs>
              <linearGradient id="weight-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7E9A5E" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#7E9A5E" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#8A948F" strokeOpacity={0.25} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#7B8681' }} dy={6} />
            <YAxis domain={['dataMin - 1', 'dataMax + 1']} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#7B8681' }} tickFormatter={(v) => Math.round(v)} width={44} />
            <ChartTooltip
              contentStyle={{ background: 'var(--color-panel-solid)', border: '1px solid var(--gray-a5)', borderRadius: 10, fontSize: 13 }}
              labelStyle={{ color: 'var(--gray-11)' }}
              formatter={(v) => [`${v} kg`, 'Peso']}
            />
            <Area type="monotone" dataKey="kg" stroke="#7E9A5E" strokeWidth={2.5} fill="url(#weight-fill)" dot={{ r: 4, fill: '#7E9A5E', strokeWidth: 0 }} activeDot={{ r: 6 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Box>
  )
}

function AvatarEditor({ pet, onSaved }) {
  const [busy, setBusy] = useState(false)
  const inputId = `photo-${pet._id}`

  async function save(photo) {
    setBusy(true)
    try {
      onSaved(await api.setPhoto(pet._id, photo))
      toast.success(photo ? 'Foto actualizada' : 'Foto eliminada')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      await save(await resizeImage(file))
    } catch (err) {
      toast.error(err.message)
    }
  }

  const openPicker = () => document.getElementById(inputId).click()

  return (
    <div className="avatar-edit">
      <PetAvatar pet={pet} size={96} />
      <input id={inputId} className="visually-hidden" type="file" accept="image/*" onChange={pick} tabIndex={-1} />
      {pet.photo ? (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <IconButton className="photo-btn" size="1" radius="full" loading={busy} aria-label="Opciones de la foto"><Camera size={14} /></IconButton>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={openPicker}>Cambiar foto</DropdownMenu.Item>
            <DropdownMenu.Item color="red" onSelect={() => save(null)}>Quitar foto</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      ) : (
        <IconButton className="photo-btn" size="1" radius="full" loading={busy} onClick={openPicker} aria-label="Subir foto">
          <Camera size={14} />
        </IconButton>
      )}
    </div>
  )
}

function MedicationsList({ pet, onSaved }) {
  const active = pet.medications.filter(isActiveMed)
  const past = pet.medications.filter((m) => !isActiveMed(m)).sort((a, b) => new Date(b.endDate) - new Date(a.endDate))

  async function run(action, message) {
    try {
      onSaved(await action())
      toast.success(message)
    } catch (e) {
      toast.error(e.message)
    }
  }

  if (pet.medications.length === 0) return <Empty icon={Pill} text="No hay medicamentos ni tratamientos registrados." />

  const row = (m, isActive) => (
    <div key={m._id} className="list-row" style={{ opacity: isActive ? 1 : 0.75 }}>
      <span className="icon-tile" data-color={isActive ? 'blue' : undefined} style={isActive ? undefined : { background: 'var(--gray-a3)', color: 'var(--gray-10)' }}>
        <Pill size={18} aria-hidden="true" />
      </span>
      <Box flexGrow="1" minWidth="0">
        <Text as="div" weight="medium">{m.name}</Text>
        <Text as="div" size="2" color="gray">{[m.dose, m.frequency].filter(Boolean).join(' · ') || 'Sin dosis indicada'}</Text>
        <Text as="div" size="1" color="gray">
          Desde {formatDate(m.startDate, { day: 'numeric', month: 'short' })} · {medEndLabel(m)}{m.notes ? ` · ${m.notes}` : ''}
        </Text>
      </Box>
      {isActive && (
        <Button size="1" variant="soft" onClick={() => run(() => api.finishMedication(pet._id, m._id), `${m.name} terminado`)}>
          <CircleCheck size={14} /> Terminar
        </Button>
      )}
      <IconButton size="1" variant="ghost" color="gray" aria-label={`Eliminar ${m.name}`} onClick={() => run(() => api.deleteMedication(pet._id, m._id), 'Tratamiento eliminado')}>
        <Trash2 size={14} />
      </IconButton>
    </div>
  )

  return (
    <Flex direction="column" gap="4">
      <Box>
        <Text as="div" size="2" weight="bold" mb="1">Activos</Text>
        {active.length ? active.map((m) => row(m, true)) : <Text size="2" color="gray">Ningún tratamiento activo.</Text>}
      </Box>
      {past.length > 0 && (
        <Box>
          <Text as="div" size="2" weight="bold" mb="1" color="gray">Finalizados</Text>
          {past.map((m) => row(m, false))}
        </Box>
      )}
    </Flex>
  )
}

const FREQUENCIES = ['Cada 8 horas', 'Cada 12 horas', 'Cada 24 horas', 'Cada 48 horas', 'Una vez por semana', 'Una vez al mes', 'Dosis única']

function MedicationDialog({ petId, onSaved }) {
  return (
    <FormDialog
      trigger={addButton('Agregar tratamiento')}
      title="Nuevo medicamento o tratamiento"
      description="Mientras esté activo aparecerá en los recordatorios del inicio."
      onSubmit={async (data) => {
        if (data.endDate && data.endDate < data.startDate) throw new Error('La fecha de fin no puede ser antes del inicio')
        onSaved(await api.addMedication(petId, data))
        toast.success(`${data.name} agregado`)
      }}
    >
      <Field label="Medicamento"><TextField.Root name="name" placeholder="Ej. Apoquel, Amoxicilina, Omega 3" required /></Field>
      <Grid columns="2" gap="3">
        <Field label="Dosis"><TextField.Root name="dose" placeholder="Ej. 1 tableta, 5 ml" /></Field>
        <Field label="Frecuencia">
          <TextField.Root name="frequency" list="med-frequencies" placeholder="Ej. Cada 12 horas" />
          <datalist id="med-frequencies">{FREQUENCIES.map((f) => <option key={f} value={f} />)}</datalist>
        </Field>
        <Field label="Inicio"><TextField.Root type="date" name="startDate" defaultValue={todayISO()} required /></Field>
        <Field label="Fin" hint="(opcional)"><TextField.Root type="date" name="endDate" /></Field>
      </Grid>
      <Field label="Notas"><TextArea name="notes" rows={2} placeholder="Motivo, indicaciones…" /></Field>
    </FormDialog>
  )
}

const addButton = (label) => <Button size="2"><Plus size={16} /> {label}</Button>

function VisitDialog({ petId, onSaved }) {
  return (
    <FormDialog
      trigger={addButton('Nuevo registro')}
      title="Nuevo registro clínico"
      description="Consulta, vacuna, procedimiento o control."
      onSubmit={async (data) => {
        onSaved(await api.addVisit(petId, data))
        toast.success('Registro agregado al historial')
      }}
    >
      <Grid columns="2" gap="3">
        <Field label="Fecha"><TextField.Root type="date" name="date" defaultValue={todayISO()} max={todayISO()} required /></Field>
        <Field label="Tipo">
          <Select.Root name="type" defaultValue="Consulta">
            <Select.Trigger />
            <Select.Content>
              {Object.keys(VISIT_TYPES).map((t) => <Select.Item key={t} value={t}>{t}</Select.Item>)}
            </Select.Content>
          </Select.Root>
        </Field>
      </Grid>
      <Field label="Motivo"><TextField.Root name="title" placeholder="Ej. Otitis, control anual…" required /></Field>
      <Field label="Veterinario(a)"><TextField.Root name="vet" placeholder="Ej. Dra. Solís" /></Field>
      <Field label="Notas"><TextArea name="notes" rows={3} placeholder="Diagnóstico, tratamiento, indicaciones…" /></Field>
    </FormDialog>
  )
}

function VaccineDialog({ petId, onSaved }) {
  return (
    <FormDialog
      trigger={addButton('Agregar vacuna')}
      title="Agregar vacuna"
      description="Si tiene refuerzo, te recordaremos cuando esté por vencer."
      onSubmit={async (data) => {
        onSaved(await api.addVaccine(petId, data))
        toast.success(`${data.name} agregada`)
      }}
    >
      <Field label="Vacuna">
        <TextField.Root name="name" list="vaccine-names" placeholder="Ej. Antirrábica" required />
        <datalist id="vaccine-names">{VACCINES.map((v) => <option key={v} value={v} />)}</datalist>
      </Field>
      <Grid columns="2" gap="3">
        <Field label="Aplicada"><TextField.Root type="date" name="givenAt" defaultValue={todayISO()} max={todayISO()} required /></Field>
        <Field label="Próxima dosis" hint="(opcional)"><TextField.Root type="date" name="nextDose" /></Field>
      </Grid>
    </FormDialog>
  )
}

function WeightDialog({ petId, onSaved }) {
  return (
    <FormDialog
      trigger={addButton('Registrar peso')}
      title="Registrar peso"
      onSubmit={async (data) => {
        onSaved(await api.addWeight(petId, { date: data.date, kg: Number(data.kg) }))
        toast.success(`Peso registrado: ${data.kg} kg`)
      }}
    >
      <Grid columns="2" gap="3">
        <Field label="Fecha"><TextField.Root type="date" name="date" defaultValue={todayISO()} max={todayISO()} required /></Field>
        <Field label="Peso (kg)"><TextField.Root type="number" name="kg" min="0.1" step="0.1" required /></Field>
      </Grid>
    </FormDialog>
  )
}
