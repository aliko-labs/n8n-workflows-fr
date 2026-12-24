# Rapport hebdomadaire Google Sheets par e-mail

## Objectif

Chaque lundi à 08:00 (Europe/Paris), lire un tableur, additionner les montants de la semaine écoulée (lundi à dimanche) par catégorie, les comparer à la semaine précédente et envoyer un rapport HTML.

## Format du tableur

Onglet `Ventes`, première ligne à l'identique (sans accent) : `Date`, `Categorie`, `Montant`.

| Date | Categorie | Montant |
|---|---|---|
| 21/12/2026 | Services | 1 234,56 € |
| 22/12/2026 | Produits | 80 |

Dates acceptées : `JJ/MM/AAAA` ou `AAAA-MM-JJ`.

## Installation

1. Importez `workflow.json` (menu « ... », « Import from file »).
2. Dans « Lire le tableur », remplacez `ID_DU_TABLEUR` (partie de l'adresse entre `/d/` et `/edit`).
3. Dans les deux nœuds d'envoi d'e-mail, remplacez les adresses `@example.com`.
4. Associez les identifiants, testez, puis publiez (activez) le workflow.

## Identifiants nécessaires

- Google Sheets (OAuth2 ou compte de service).
- SMTP.

## Gestion des erreurs

- Lecture impossible (après 3 essais) : e-mail d'alerte, puis exécution en erreur.
- Rapport non envoyé : exécution en erreur.
- Lignes illisibles : elles sont ignorées, et leur nombre est indiqué dans le rapport.

## Limites

- Un tableur réglé sur les paramètres régionaux des États-Unis (mois/jour) serait mal interprété : choisissez « France ».
- Un point seul est lu comme un séparateur décimal : `1.234` vaut 1,234 et non 1234.
- Une seule devise (euro), pas de conversion.
- Si n8n est arrêté le lundi à 08:00, ne comptez pas sur un rattrapage : lancez le workflow à la main.
- Lancé à la main un autre jour, il porte toujours sur la dernière semaine complète.

## Comment tester

1. Ajoutez quelques lignes datées de la semaine dernière.
2. Cliquez sur « Execute workflow » et comparez le total reçu avec une somme dans le tableur.
3. Ajoutez une ligne avec le montant « douze » : le rapport doit signaler une ligne ignorée.
4. Renommez l'onglet puis relancez : vous devez recevoir l'alerte de lecture.
