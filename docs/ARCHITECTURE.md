# Architecture

```
backend/
  prisma/                 schéma et migrations
  src/
    server.ts             démarrage (écoute réseau)
    app.ts                assemblage de l'API, sans écoute : utilisé par les tests et les types du front
    config/env.ts         seul fichier qui lit les variables d'environnement
    auth/                 sessions, permissions, fournisseurs de connexion
    lib/                  erreurs, validation, CSV, limiteur… sans logique métier
    modules/<nom>/        un dossier par fonctionnalité
    scripts/              seed, invitation en ligne de commande
  tests/                  tests d'intégration sur une vraie base
frontend/
  src/
    app/admin-modules.tsx registre du back office : menu et routes en découlent
    app/labels.ts         libellés français des statuts
    features/<nom>/       pages et formulaires d'une fonctionnalité
    ui/                   composants partagés, construits sur HeroUI
    lib/                  client API, cache, dates et montants
    styles.css            identité visuelle (couleurs, polices)
```

## Un module backend

- `x.controller.ts` : routes, permission demandée, validation. Aucune logique.
- `x.service.ts` : règles métier et accès Prisma. Les modules simples (membres, tâches, comptes-rendus) n'en ont pas : leur contrôleur suffit.
- `x.schemas.ts` : validation, si elle est longue.

Un module peut appeler le service d'un autre (les prêts utilisent `stock.ledger`), jamais son contrôleur. Il n'y a pas de couche « repository » : Prisma joue déjà ce rôle.

## Choix importants

**Types partagés.** Le front importe le type de l'API (Eden Treaty). Renommer un champ côté back fait échouer `bun run typecheck` côté front. Aucun modèle n'est redéclaré à la main.

**Une seule origine.** Le site et l'API partagent le même domaine (Vite en dev, Caddy en production). Pas de CORS, et un cookie de session `HttpOnly` inaccessible au JavaScript. Les écritures venant d'une autre origine sont refusées.

**Sessions en base plutôt que JWT.** Le rôle est relu à chaque requête : retirer quelqu'un de la whitelist le coupe immédiatement.

**Stock = journal de mouvements.** `recordMovement` (`stock.ledger.ts`) est le seul endroit qui écrit une quantité, après verrouillage de l'article : deux sorties simultanées ne peuvent pas rendre le stock négatif. Même principe pour les places d'un événement ou d'un créneau.

**Données publiques explicites.** `public.service.ts` énumère chaque champ exposé. Un champ ajouté au schéma reste privé tant qu'on ne l'y ajoute pas.

**Factures privées.** Les PDF sont dans `uploads/invoices/`, hors de portée de la route publique des images, et servis par `/api/invoices/:id/file` après contrôle du rôle. Les changements de l'arborescence passent par un verrou : deux déplacements simultanés ne peuvent pas former de boucle.

**Montants en centimes**, en entiers, pour éviter les erreurs d'arrondi.

**Erreurs.** Le code métier lève `notFound()`, `conflict()`… (`lib/errors.ts`). `http.plugin.ts` les convertit en réponse ; le reste devient « Erreur interne » et part dans les logs.

**Rafraîchissement.** Après une écriture, `useAction` invalide tout le cache, volontairement : les modules sont liés, et seules les données affichées sont rechargées.

**Ajouter un local ou un type d'article.** Une valeur dans l'enum `StockRoom` ou `StockKind` du schéma (avec sa migration), dans `stock.schemas.ts` et `stock.controller.ts`, et son libellé dans `frontend/src/app/labels.ts`. Onglets et filtres suivent ; un type demande aussi son icône dans `StockPage.tsx`.

**`OneOf` plutôt que `t.UnionEnum`.** Celui d'Elysia remplace une valeur absente par la première de la liste, ce qui écraserait des champs lors d'une modification partielle.

## Limites connues

- Le limiteur de tentatives est en mémoire : prévu pour une seule instance du backend.
- Images et factures sont sur disque. Pour S3 ou autre, réécrire `lib/storage.ts`. Une image remplacée n'est pas supprimée du disque.
- Pas d'envoi d'email : les liens d'activation se copient à la main.
- Les listes ne sont pas paginées ; à prévoir au-delà de quelques milliers de lignes.

## Le site public

- L'accueil est un bento, les autres pages partagent un gabarit sobre : `PublicPage` et `styles/page.css` (titre à gauche, contenu à droite).
- Aucun lien public ne mène au back office : l'adresse est `/admin`.
- `frontend/src/styles/bento.css` : la mise en page de l'accueil. Les tuiles sont en flex, donc une tuile absente laisse sa place aux autres. Les textes se dimensionnent sur leur tuile (unités `cqi`/`cqb`).
- `features/public/bento/` : `Tile` (brique de base : couleur, image, lien), `EventTile`, `PostTile`, et `Waves`, l'onde de pixels, coupée hors de l'écran et figée si la personne a réduit les animations.
- Sur l'accueil, la grande tuile image va à la première annonce illustrée. Au-delà de deux annonces ou d'un événement, la suite s'affiche sous le premier écran.

## Changer la DA

Tout est dans le premier bloc de `frontend/src/styles.css`. Les couleurs y règlent à la fois HeroUI et les classes Tailwind (`bg-surface`, `text-muted`, `bg-brand`…). Ne pas écrire de couleur en dur ailleurs.
