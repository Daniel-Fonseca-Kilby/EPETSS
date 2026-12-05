import { Avatar, DropdownMenu, Flex, IconButton, Text, Tooltip } from '@radix-ui/themes'
import { LogOut, Moon, PawPrint, Plus, Sun, UserRound } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'
import { useAppearance } from '../theme.jsx'

const initials = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

export function Brand() {
  const { appearance } = useAppearance()
  return (
    <Link to="/" className="brand" aria-label="Vigor & Vitality Pets Health, inicio">
      <img src={appearance === 'dark' ? '/brand/mark-light.png' : '/brand/mark.png'} alt="" />
      <span className="brand-text" aria-hidden="true">
        <span className="brand-name">Vigor &amp; Vitality</span>
        <span className="brand-script">Pets Health</span>
      </span>
    </Link>
  )
}

export default function Header() {
  const { user, logout } = useAuth()
  const { appearance, toggle } = useAppearance()
  const navigate = useNavigate()
  const dark = appearance === 'dark'

  return (
    <header className="app-header">
      <div className="header-inner">
        <Brand />
        <nav aria-label="Principal" className="nav">
          <NavLink to="/" end>
            <PawPrint size={17} aria-hidden="true" /> Mis mascotas
          </NavLink>
          <NavLink to="/mascotas/nueva">
            <Plus size={17} aria-hidden="true" /> Registrar mascota
          </NavLink>
        </nav>
        <Flex align="center" gap="3">
          <Tooltip content={dark ? 'Modo claro' : 'Modo oscuro'}>
            <IconButton variant="ghost" color="gray" size="3" onClick={toggle} aria-label={dark ? 'Activar modo claro' : 'Activar modo oscuro'}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
          </Tooltip>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <button type="button" className="avatar-btn" aria-label="Menú de la cuenta">
                <Avatar fallback={initials(user.name)} radius="full" size="2" variant="solid" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end" sideOffset={6}>
              <Flex direction="column" px="3" py="2">
                <Text size="2" weight="bold">
                  {user.name}
                </Text>
                <Text size="1" color="gray">
                  {user.email}
                </Text>
              </Flex>
              <DropdownMenu.Separator />
              <DropdownMenu.Item onSelect={() => navigate('/perfil')}>
                <UserRound size={15} /> Mi perfil
              </DropdownMenu.Item>
              <DropdownMenu.Item
                color="red"
                onSelect={() => {
                  logout()
                  navigate('/login')
                }}
              >
                <LogOut size={15} /> Cerrar sesión
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Flex>
      </div>
    </header>
  )
}
