# Knowledge Base Multi-Tenant SaaS

A secure, multi-tenant knowledge management platform where administrators can organize users into departments and manage article access with granular permissions.

## Features (Current)

**Authentication** - JWT-based login/logout  
**Multi-Tenancy** - Complete tenant isolation at database level  
**User Management** - CRUD operations, role assignment (user/admin/global_admin)  
**Organization Groups** - Hierarchical group structure for permissions  
**Org Structure Import** - Bulk import/deploy via JSON  
**User↔Group Assignment** - Assign users to groups with metadata  

## Tech Stack

- **Database**: PostgreSQL 16 (with Docker)
- **Backend**: .NET 8 Web API
- **ORM**: Entity Framework Core
- **Auth**: JWT Bearer tokens
- **Validation**: FluentValidation
- **Documentation**: Swagger/OpenAPI
- **File Processing**: DOCX → HTML conversion (coming soon)

---

## Quick Start

### Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- Docker & Docker Compose
- Git

### Setup

```bash
# 1. Clone repository
git clone <your-repo-url>
cd knowledge-base

# 2. Start database containers
docker compose up -d

# 3. Copy environment configuration
cp .env.example api/src/KnowledgeBase.Api/.env

# 4. Set JWT key
# Edit api/src/KnowledgeBase.Api/appsettings.Development.json
# Set a strong value for "Jwt:Key"

# 5. Run API (cd relative to project root)
cd api/src/KnowledgeBase.Api
dotnet run

# 6. Run FrontEnd
cd web
npm run dev

# 6. Access APIs
# Swagger UI: http://localhost:5000/swagger
# Adminer (DB GUI): http://localhost:8080

# 7. Add Global Admin User (DB contents are macine specidic, if starting on a new machine you will need to do this)
"""
-- ============================================================
-- CREATE INITIAL GLOBAL ADMIN USER
-- Default credentials:
--   Email:    admin@knowledgebase.local
--   Password: Mr.Globe
-- ============================================================

INSERT INTO users (tenant_id, email, name, password_hash, external_id,
                   auth_provider, role, is_active, settings)
VALUES (
    (SELECT id FROM tenants WHERE slug = 'default'),
    'admin@knowledgebase.local',
    'Mr.Globe',
    '$2a$11$1W2DBizRmKgVjtrGu1ol3uE1g94/GfSDTuqju1SG9TXDb.HteYpJq',
    NULL,
    'local',
    'global_admin',
    TRUE,
    '{}'
);
"""
