import { useEffect, useState } from 'react'
import { Button, Callout, Dialog, Flex, IconButton, Text, TextField, Tooltip } from '@radix-ui/themes'
import { Check, Copy, Download, EyeOff, Globe, QrCode } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../api.js'

export const publicUrlFor = (publicId) => `${window.location.origin}/p/${publicId}`

// Ficha pública con QR: para la placa del collar o para mostrarla en la veterinaria
export default function ShareDialog({ pet, onChange }) {
  const [busy, setBusy] = useState(false)
  const [qr, setQr] = useState(null)
  const [copied, setCopied] = useState(false)
  const url = pet.publicId ? publicUrlFor(pet.publicId) : null

  useEffect(() => {
    if (!url) return
    let cancelled = false
    import('qrcode')
      .then((m) => m.default.toDataURL(url, { margin: 1, width: 480, color: { dark: '#2D3428' } }))
      .then((data) => !cancelled && setQr(data))
      .catch(() => !cancelled && toast.error('No se pudo generar el QR. Recarga la página e intenta de nuevo.'))
    return () => {
      cancelled = true
    }
  }, [url])

  async function enable() {
    setBusy(true)
    try {
      const { publicId } = await api.sharePet(pet._id)
      onChange(publicId)
      toast.success('Ficha pública activada')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setBusy(true)
    try {
      await api.unsharePet(pet._id)
      onChange(undefined)
      setQr(null)
      toast('Ficha pública desactivada', { description: 'El QR y el enlace anteriores ya no funcionan.' })
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger>
        <Button variant="soft"><QrCode size={16} /> Ficha y QR</Button>
      </Dialog.Trigger>
      <Dialog.Content maxWidth="440px">
        <Dialog.Title>Ficha pública de {pet.name}</Dialog.Title>
        {!url ? (
          <Flex direction="column" gap="4">
            <Text as="p" size="2" color="gray">
              Crea un enlace y un código QR con los datos básicos de {pet.name}: foto, alergias, vacunas y tu nombre y
              teléfono, para que te contacten si se pierde. Ponlo en la placa del collar o muéstralo en la veterinaria.
            </Text>
            <Callout.Root size="1" color="amber" variant="surface">
              <Callout.Text>Cualquiera que tenga el enlace o escanee el QR podrá ver esa información. Puedes desactivarla cuando quieras.</Callout.Text>
            </Callout.Root>
            <Flex justify="end" gap="3">
              <Dialog.Close><Button variant="soft" color="gray">Cancelar</Button></Dialog.Close>
              <Button onClick={enable} loading={busy}><Globe size={16} /> Activar ficha pública</Button>
            </Flex>
          </Flex>
        ) : (
          <Flex direction="column" gap="4" align="center">
            <div style={{ background: '#fff', padding: 12, borderRadius: 16, border: '1px solid var(--gray-a5)' }}>
              {qr ? <img src={qr} alt={`Código QR de la ficha de ${pet.name}`} width="220" height="220" style={{ display: 'block' }} /> : <div style={{ width: 220, height: 220 }} />}
            </div>
            <Flex gap="2" width="100%">
              <TextField.Root value={url} readOnly style={{ flex: 1 }} aria-label="Enlace de la ficha pública" />
              <Tooltip content={copied ? 'Copiado' : 'Copiar enlace'}>
                <IconButton variant="soft" onClick={copy} aria-label="Copiar enlace">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </IconButton>
              </Tooltip>
            </Flex>
            <Flex gap="3" wrap="wrap" justify="center">
              <Button asChild variant="soft">
                <a href={qr || undefined} download={`qr-${pet.name}.png`}><Download size={16} /> Descargar QR</a>
              </Button>
              <Button asChild variant="soft">
                <a href={url} target="_blank" rel="noreferrer"><Globe size={16} /> Abrir ficha</a>
              </Button>
              <Button variant="soft" color="red" onClick={disable} loading={busy}><EyeOff size={16} /> Desactivar</Button>
            </Flex>
          </Flex>
        )}
      </Dialog.Content>
    </Dialog.Root>
  )
}
