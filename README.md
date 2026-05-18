# Odernix OS

Internal Operations System for Odernix Nigeria Limited - a construction and energy company based in Abuja, Nigeria.

```
╔═══════════════════════════════════════════════════════════════════════════╗
║                              ODERNIX OS                                    ║
║                     Internal Operations Platform                           ║
║                                                                            ║
║   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐                 ║
║   │   React     │────▶│   Express   │────▶│  PostgreSQL │                 ║
║   │  Frontend   │◀────│    API      │◀────│  Database   │                 ║
║   └─────────────┘     └─────────────┘     └─────────────┘                 ║
║         │                   │                   │                          ║
║         │                   │                   │                          ║
║   ┌─────▼─────┐       ┌─────▼─────┐       ┌─────▼─────┐                   ║
║   │ Tailwind  │       │   JWT     │       │  Prisma   │                   ║
║   │ shadcn/ui │       │   Auth    │       │    ORM    │                   ║
║   │  Zustand  │       │   Zod     │       │           │                   ║
║   └───────────┘       └───────────┘       └───────────┘                   ║
╚═══════════════════════════════════════════════════════════════════════════╝
```

## Tech Stack

| Layer     | Technology                              |
|-----------|----------------------------------------|
| Frontend  | React 18 + TypeScript + Vite           |
| Styling   | Tailwind CSS + shadcn/ui               |
| State     | Zustand                                |
| Backend   | Node.js + Express + TypeScript         |
| Database  | PostgreSQL via Prisma ORM              |
| Auth      | JWT (access + refresh tokens)          |
| File      | Multer (local storage, S3-ready)       |
| Charts    | Recharts                               |
| Validation| Zod (shared between frontend/backend)  |
| Deploy    | Docker + docker-compose                |

## Project Structure

```
odernix-os/
├── apps/
│   ├── web/                  # React frontend (port 5173)
│   │   ├── src/
│   │   │   ├── components/   # UI and shared components
│   │   │   ├── features/     # Feature modules
│   │   │   ├── hooks/        # Custom React hooks
│   │   │   ├── lib/          # API client, utilities
│   │   │   └── store/        # Zustand stores
│   │   └── Dockerfile
│   │
│   └── api/                  # Express backend (port 4000)
│       ├── src/
│       │   ├── controllers/  # Route handlers
│       │   ├── middleware/   # Auth, validation, errors
│       │   ├── routes/       # API routes
│       │   ├── services/     # Business logic
│       │   ├── lib/          # Prisma, mailer, upload
│       │   └── utils/        # JWT, responses, helpers
│       ├── prisma/           # Schema and migrations
│       └── Dockerfile
│
├── packages/
│   └── shared/               # Shared Zod schemas & types
│
├── docker-compose.yml        # Production setup
├── docker-compose.dev.yml    # Development database
└── .env.example              # Environment template
```

## Modules

### 1. Dashboard
- KPI stat cards (reports, blocks, cost/block, Q2 revenue)
- Missing reports alert banner
- Block production trend chart (vs 260 daily target)
- Recent site logs feed
- Open action items summary
- Pending resource plans count

### 2. Weekly Reports
- Submit weekly activities, challenges, and next week plans
- View all reports with search and filters
- Track missing reports with days overdue
- MD/Admin can review and acknowledge reports

### 3. Daily Site Logs
- Log daily site activities with photo uploads (max 5)
- Track labour count and materials used
- Filter by site (Bastion, Bastion 2, Office, Other)
- Expandable details with photo gallery

### 4. Block Production Tracker
- Input daily production with live cost-per-block calculation
- Analytics with production trend and cost breakdown charts
- MD Decision Panel: internal vs market rate comparison
- Production logs table with edit capability

### 5. Resource Plans (QS Module)
- Create detailed resource estimates with:
  - Materials (name, qty, unit, unit cost)
  - Labour (role, count, daily rate, days)
  - Equipment (name, count, daily cost, days)
- Auto-calculate totals at all levels
- Risk notes documentation
- MD/Admin approval workflow
- Print-ready plan export

### 6. Action Items
- Kanban board (Open → In Progress → Done)
- Priority badges (Low, Medium, High, Critical)
- Automatic overdue detection (daily cron at 08:00 WAT)
- Meeting reference tracking

### 7. User Management (Admin/MD only)
- Team roster with role and department
- Add, edit, deactivate users
- Role assignment (Staff, Admin, MD)

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 14+ (or Docker)
- npm or yarn

### Local Development

1. **Clone and install dependencies:**
   ```bash
   git clone <repository>
   cd odernix-os
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your values
   ```

3. **Start PostgreSQL (using Docker):**
   ```bash
   docker-compose -f docker-compose.dev.yml up -d
   ```

4. **Run database migrations:**
   ```bash
   npm run db:migrate
   ```

5. **Seed the database (development only):**
   ```bash
   # For development, set a temporary admin password
   INITIAL_ADMIN_PASSWORD="DevPassword123!" npm run db:seed
   ```

6. **Start development servers:**
   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:5173
   - API: http://localhost:4000/api

### Docker Production

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

