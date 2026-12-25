# Back office

| Module | À quoi ça sert |
|---|---|
| **Tableau de bord** | Événements à venir, mes tâches, créneaux où il manque du monde, stock à racheter ou bientôt périmé, prêts en retard, messages non lus, solde |
| **Événements** | Fiche avec tâches, créneaux du staff, inscrits et pointage, budget, stock utilisé. Duplication pour les soirées récurrentes. Export CSV des inscrits |
| **Posts** | Annonce publiée en quelques secondes. Brouillon, programmation, image, épinglage, lien vers un événement |
| **Messages** | Questions et idées envoyées depuis la page Contact, avec statut et note interne |
| **Inventaire** | Deux onglets (Local BDE, Local 4ème), avec nourriture, matériel et décoration séparés. Filtres par état, marque et catégorie, recherche, tri, entrées/sorties/pertes, historique, export CSV |
| **Comptage** | Compter un local, tout ou un seul type, depuis son téléphone. Calcule et enregistre les écarts |
| **Prêts** | Qui a emprunté quoi, jusqu'à quand. Le matériel prêté n'est plus disponible ; les pertes au retour sortent du stock |
| **Trésorerie** | Recettes, dépenses, justificatifs, avances à rembourser, solde, export CSV |
| **Factures** | Rangement de PDF en dossiers et sous-dossiers, comme un drive. Nom, date et description, recherche dans tous les dossiers, glisser-déposer |
| **Tâches** | Colonnes À faire / En cours / Terminé, avec responsable, échéance et événement |
| **Permanences** | Créneaux à tenir au local ou en événement ; chacun s'inscrit |
| **Comptes-rendus** | Réunions, internes par défaut, publiables sur le site |
| **Sondages** | Votes entre membres du BDE, résultats sans les noms |
| **Membres** | Trombinoscope affiché sur le site |
| **Whitelist** | Qui a accès, avec quel rôle |
| **Journal** | Qui a créé, modifié ou supprimé quoi |

## Rôles

| | Membre | Trésorerie | Admin |
|---|:-:|:-:|:-:|
| Tous les modules courants | ✓ | ✓ | ✓ |
| Voir la trésorerie | ✓ | ✓ | ✓ |
| Voir et télécharger les factures | ✓ | ✓ | ✓ |
| Ajouter, ranger et supprimer des factures | | ✓ | ✓ |
| Saisir en trésorerie | | ✓ | ✓ |
| Modifier le trombinoscope | | | ✓ |
| Whitelist et journal | | | ✓ |

## Un article de l'inventaire

Obligatoires : nom, local, type, quantité et unité (« 9 paquets »). Tout le reste est facultatif :

- **Marque, catégorie, rangement, note**
- **Compte individuel** : ce qu'il reste au total, à la pièce (« 1 boîte », « 45 sachets »)
- **Dont ouverts** : vide = non renseigné, 0 = tout est fermé
- **Date d'achat, date de péremption** : signalée 30 jours avant dans l'inventaire
- **Seuil d'alerte** : en dessous, l'article passe dans « À racheter »

## Bon à savoir

- **La quantité d'un article ne se modifie pas à la main.** Elle change par une entrée, une sortie, une perte, un retour de prêt ou un comptage, ce qui garde un historique fiable.
- **Comptage : ne pas compter le matériel prêté.** Il est rajouté automatiquement. Une ligne laissée vide n'est pas touchée. Si le stock bouge pendant le comptage, l'enregistrement est refusé et l'article à recompter est indiqué.
- **Le comptage en cours est gardé dans le navigateur**, on peut verrouiller son téléphone.
- **Membres ≠ Whitelist.** L'un est la vitrine, l'autre donne l'accès.
- **Les images envoyées sont accessibles à qui a leur adresse**, justificatifs compris. L'adresse est impossible à deviner, mais évitez d'y mettre un RIB.
- **Les factures, elles, demandent d'être connecté** : partager l'adresse d'un PDF avec quelqu'un d'extérieur ne lui donne rien. PDF uniquement, 20 Mo maximum.
- **Un dossier de factures ne se supprime que vide**, et une facture supprimée l'est définitivement.
- **Données personnelles** : les inscriptions contiennent nom et email. Supprimez-les quand elles ne servent plus.

## Idées pour la suite

Notifications Discord (stock bas, nouveau message), carte d'adhérent, rappels par email, gestion des partenaires, flux iCal des événements.
