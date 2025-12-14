# QA Intelligent Service

Microservicio inteligente dockerizado para automatización QA con IA. Genera casos de prueba avanzados en formato BDD/Gherkin a partir de épicas de Jira, analiza repositorios de código y evoluciona continuamente mediante aprendizaje automático.

## Características Principales

- 🤖 **Generación Inteligente de Casos de Prueba**: Usa IA local (Ollama) o servicios cloud (OpenAI/Claude) para generar casos de prueba en formato BDD/Gherkin
- 📊 **Integración con Jira**: Lee épicas y tareas directamente desde Jira
- 🔍 **Análisis de Código**: Analiza repositorios GitHub para detectar áreas sin cobertura y puntos críticos
- 🧠 **Sistema de Aprendizaje**: Almacena conocimiento del proyecto y mejora con el tiempo
- 🔎 **Búsqueda Semántica**: Usa embeddings vectoriales para encontrar casos similares (RAG)
- 📈 **Reportes Inteligentes**: Genera reportes de cobertura y calidad con recomendaciones
- ⚡ **Caché Inteligente**: Redis para respuestas rápidas
- 🔄 **Análisis Incremental**: Solo analiza código que ha cambiado

## Stack Tecnológico

- **Runtime**: Node.js 20+
- **Framework**: NestJS con TypeScript
- **Base de Datos**: PostgreSQL con pgvector (búsqueda semántica)
- **Caché**: Redis
- **IA**: Ollama (local) / OpenAI / Claude (futuro)
- **Docker**: Contenedorización completa

## Requisitos Previos

- Docker y Docker Compose
- Node.js 20+ (para desarrollo local)
- Ollama instalado localmente (o usar contenedor Docker)

## Configuración Rápida

### 1. Clonar y Configurar

```bash
# Copiar archivo de configuración
cp env.example .env

# Editar .env con tus credenciales
```

### 2. Configurar Variables de Entorno

Edita el archivo `.env`:

```env
# Jira
JIRA_URL=https://tu-dominio.atlassian.net
JIRA_EMAIL=tu-email@ejemplo.com
JIRA_API_TOKEN=tu-token

# GitHub
GITHUB_TOKEN=tu-github-token

# IA
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3

# Base de datos
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/qa_intelligent?schema=public
```

### 3. Ejecutar con Docker Compose

```bash
# Desarrollo (solo servicios de infraestructura)
docker-compose -f docker/docker-compose.dev.yml up -d

# O producción completa
docker-compose -f docker/docker-compose.yml up -d
```

### 4. Desarrollo Local

```bash
# Instalar dependencias
npm install

# Generar Prisma Client
npx prisma generate

# Ejecutar migraciones
npx prisma migrate dev

# Iniciar servidor
npm run start:dev
```

## Uso de la API

Una vez iniciado, la API estará disponible en `http://localhost:3000/api/v1`

### Documentación Swagger

Accede a la documentación interactiva en: `http://localhost:3000/api/docs`

### Endpoints Principales

#### Jira

```bash
# Obtener épica y tareas
GET /api/v1/jira/epics/{epicKey}

# Analizar épica y preparar tareas QA
POST /api/v1/jira/analyze-epic/{epicKey}
```

#### Generación de Casos de Prueba

```bash
# Generar casos de prueba para una tarea
POST /api/v1/test-cases/generate
{
  "jiraTaskId": "uuid-de-tarea",
  "scenarioTypes": ["happy_path", "edge_case"],
  "includeSimilarCases": true
}

# Obtener casos de una épica
GET /api/v1/test-cases/epic/{epicKey}

# Validar formato Gherkin
POST /api/v1/test-cases/validate
{
  "gherkinContent": "Feature: ..."
}
```

#### Análisis

```bash
# Análisis de cobertura
GET /api/v1/analysis/coverage/{epicKey}

# Áreas críticas sin cubrir
GET /api/v1/analysis/critical-areas/{projectId}

# Detectar edge cases faltantes
GET /api/v1/analysis/edge-cases/{epicKey}
```

#### Reportes

```bash
# Informe de calidad completo
GET /api/v1/reports/quality/{epicKey}

# Informe de cobertura
GET /api/v1/reports/coverage/{projectId}
```

## Flujo de Trabajo Típico

1. **Analizar Épica de Jira**:
   ```bash
   POST /api/v1/jira/analyze-epic/PROJ-123
   ```
   Esto lee la épica, extrae las tareas y las guarda en la base de datos.

2. **Generar Casos de Prueba**:
   ```bash
   POST /api/v1/test-cases/generate
   {
     "jiraTaskId": "uuid",
     "scenarioTypes": ["happy_path", "edge_case", "negative"]
   }
   ```
   El sistema usa IA para generar casos en formato Gherkin, busca casos similares (RAG) y valida la sintaxis.

3. **Revisar y Dar Feedback**:
   ```bash
   POST /api/v1/test-cases/{id}/feedback
   {
     "feedbackType": "accepted",
     "rating": 5
   }
   ```
   El sistema aprende de tu feedback para mejorar futuras generaciones.

4. **Ver Reportes**:
   ```bash
   GET /api/v1/reports/quality/PROJ-123
   ```
   Obtén análisis completo de cobertura, áreas sin cubrir y recomendaciones.

## Arquitectura

```
┌─────────────┐
│  REST API   │
└──────┬──────┘
       │
       ├── Jira Service ────────> Jira API
       ├── GitHub Service ──────> GitHub API
       ├── AI Service ──────────> Ollama/OpenAI/Claude
       ├── Test Cases Service
       ├── Analysis Service
       └── Reporting Service
       │
       ├── PostgreSQL (con pgvector)
       └── Redis (caché)
```

## Persistencia de Datos

Los datos se almacenan en volúmenes Docker persistentes. El conocimiento acumulado, casos de prueba y análisis se conservan permanentemente, permitiendo que el sistema aprenda y evolucione continuamente.

## Desarrollo

### Estructura del Proyecto

```
src/
├── modules/
│   ├── jira/          # Integración Jira
│   ├── github/        # Integración GitHub
│   ├── ai/            # Servicio de IA
│   ├── test-cases/    # Generación casos de prueba
│   ├── knowledge/     # Gestión de conocimiento
│   ├── analysis/      # Análisis de código
│   ├── reporting/     # Generación de reportes
│   ├── cache/         # Caché Redis
│   ├── embeddings/    # Embeddings vectoriales
│   ├── feedback/      # Sistema de feedback
│   └── scheduler/     # Tareas programadas
├── config/            # Configuración
└── common/            # Utilidades compartidas
```

### Scripts Disponibles

```bash
# Desarrollo
npm run start:dev      # Inicia en modo desarrollo con watch
npm run start:debug    # Inicia en modo debug

# Producción
npm run build          # Compila TypeScript
npm run start:prod     # Inicia versión compilada

# Base de datos
npm run prisma:generate    # Genera Prisma Client
npm run prisma:migrate     # Ejecuta migraciones
npm run prisma:studio      # Abre Prisma Studio

# Testing
npm run test           # Ejecuta tests unitarios
npm run test:e2e       # Ejecuta tests end-to-end
```

## Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

MIT