The application will be available at http://localhost

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | - |
| `JWT_ACCESS_SECRET` | Secret for access tokens (64+ chars recommended) | - |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens (64+ chars recommended) | - |
| `JWT_ACCESS_EXPIRES` | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRES` | Refresh token expiry | `7d` |
| `PORT` | API server port | `4000` |
| `NODE_ENV` | Environment (development/production) | `development` |
| `CLIENT_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `LOG_LEVEL` | Winston log level (debug/info/warn/error) | `info` (prod) |
| `UPLOAD_DIR` | File upload directory | `./uploads` |
| `MARKET_RATE_PER_BLOCK` | Market rate for blocks (₦) | `800` |
| `PRODUCTION_DAILY_TARGET` | Daily production target | `260` |
| `INITIAL_ADMIN_PASSWORD` | Initial admin password (first setup only) | - |
| `INITIAL_ADMIN_EMAIL` | Initial admin email | `admin@odernix.com` |

## Production Setup

### First-Time Deployment

1. **Generate secure JWT secrets:**
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

2. **Configure environment variables** on your server with production values.

3. **Run database migrations:**
   ```bash
   npx prisma migrate deploy
   ```

4. **Create initial admin user:**
   ```bash
   INITIAL_ADMIN_PASSWORD="YourSecure12CharPassword!" npx prisma db seed
   ```

5. **Set up automated backups** (see `docker/backup.sh`):
   ```bash
   # Add to crontab - runs daily at 2 AM
   0 2 * * * /path/to/docker/backup.sh >> /var/log/odernix-backup.log 2>&1
   ```

6. **Create `/var/backups/odernix` directory** for backup storage.

7. **Login and change the initial admin password immediately.**

8. **Create additional users** via the admin panel.

### Security Features

- **Helmet.js** - Security headers
- **Rate limiting** - Auth: 5 req/15min, API: 100 req/min
- **bcrypt** - Password hashing (12 rounds)
- **JWT** - Stateless authentication with refresh tokens
- **Resource ownership** - Users can only access their own data
- **Soft delete** - User records preserved for audit
- **Audit logging** - All data changes tracked (AuditLog table)
- **Structured logging** - Winston with JSON format in production

### Backup Strategy

The `docker/backup.sh` script provides:
- **Daily backups** - 30 days retention
- **Weekly backups** - 90 days retention
- **Monthly backups** - 5 years retention
- **Yearly backups** - Indefinite (20+ year retention)

## API Endpoints

### Auth
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Users (Admin/MD)
- `GET /api/users` - List all users
- `POST /api/users` - Create user
- `PATCH /api/users/:id` - Update user
- `DELETE /api/users/:id` - Deactivate user

### Weekly Reports
- `GET /api/reports` - List reports (filters: week, userId, status)
- `GET /api/reports/missing` - Users missing current week report
- `GET /api/reports/:id` - Get report details
- `POST /api/reports` - Submit report
- `PATCH /api/reports/:id/status` - Update status (MD/Admin)

### Site Logs
- `GET /api/logs` - List logs (filters: site, date range, userId)
- `GET /api/logs/:id` - Get log details
- `POST /api/logs` - Create log (with photo upload)
- `PATCH /api/logs/:id` - Update log
- `DELETE /api/logs/:id` - Delete log

### Block Production
- `GET /api/production` - List production logs
- `GET /api/production/stats` - Aggregated statistics
- `GET /api/production/analysis` - Internal vs market analysis
- `POST /api/production` - Create production log
- `PATCH /api/production/:id` - Update log
- `DELETE /api/production/:id` - Delete log

### Resource Plans
- `GET /api/plans` - List plans (filters: status, site)
- `GET /api/plans/:id` - Get plan with details
- `POST /api/plans` - Create plan with materials/labour/equipment
- `PATCH /api/plans/:id` - Update plan
- `PATCH /api/plans/:id/approve` - Approve plan (MD/Admin)
- `PATCH /api/plans/:id/reject` - Reject plan (MD/Admin)

### Action Items
- `GET /api/actions` - List items (filters: status, owner, priority)
- `POST /api/actions` - Create item
- `PATCH /api/actions/:id` - Update item
- `DELETE /api/actions/:id` - Delete item

### Dashboard
- `GET /api/dashboard` - Aggregated dashboard data

## Role Permissions

| Permission | Staff | Admin | MD |
|------------|:-----:|:-----:|:--:|
| Submit own reports | ✓ | ✓ | ✓ |
| Create site logs | ✓ | ✓ | ✓ |
| Create production logs | ✓ | ✓ | ✓ |
| Create resource plans | ✓ | ✓ | ✓ |
| View all records | - | ✓ | ✓ |
| Manage users | - | ✓ | ✓ |
| Submit reports for others | - | ✓ | ✓ |
| Approve/reject plans | - | - | ✓ |
| Review reports | - | ✓ | ✓ |
| View financial summaries | - | - | ✓ |

## Development

### Running Tests
```bash
# API tests
npm run test -w apps/api
```

### Database Commands
```bash
# Generate Prisma client
npm run db:generate

# Run migrations (development)
npm run db:migrate

# Deploy migrations (production - no prompts)
npx prisma migrate deploy

# Seed database (requires INITIAL_ADMIN_PASSWORD)
INITIAL_ADMIN_PASSWORD="YourPassword123!" npm run db:seed

# Open Prisma Studio (database GUI)
npm run db:studio
```

### Building for Production
```bash
npm run build
```

## License

Proprietary - Odernix Nigeria Limited

---

Built with 🧱 for Odernix Nigeria Limited
