import { Outlet, Route, Routes, Link } from 'react-router-dom'
import { Button, Flex, Heading, Text } from '@radix-ui/themes'
import { RequireAuth } from './AuthContext.jsx'
import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'
import PetRecord from './pages/PetRecord.jsx'
import NewPet, { EditPet } from './pages/NewPet.jsx'
import { Login, Register } from './pages/AuthPages.jsx'
import PublicPet from './pages/PublicPet.jsx'
import Profile from './pages/Profile.jsx'

function Layout() {
  return (
    <>
      <Header />
      <main className="page">
        <Outlet />
      </main>
    </>
  )
}

function NotFound() {
  return (
    <Flex direction="column" align="center" gap="3" py="9">
      <Heading size="8">404</Heading>
      <Text color="gray">Esta página no existe.</Text>
      <Button asChild variant="soft">
        <Link to="/">Volver al inicio</Link>
      </Button>
    </Flex>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Register />} />
      <Route path="/p/:publicId" element={<PublicPet />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/mascotas/nueva" element={<NewPet />} />
        <Route path="/mascotas/:id" element={<PetRecord />} />
        <Route path="/mascotas/:id/editar" element={<EditPet />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
