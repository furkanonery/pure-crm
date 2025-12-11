# Pure CRM

A modern, scalable CRM (Customer Relationship Management) web application built with Next.js frontend and Django REST Framework backend.

## 🚀 Features

- **Customer Management**: Full CRUD operations for managing customers
- **Lead Management**: Track leads through the sales pipeline with status tracking
- **Interactions**: Log all communications (calls, emails, meetings, notes, tasks)
- **Dashboard**: Real-time analytics and KPIs with interactive charts
- **Authentication**: Secure JWT-based authentication with token refresh
- **Background Tasks**: Celery workers for async processing (email notifications, reports)
- **Responsive Design**: Modern UI with TailwindCSS and shadcn/ui components

## 🛠️ Tech Stack

### Backend
- Django 5.0 with Django REST Framework
- PostgreSQL database
- Celery with Redis for background tasks
- JWT authentication with SimpleJWT

### Frontend
- Next.js 14 with App Router
- TypeScript
- TailwindCSS with shadcn/ui components
- React Hook Form with Zod validation
- Recharts for data visualization

### Infrastructure
- Docker & Docker Compose
- Nginx reverse proxy (production)
- Separate dev/prod configurations

## 📁 Project Structure

```
pure-crm/
├── backend/                # Django backend
│   ├── crm/               # Main Django project
│   ├── accounts/          # User authentication
│   ├── customers/         # Customer management
│   ├── leads/             # Lead management
│   ├── interactions/      # Interaction tracking
│   └── dashboard/         # Analytics API
├── frontend/              # Next.js frontend
│   └── src/
│       ├── app/          # App router pages
│       ├── components/   # React components
│       └── lib/          # Utilities & services
├── compose/               # Docker configurations
│   ├── dev/              # Development Dockerfiles
│   └── prod/             # Production Dockerfiles
└── envs/                  # Environment files
```

## 🏃‍♂️ Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ (for local development)
- Python 3.11+ (for local development)

### Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/pure-crm.git
   cd pure-crm
   ```

2. **Start with Docker Compose (Development)**
   ```bash
   cd compose
   docker-compose -f docker-compose-dev.yml up --build
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000/api
   - Django Admin: http://localhost:8000/admin

4. **Create a superuser**
   ```bash
   docker-compose -f docker-compose-dev.yml exec django python manage.py createsuperuser
   ```

### Local Development (without Docker)

#### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## 🚢 Production Deployment

1. **Configure environment variables**
   Edit `envs/.env.prod` with your production settings:
   - Set a secure `SECRET_KEY`
   - Configure database credentials
   - Set `DJANGO_ALLOWED_HOSTS`
   - Configure email settings
   - Set proper `CORS_ALLOWED_ORIGINS`

2. **Deploy with Docker Compose**
   ```bash
   cd compose
   docker-compose -f docker-compose-prod.yml up -d --build
   ```

3. **Configure SSL** (optional but recommended)
   - Place your SSL certificates in `compose/prod/nginx/ssl/`
   - Uncomment SSL configuration in `compose/prod/nginx/default.conf`

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register/` - Register new user
- `POST /api/auth/login/` - Login and get tokens
- `POST /api/auth/token/refresh/` - Refresh access token
- `GET /api/auth/profile/` - Get user profile
- `PUT /api/auth/profile/` - Update user profile

### Customers
- `GET /api/customers/` - List customers
- `POST /api/customers/` - Create customer
- `GET /api/customers/{id}/` - Get customer details
- `PUT /api/customers/{id}/` - Update customer
- `DELETE /api/customers/{id}/` - Delete customer

### Leads
- `GET /api/leads/` - List leads
- `POST /api/leads/` - Create lead
- `GET /api/leads/{id}/` - Get lead details
- `PUT /api/leads/{id}/` - Update lead
- `DELETE /api/leads/{id}/` - Delete lead
- `POST /api/leads/{id}/convert/` - Convert lead to customer

### Interactions
- `GET /api/interactions/` - List interactions
- `POST /api/interactions/` - Create interaction
- `POST /api/interactions/{id}/complete/` - Mark as complete

### Dashboard
- `GET /api/dashboard/stats/` - Get overview statistics
- `GET /api/dashboard/charts/` - Get chart data

## 🔧 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DEBUG` | Django debug mode | `1` (dev), `0` (prod) |
| `SECRET_KEY` | Django secret key | Required |
| `POSTGRES_DB` | Database name | `crm_db` |
| `POSTGRES_USER` | Database user | `crm_user` |
| `POSTGRES_PASSWORD` | Database password | Required |
| `REDIS_URL` | Redis connection URL | `redis://redis:6379/0` |
| `CORS_ALLOWED_ORIGINS` | Allowed CORS origins | localhost |
| `NEXT_PUBLIC_API_URL` | Frontend API URL | `http://localhost:8000/api` |

## 📄 License

This project is licensed under the MIT License.
