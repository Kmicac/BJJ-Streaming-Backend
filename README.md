# 🥋 BJJ Streaming Backend

> Backend completo para plataforma de streaming inteligente de Jiu-Jitsu construido con NestJS, PostgreSQL, Redis, Kafka y Docker.

## 🎯 Características Principales

- 📹 **Gestión de Videos** - CRUD completo de videos de BJJ
- ✂️ **Clips Inteligentes** - Crear y gestionar segmentos de videos
- 🥋 **Base de Datos de Atletas** - Perfiles completos con estadísticas
- 🏆 **Gestión de Eventos** - Torneos y campeonatos organizados
- 🔍 **Búsqueda Avanzada** - Full-text search en todos los contenidos
- 📥 **Ingesta Automática de YouTube** - Descarga y procesa videos automáticamente
- 🤖 **IA para Detección** - OCR y análisis de audio (próximamente)
- 🔐 **Autenticación JWT** - Control de acceso basado en roles
- ⚡ **Procesamiento Asíncrono** - Workers BullMQ para tareas pesadas
- 📡 **Sistema de Eventos** - Kafka para comunicación event-driven

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────┐
│                    NESTJS BACKEND                        │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────────────────────────────────────┐      │
│  │         REST API (NestJS)                    │      │
│  │  - Authentication & Authorization            │      │
│  │  - Videos CRUD                               │      │
│  │  - Clips CRUD                                │      │
│  │  - Athletes CRUD                             │      │
│  │  - Events CRUD                               │      │
│  │  - Advanced Search                           │      │
│  │  - Video Ingestion (NEW!)                    │      │
│  └──────────────┬───────────────────────────────┘      │
│                 │                                        │
│                 ▼                                        │
│  ┌──────────────────────────────────────────────┐      │
│  │      BullMQ Workers (Background Jobs)        │      │
│  │  - Video Download Worker                     │      │
│  │  - Video Processing Worker (Future)          │      │
│  │  - Clip Generation Worker (Future)           │      │
│  └──────────────────────────────────────────────┘      │
│                                                          │
└─────────────────────────────────────────────────────────┘
           │                    │                 │
           ▼                    ▼                 ▼
    ┌──────────┐        ┌──────────┐      ┌──────────┐
    │PostgreSQL│        │  Redis   │      │  Kafka   │
    │  (Data)  │        │ (Queue)  │      │ (Events) │
    └──────────┘        └──────────┘      └──────────┘
```

## 🛠️ Stack Tecnológico

### Backend
- **NestJS 10.x** - Framework progresivo de Node.js
- **TypeScript** - Tipado estático
- **Prisma 5.x** - ORM moderno

### Bases de Datos
- **PostgreSQL 16** - Base de datos principal
- **Redis 7** - Cache y backend de colas
- **Kafka** - Event streaming (opcional)

### Procesamiento de Video
- **yt-dlp** - Descarga de videos de YouTube
- **FFmpeg** - Procesamiento de video
- **BullMQ** - Cola de trabajos para procesamiento en background

### Autenticación & Seguridad
- **JWT** - JSON Web Tokens
- **bcrypt** - Hashing de contraseñas
- **Helmet** - Headers de seguridad

### Documentación
- **Swagger/OpenAPI** - Documentación interactiva en `/api/docs`

## 📋 Prerequisitos

- **Node.js** >= 18.x
- **pnpm** >= 8.x (recomendado) o npm
- **Docker** & Docker Compose
- **yt-dlp** - Instalado en el sistema
- **FFmpeg** - Instalado en el sistema

## 🚀 Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd bjj-streaming-backend
```

### 2. Instalar dependencias

```bash
pnpm install
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` con tu configuración:

```env
# Database
DATABASE_URL="postgresql://bjj_user:bjj_password@localhost:5432/bjj_streaming"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Kafka (Optional)
KAFKA_BROKERS=localhost:9092

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRATION=7d

# Server
PORT=3000
NODE_ENV=development
```

### 4. Levantar infraestructura con Docker

```bash
docker compose up -d
```

Esto levanta:
- PostgreSQL (puerto 5432)
- Redis (puerto 6379)
- Kafka (puerto 9092)
- Zookeeper (puerto 2181)

