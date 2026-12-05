import { useRef, useState } from 'react'
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Callout, Flex, Heading, Link, Text, TextField } from '@radix-ui/themes'
import { CalendarDays, Info, Lock, Mail, PawPrint, Phone, Stethoscope, Syringe, User } from 'lucide-react'
import { useAuth } from '../AuthContext.jsx'
import { Field } from '../components/FormDialog.jsx'
import { useAppearance } from '../theme.jsx'

function AuthLayout({ title, subtitle, children, footer }) {
  const { appearance } = useAppearance()
  return (
    <div className="auth">
      <aside className="auth-art">
        <img className="auth-logo" src="/brand/logo-light.png" alt="Vigor & Vitality Pets Health" />
        <div>
          <h2>
            El expediente de tu mascota, <em>siempre a mano.</em>
          </h2>
          <ul className="features">
            <li>
              <span className="ico"><Syringe size={20} aria-hidden="true" /></span>
              Vacunas con recordatorios antes de que venzan
            </li>
            <li>
              <span className="ico"><Stethoscope size={20} aria-hidden="true" /></span>
              Historial de consultas, procedimientos y peso
            </li>
            <li>
              <span className="ico"><CalendarDays size={20} aria-hidden="true" /></span>
              Citas con tu veterinaria en un solo lugar
            </li>
          </ul>
        </div>
        <Text size="2" style={{ color: '#B9C2AC' }}>Salud y bienestar para quienes nos acompañan.</Text>
        <PawPrint className="paw-deco" size={340} style={{ right: -70, bottom: -60, transform: 'rotate(-18deg)' }} aria-hidden="true" />
        <PawPrint className="paw-deco" size={140} style={{ right: 210, top: 90, transform: 'rotate(24deg)' }} aria-hidden="true" />
      </aside>

      <section className="auth-form">
        <div className="auth-box fade-in">
          <div className="auth-mobile-brand">
            <img src={appearance === 'dark' ? '/brand/logo-light.png' : '/brand/logo.png'} alt="Vigor & Vitality Pets Health" />
          </div>
          <Heading size="7" mb="1">{title}</Heading>
          <Text as="p" color="gray" mb="5">{subtitle}</Text>
          {children}
          <Text as="p" size="2" mt="5" align="center" color="gray">{footer}</Text>
        </div>
      </section>
    </div>
  )
}

function useAuthForm(action) {
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    setSending(true)
    try {
      await action(Object.fromEntries(new FormData(e.currentTarget)))
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.message)
      setSending(false)
    }
  }
  return { error, sending, onSubmit }
}

const Icon = ({ as: I }) => (
  <TextField.Slot>
    <I size={16} aria-hidden="true" />
  </TextField.Slot>
)

export function Login() {
  const { user, login } = useAuth()
  const formRef = useRef(null)
  const { error, sending, onSubmit } = useAuthForm((d) => login(d.email, d.password))
  if (user) return <Navigate to="/" replace />

  function fillDemo() {
    formRef.current.email.value = 'demo@epets.com'
    formRef.current.password.value = 'epets123'
  }

  return (
    <AuthLayout
      title="Bienvenido de vuelta"
      subtitle="Inicia sesión para ver el expediente de tus mascotas."
      footer={<>¿No tienes cuenta? <Link asChild weight="medium"><RouterLink to="/registro">Crear una cuenta</RouterLink></Link></>}
    >
      <form ref={formRef} onSubmit={onSubmit}>
        <Flex direction="column" gap="4">
          <Field label="Correo">
            <TextField.Root size="3" type="email" name="email" autoComplete="email" placeholder="tu@correo.com" required>
              <Icon as={Mail} />
            </TextField.Root>
          </Field>
          <Field label="Contraseña">
            <TextField.Root size="3" type="password" name="password" autoComplete="current-password" required>
              <Icon as={Lock} />
            </TextField.Root>
          </Field>
          {error && <Callout.Root color="red" size="1" role="alert"><Callout.Text>{error}</Callout.Text></Callout.Root>}
          <Button size="3" type="submit" loading={sending}>Entrar</Button>
          <Callout.Root variant="surface" size="1">
            <Callout.Icon><Info size={16} /></Callout.Icon>
            <Callout.Text>
              ¿Solo quieres verlo? <Link asChild weight="medium"><button type="button" onClick={fillDemo} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit' }}>Usar la cuenta demo</button></Link>
            </Callout.Text>
          </Callout.Root>
        </Flex>
      </form>
    </AuthLayout>
  )
}

export function Register() {
  const { user, register } = useAuth()
  const { error, sending, onSubmit } = useAuthForm((d) => {
    if (d.password !== d.password2) throw new Error('Las contraseñas no coinciden')
    return register({ name: d.name, email: d.email, phone: d.phone, password: d.password })
  })
  if (user) return <Navigate to="/" replace />

  return (
    <AuthLayout
      title="Crea tu cuenta"
      subtitle="Registra a tus mascotas y lleva su historial clínico."
      footer={<>¿Ya tienes cuenta? <Link asChild weight="medium"><RouterLink to="/login">Inicia sesión</RouterLink></Link></>}
    >
      <form onSubmit={onSubmit}>
        <Flex direction="column" gap="4">
          <Field label="Nombre completo">
            <TextField.Root size="3" name="name" autoComplete="name" required><Icon as={User} /></TextField.Root>
          </Field>
          <Field label="Correo">
            <TextField.Root size="3" type="email" name="email" autoComplete="email" required><Icon as={Mail} /></TextField.Root>
          </Field>
          <Field label="Teléfono" hint="(opcional)">
            <TextField.Root size="3" type="tel" name="phone" autoComplete="tel"><Icon as={Phone} /></TextField.Root>
          </Field>
          <Flex gap="3" direction={{ initial: 'column', sm: 'row' }}>
            <Field label="Contraseña">
              <TextField.Root size="3" type="password" name="password" autoComplete="new-password" minLength={6} placeholder="Mínimo 6" required />
            </Field>
            <Field label="Repítela">
              <TextField.Root size="3" type="password" name="password2" autoComplete="new-password" minLength={6} required />
            </Field>
          </Flex>
          {error && <Callout.Root color="red" size="1" role="alert"><Callout.Text>{error}</Callout.Text></Callout.Root>}
          <Button size="3" type="submit" loading={sending}>Crear cuenta</Button>
        </Flex>
      </form>
    </AuthLayout>
  )
}
