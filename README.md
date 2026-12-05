# Vigor & Vitality · Pets Health

Expediente clínico digital para mascotas (un "EDUS" para mascotas). Front en React (Vite + Radix Themes) y API en Express + MongoDB.

Publicado en https://e-pets.duckdns.org

```
client/   React + Vite: pantallas de Inicio y Expediente
server/   Express + Mongoose: API REST en /api
```

## Cómo correrlo

1. **Base de datos.** Necesitas MongoDB local o una base gratuita en MongoDB Atlas.
2. **Servidor** (en una terminal):
   ```bash
   cd server
   npm install
   cp .env.example .env      # en PowerShell: copy .env.example .env
   npm run seed              # BORRA todo y carga datos de ejemplo
                             # usuario demo: demo@epets.com / epets123
   npm run dev               # API en http://localhost:4000
   ```
3. **Front** (en otra terminal):
   ```bash
   cd client
   npm install
   npm run dev               # abre http://localhost:5173
   ```

## API

Todas las rutas, salvo las de `/api/auth`, piden el encabezado `Authorization: Bearer <token>`. Cada usuario solo ve sus propias mascotas y citas.

| Método | Ruta | Qué hace |
| --- | --- | --- |
| POST | `/api/auth/register` | Crear cuenta → `{ token, user }` |
| POST | `/api/auth/login` | Iniciar sesión → `{ token, user }` |
| GET | `/api/auth/me` | Usuario conectado |
| GET | `/api/pets` | Lista de mascotas |
| GET | `/api/pets/:id` | Expediente completo |
| POST | `/api/pets` | Registrar mascota |
| PUT / DELETE | `/api/pets/:id` | Editar / borrar mascota |
| POST | `/api/pets/:id/visits` | Agregar registro al historial |
| POST | `/api/pets/:id/vaccines` | Agregar vacuna |
| GET | `/api/appointments` | Próximas citas (`?pet=<id>` para filtrar) |
| POST / PATCH / DELETE | `/api/appointments[/:id]` | Crear / editar / borrar cita |
