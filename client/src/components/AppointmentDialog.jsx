import { Grid, Select, TextField } from '@radix-ui/themes'
import { toast } from 'sonner'
import { api } from '../api.js'
import FormDialog, { Field, todayISO } from './FormDialog.jsx'

const REASONS = ['Control anual', 'Vacunación', 'Desparasitación', 'Consulta general', 'Baño y corte', 'Revisión dental', 'Cirugía']

export default function AppointmentDialog({ pets, trigger, onCreated }) {
  async function handleSubmit(data) {
    const date = new Date(`${data.date}T${data.time}`)
    if (date < new Date()) throw new Error('La cita tiene que ser en el futuro')
    const appointment = await api.createAppointment({ pet: data.pet, date, reason: data.reason, vet: data.vet })
    toast.success('Cita agendada', {
      description: `${appointment.pet.name} · ${date.toLocaleString('es-CR', { dateStyle: 'medium', timeStyle: 'short' })}`,
    })
    onCreated?.(appointment)
  }

  return (
    <FormDialog
      trigger={trigger}
      title="Agendar cita"
      description="La cita queda pendiente hasta que la veterinaria la confirme."
      submitLabel="Agendar"
      onSubmit={handleSubmit}
    >
      <Field label="Mascota">
        <Select.Root name="pet" defaultValue={pets.length === 1 ? pets[0]._id : undefined} required>
          <Select.Trigger placeholder="Elegir mascota…" />
          <Select.Content>
            {pets.map((p) => (
              <Select.Item key={p._id} value={p._id}>
                {p.name}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </Field>
      <Grid columns="2" gap="3">
        <Field label="Fecha">
          <TextField.Root type="date" name="date" min={todayISO()} required />
        </Field>
        <Field label="Hora">
          <TextField.Root type="time" name="time" defaultValue="09:00" required />
        </Field>
      </Grid>
      <Field label="Motivo">
        <TextField.Root name="reason" list="reasons" placeholder="Ej. Control anual" required />
        <datalist id="reasons">
          {REASONS.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
      </Field>
      <Field label="Veterinario(a)" hint="(opcional)">
        <TextField.Root name="vet" placeholder="Ej. Dra. Solís" />
      </Field>
    </FormDialog>
  )
}
