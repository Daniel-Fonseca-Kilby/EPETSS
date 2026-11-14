import { useState } from 'react'
import { Button, Dialog, Flex, Text } from '@radix-ui/themes'

// Diálogo con un formulario: junta los campos con FormData y llama a onSubmit
export default function FormDialog({ trigger, title, description, submitLabel = 'Guardar', onSubmit, children }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSubmit(Object.fromEntries(new FormData(e.currentTarget)))
      setOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) setError(null)
      }}
    >
      <Dialog.Trigger>{trigger}</Dialog.Trigger>
      <Dialog.Content maxWidth="500px">
        <Dialog.Title>{title}</Dialog.Title>
        {description && (
          <Dialog.Description size="2" color="gray" mb="4">
            {description}
          </Dialog.Description>
        )}
        <form onSubmit={handleSubmit}>
          <Flex direction="column" gap="3">
            {children}
            {error && (
              <Text color="red" size="2" role="alert">
                {error}
              </Text>
            )}
            <Flex gap="3" justify="end" mt="3">
              <Dialog.Close>
                <Button type="button" variant="soft" color="gray">
                  Cancelar
                </Button>
              </Dialog.Close>
              <Button type="submit" loading={saving}>
                {submitLabel}
              </Button>
            </Flex>
          </Flex>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <Text size="2" weight="medium">
        {label}{' '}
        {hint && (
          <Text color="gray" weight="regular">
            {hint}
          </Text>
        )}
      </Text>
      {children}
    </label>
  )
}

export const todayISO = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}
