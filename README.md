# AtlasMaint

GMAO intelligente pour data center (PFA EMSI) — garde-fou de redondance, assistant RAG local (Ollama), reporting Power BI.

## Stack

| Couche | Techno |
|--------|--------|
| Frontend | React + Vite + MUI |
| Backend | Spring Boot 4 / Java 21 |
| Auth | JWT + 4 rôles (ADMIN, MAINTENANCE_MANAGER, TECHNICIAN, DIRECTION) |
| Base | PostgreSQL 17 + pgvector |
| Run | Docker Compose (postgres + api + frontend nginx) |

## Démarrage

```bash
docker compose up -d --build
```

| Service | URL |
|---------|-----|
| Application | http://localhost:3000 |>\2asopiou
| API | http://localhost:8082 |
| Swagger | http://localhost:8082/swagger-ui.html |
| Postgres | localhost:5434 |

```bash
docker compose down
```

## Comptes démo

Mot de passe : `AtlasMaint2026!`

| Email | Rôle |
|-------|------|
| `admin@atlasmaint.local` | ADMIN |
| `responsable@atlasmaint.local` | MAINTENANCE_MANAGER |
| `technicien@atlasmaint.local` | TECHNICIAN |
| `direction@atlasmaint.local` | DIRECTION |

## État actuel (S2)

- Cahier des charges + conception UML
- Socle livré : auth JWT, rôles, shell React, Docker Compose bout-en-bout
- À venir : modules GMAO, garde-fou redondance, RAG local, Power BI

## Documentation

- `Cahier_des_charges_AtlasMaint_v6.pdf`
- `Conception_UML_AtlasMaint.pdf`
- `conception/AtlasMaint.mdj` (StarUML)

## Développement local (optionnel)

```bash
cp .env.example .env
docker compose up -d postgres
cd backend && mvn spring-boot:run
cd frontend && npm install && npm run dev
```

Le front Vite (`5173`) pointe vers l’API `8082` via `frontend/.env`.
