# Trois workflows n8n gratuits pour les petites entreprises

Des automatisations courantes, prêtes à importer dans [n8n](https://n8n.io), avec des noms de nœuds en français, des notes dans le canevas et un chemin d'erreur.

| Workflow | Déclencheur | Ce qu'il fait | Identifiants à fournir | Guide |
|---|---|---|---|---|
| Formulaire de contact | Formulaire n8n | Vérifie les champs, ajoute une ligne dans Google Sheets, envoie une alerte | Google Sheets, SMTP | [README](01-formulaire-contact/README.fr.md) |
| Pièces jointes vers Drive | E-mail reçu (IMAP) | Classe chaque fichier par expéditeur ou type, signale les échecs | IMAP, Google Drive, SMTP | [README](02-pieces-jointes-drive/README.fr.md) |
| Rapport hebdomadaire | Lundi 08:00 (Europe/Paris) | Additionne la semaine écoulée et envoie un rapport HTML | Google Sheets, SMTP | [README](03-rapport-hebdomadaire/README.fr.md) |

## Installation

1. Il faut une instance n8n récente. Les fichiers ont été préparés pour la version 2.49.9 ; une version plus ancienne peut ne pas reconnaître certaines versions de nœuds.
2. Téléchargez le dossier voulu, puis dans n8n : nouveau workflow, menu « ... », « Import from file », `workflow.json`.
3. Suivez le guide du workflow : identifiants, `ID_...` à remplacer, adresses `@example.com` à remplacer.
4. Testez à la main avant de publier (activer) le workflow.

Les fichiers ne contiennent aucun identifiant de connexion ni donnée personnelle.

## Ce qui a été testé

Avec n8n 2.49.9 installé localement sous Windows (sans Docker) :

- Les trois fichiers s'importent avec la commande `n8n import:workflow`.
- Des copies de test ont été exécutées dans n8n, avec des données d'exemple à la place des déclencheurs : sans identifiants Google et avec un serveur SMTP volontairement injoignable. Les branches de rejet et d'échec se sont comportées comme prévu.
- Le formulaire a été publié sur un n8n local : la page s'affiche, un envoi est reçu et les champs passent la vérification. Dans cet essai, l'écriture dans Google Sheets était simulée.

Avec `node test.js` (Node.js, sans dépendance) : structure des fichiers, connexions, absence de secrets et d'adresses réelles, et code de chaque nœud Code avec des données correctes, vides et mal formées.

**Non testé :**

- aucune connexion réelle à Google Sheets, Google Drive, à une boîte IMAP ou à un serveur SMTP : aucune ligne écrite, aucun fichier envoyé, aucun e-mail reçu ;
- le déclenchement réel du lundi à 08:00 et le déclencheur e-mail ;
- l'import par le menu de l'interface, et l'aspect des notes dans le canevas ;
- n8n Cloud, Docker et d'autres versions de n8n.

Faites vos propres essais avec des données sans importance avant une mise en service.

## Transparence sur l'IA

Ces workflows et ces textes ont été écrits avec Claude, un modèle d'IA d'Anthropic.

## Licence

MIT, voir [LICENSE](LICENSE). Fourni sans garantie.

---

Besoin d'un workflow sur mesure ? L'auteur de ce dépôt propose ce service payant sur [ComeUp](https://comeup.com/fr/service/576667/creer-votre-workflow-n8n-sur-mesure-pour-automatiser-une-tache-repetitive).