Verifica que estén corriendo:
```bash
docker compose ps
```

### 5. Ejecutar migraciones de base de datos

```bash
pnpm prisma migrate dev
```

### 6. Poblar base de datos con datos iniciales

```bash
pnpm prisma db seed
```

Esto crea:
- 1 usuario admin (`admin@bjjstreaming.com` / `Admin123456`)
- 4 atletas de ejemplo
- 2 eventos de ejemplo

### 7. Instalar dependencias del sistema

#### yt-dlp (Descargador de YouTube)
```bash
sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
sudo chmod a+rx /usr/local/bin/yt-dlp
```

Verifica:
```bash
yt-dlp --version
```

#### FFmpeg (Procesamiento de video)
```bash
sudo apt update
sudo apt install ffmpeg -y
```

Verifica:
```bash
ffmpeg -version
```

### 8. Iniciar el servidor de desarrollo

```bash
pnpm run start:dev
```

El servidor estará disponible en `http://localhost:3000`

### 9. Acceder a la documentación Swagger

```
http://localhost:3000/api/docs
```

## 📚 API Endpoints

### 🔐 Autenticación

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Registrar usuario | Público |
| POST | `/auth/login` | Login | Público |
| GET | `/auth/profile` | Obtener perfil | Requerido |
| PATCH | `/auth/change-password` | Cambiar contraseña | Requerido |

### 📥 Video Ingestion (NUEVO!)

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/video-ingestion/youtube` | Descargar video de YouTube | Admin/Mod |
| GET | `/video-ingestion` | Listar todas las ingestas | Admin/Mod |
| GET | `/video-ingestion/:id` | Ver estado de ingesta | Admin/Mod |
| GET | `/video-ingestion/video/:videoId` | Ver ingesta por video ID | Admin/Mod |
| PATCH | `/video-ingestion/:id/cancel` | Cancelar descarga | Admin/Mod |
| PATCH | `/video-ingestion/:id/retry` | Reintentar descarga fallida | Admin/Mod |
| DELETE | `/video-ingestion/:id` | Eliminar ingesta | Admin |

### 🎥 Videos

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/videos` | Listar videos | Público |
| GET | `/videos/:id` | Obtener video | Público |
| POST | `/videos` | Crear video | Admin/Mod |
| PATCH | `/videos/:id` | Actualizar video | Admin/Mod |
| DELETE | `/videos/:id` | Eliminar video | Admin |

### ✂️ Clips

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/clips` | Listar clips | Público |
| GET | `/clips/:id` | Obtener clip | Público |
| POST | `/clips` | Crear clip | Admin/Mod |
| PATCH | `/clips/:id` | Actualizar clip | Admin/Mod |
| DELETE | `/clips/:id` | Eliminar clip | Admin |

### 🥋 Atletas

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/athletes` | Listar atletas | Público |
| GET | `/athletes/:id` | Obtener atleta | Público |
| GET | `/athletes/search?name=Gordon` | Buscar atletas | Público |
| GET | `/athletes/:id/statistics` | Estadísticas del atleta | Público |
| POST | `/athletes` | Crear atleta | Admin/Mod |

### 🏆 Eventos

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/events` | Listar eventos | Público |
| GET | `/events/upcoming` | Próximos eventos | Público |
| GET | `/events/past` | Eventos pasados | Público |
| GET | `/events/:id/statistics` | Estadísticas del evento | Público |
| POST | `/events` | Crear evento | Admin/Mod |

### 🔍 Búsqueda

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/search?q=Gordon Ryan` | Búsqueda global | Público |
| GET | `/search/advanced` | Búsqueda avanzada con filtros | Público |
| GET | `/search/autocomplete?q=Gord` | Autocompletar | Público |
| GET | `/search/popular` | Búsquedas populares | Público |

## 📥 Ejemplo: Descargar Video de YouTube

### 1. Login como Admin

```bash
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@bjjstreaming.com",
  "password": "Admin123456"
}
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGc...",
    "user": {
      "role": "admin"
    }
  }
}
```

### 2. Iniciar Descarga

