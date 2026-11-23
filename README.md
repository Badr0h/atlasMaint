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

## État actuel — Jalon J2

- Cahier des charges + conception UML (26 diagrammes)
- Socle exécutable : auth JWT, 4 rôles, Docker Compose
- **Maquettes S2** : patrimoine, OT + garde-fou simulé, assistant, dashboards, admin (`maquettes/README.md`)
- Prochaine étape (S3) : Module A réel — FA1 à FA3, FA8 (API + persistance)

## Documentation

- `Cahier_des_charges_AtlasMaint.pdf`
- `Conception_UML_AtlasMaint.pdf`
- `conception/AtlasMaint.mdj` (StarUML)
- `maquettes/README.md`

## Développement local (optionnel)

```bash
cp .env.example .env
docker compose up -d postgres
cd backend && mvn spring-boot:run
cd frontend && npm install && npm run dev
```

Le front Vite (`5173`) pointe vers l’API `8082` via `frontend/.env`.
