# BHM Time Management System

MVP de gestion RH pour les feuilles horaires, l'import des employés, le scan mobile, l'OCR, la validation, les calculs et l'export ERP.

## Structure

- `frontend/` : application Angular.
- `backend/` : API NestJS.
- `docker-compose.yml` : PostgreSQL local.

## Commandes utiles

```bash
npm run db:up
npm run dev:backend
npm run dev:frontend
```

## Variables

Copier `.env.example` vers les fichiers `.env` nécessaires pendant le développement.