```bash
POST /api/v1/video-ingestion/youtube
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "youtubeUrl": "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  "title": "Video de prueba",
  "description": "Descripción del video"
}
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "video": {
      "id": "460a7511-...",
      "status": "pending"
    },
    "ingestion": {
      "id": "11034fad-...",
      "status": "PENDING",
      "progress": 0
    }
  }
}
```

### 3. Monitorear Progreso

```bash
GET /api/v1/video-ingestion/11034fad-...
Authorization: Bearer YOUR_TOKEN
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "status": "DOWNLOADING",
    "progress": 65,
    "startedAt": "2025-12-02T04:00:00Z"
  }
}
```

### 4. Video Descargado

```json
{
  "status": "DOWNLOADED",
  "progress": 100,
  "originalPath": "/path/to/video.mp4",
  "fileSize": 32894124,
  "completedAt": "2025-12-02T04:03:53Z"
}
```

## 📦 Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `pnpm start` | Iniciar servidor de producción |
| `pnpm start:dev` | Iniciar en modo desarrollo (watch) |
| `pnpm build` | Compilar para producción |
| `pnpm prisma:generate` | Generar Prisma Client |
| `pnpm prisma:migrate` | Ejecutar migraciones |
| `pnpm prisma:seed` | Poblar base de datos |
| `pnpm prisma:studio` | Abrir Prisma Studio (GUI) |
| `pnpm test` | Ejecutar tests |
| `pnpm lint` | Ejecutar ESLint |

## 🐳 Comandos Docker

```bash
# Iniciar todos los servicios
docker compose up -d

# Ver logs
docker compose logs -f

# Detener servicios
docker compose down

# Limpiar todo (incluyendo volúmenes)
docker compose down -v

# Ver estado de contenedores
docker compose ps
```

## 📁 Estructura del Proyecto

```
bjj-streaming-backend/
├── src/
│   ├── modules/
│   │   ├── auth/              # Autenticación
│   │   ├── videos/            # Gestión de videos
│   │   ├── clips/             # Gestión de clips
│   │   ├── athletes/          # Perfiles de atletas
│   │   ├── events/            # Eventos y torneos
│   │   ├── search/            # Búsqueda avanzada
│   │   ├── video-ingestion/   # Sistema de descarga (NUEVO!)
│   │   ├── processing/        # Workers background
│   │   └── kafka/             # Event streaming
│   ├── config/                # Configuración
│   ├── common/                # Utilidades compartidas
│   └── main.ts                # Entry point
├── prisma/
│   ├── schema.prisma          # Esquema de BD
│   ├── migrations/            # Migraciones
│   └── seed.ts                # Datos iniciales
├── temp/
│   └── downloads/             # Videos descargados
├── docker-compose.yml         # Servicios Docker
├── .env                       # Variables de entorno
└── README.md                  # Esta documentación
```

## 🔮 Roadmap

### ✅ Fase 1: Plataforma Core (Completado)
- [x] CRUD de videos, clips, atletas, eventos
- [x] Sistema de autenticación
- [x] Búsqueda avanzada
- [x] Ingesta automática de YouTube
- [x] Procesamiento en background con BullMQ

### 🚧 Fase 2: Procesamiento con IA (En progreso)
- [ ] OCR para detección de texto en scoreboards
- [ ] Transcripción de audio con Whisper
- [ ] Generación automática de clips
- [ ] Matching inteligente de atletas

### 📅 Fase 3: Cloud Storage
- [ ] Integración con S3/MinIO
- [ ] CDN para streaming
- [ ] Generación de thumbnails
- [ ] Optimización de calidad de video

### 📅 Fase 4: Features Avanzados
- [ ] Dashboard de administración
- [ ] Analytics y estadísticas
- [ ] Sistema de notificaciones
- [ ] Recomendaciones de videos
- [ ] Features sociales (comentarios, likes)

## 🧪 Testing

```bash
# Tests unitarios
pnpm test

# Tests e2e
pnpm test:e2e

# Coverage
pnpm test:cov
```

## 🤝 Contribuir

1. Fork el proyecto
2. Crea tu feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push al branch (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📝 Licencia

Este proyecto está bajo la licencia MIT - ver [LICENSE](LICENSE) para más detalles.

## 👨‍💻 Autor

**Camilo** - Backend Developer
---

**Construido con ❤️ para la comunidad de BJJ**