# Déploiement

Un serveur avec Docker suffit. Caddy sert le site, relaie `/api` et obtient le certificat HTTPS. La base et l'API ne sont pas exposées.

```bash
cp .env.example .env.prod      # puis remplir DOMAIN et POSTGRES_PASSWORD
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
docker compose -f docker-compose.prod.yml --env-file .env.prod logs backend   # lien d'activation du premier admin
```

Le domaine doit pointer vers le serveur, ports 80 et 443 ouverts. Les migrations s'appliquent au démarrage. Pour mettre à jour : `git pull`, puis la même commande `up`.

Pour charger l'inventaire relevé le 24/12/2026 (`backend/src/scripts/inventory/data.ts`). La commande est relançable, les articles déjà présents sont ignorés :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend bun run stock:import
```

## Reprendre l'ancien site (Azure + Vercel)

**L'ancien déploiement n'est pas compatible avec ce code.** Le backend tournait en Node sur Azure et son workflow a été retiré. Vercel, s'il est toujours relié à `main`, publiera le nouveau front sans API derrière : débrancher le projet Vercel **avant** de pousser sur `main`.

La migration `20261224150000_backoffice` conserve les données :

| Avant | Après |
|---|---|
| Activités | Événements publiés |
| Bannières | Posts publiés (la position est abandonnée) |
| Suggestions | Messages ; le nombre de likes passe en note interne |
| Admins | Whitelist, rôle Admin |
| Membres connectés via Microsoft | Compte conservé, sans accès |
| Équipe codée en dur | Table Membres |

Elle n'a été essayée que sur des données simulées. **Sauvegarder d'abord**, et restaurer cette sauvegarde dans la nouvelle base avant le premier démarrage du backend :

```bash
C="docker compose -f docker-compose.prod.yml --env-file .env.prod"
pg_dump --no-owner --no-acl "$ANCIENNE_DATABASE_URL" > ancien.sql
$C up -d db
$C exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" "$POSTGRES_DB"' < ancien.sql
$C up -d --build
```

Les images déjà sur Cloudinary restent servies par Cloudinary ; les nouvelles vont sur le serveur.

## Sauvegardes

Rien n'est automatique : à planifier (cron), et à copier hors du serveur.

```bash
$C exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "epicenter-$(date +%F).sql.gz"
$C exec -T backend tar cz -C /data uploads > "uploads-$(date +%F).tar.gz"
```

## CI

`.github/workflows/ci.yml` vérifie, à chaque pull request et push sur `main`, les types, les tests, le build, la concordance schéma/migrations et la construction des images. Elle ne déploie rien.
