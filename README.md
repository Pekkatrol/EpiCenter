# EpiCenter

Site du BDE d'Epitech Nice : une vitrine pour les étudiants (événements, annonces, équipe, contact) et un back office pour l'organisation du BDE (stock, prêts, événements, trésorerie, tâches…).

## Démarrer

Il faut [Bun](https://bun.sh) ≥ 1.3 et Docker.

```bash
bun install
bun run dev
```

- Site : http://localhost:5173
- Back office : http://localhost:5173/admin
- Compte de dev : `aryan.bhotey@epitech.eu` / `epicenter-dev` (créé par le seed, refusé en production)

## Commandes

| Commande | Effet |
|---|---|
| `bun run dev` | Base, API et site en rechargement à chaud (Docker) |
| `bun run typecheck` | Vérifie les types du back et du front |
| `bun run test` | Tests d'intégration, sur une base `epicenter_test` recréée à chaque fois |
| `bun run db` | Lance seulement PostgreSQL (port 5436) |
| `bun run --cwd backend db:migrate --name xxx` | Crée une migration après modification du schéma |
| `docker compose -f docker-compose.dev.yml down -v` | Repart d'une base vierge |

Pour travailler hors Docker : `cp backend/.env.example backend/.env`, `bun run db`, `bun run --cwd backend db:generate`, `bun run db:migrate`, `bun run db:seed`, puis `bun run dev:back` et `bun run dev:front` dans deux terminaux.

Après l'ajout d'une dépendance ou une modification du schéma, relancer `bun run dev` pour reconstruire les images.

## Documentation

- [Fonctionnalités du back office](docs/BACKOFFICE.md)
- [Architecture et choix techniques](docs/ARCHITECTURE.md)
- [Authentification, whitelist et activation de Microsoft](docs/AUTHENTIFICATION.md)
- [Ajouter un module](docs/AJOUTER_UN_MODULE.md)
- [Déploiement et reprise de l'ancien site](docs/DEPLOIEMENT.md)

## Stack

Bun, Elysia, Prisma, PostgreSQL, React, Tailwind CSS, HeroUI, TypeScript, Docker, GitHub Actions.
