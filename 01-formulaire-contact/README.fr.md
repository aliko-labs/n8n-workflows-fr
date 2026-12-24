# Formulaire de contact vers Google Sheets et e-mail

## Objectif

Publier un formulaire de contact hébergé par n8n, vérifier les champs, ajouter chaque demande dans un tableur et prévenir un responsable par e-mail.

Parcours : Formulaire, vérification, Google Sheets, e-mail d'alerte. Un envoi invalide est rejeté et seul le motif est journalisé.

## Installation

1. Dans n8n : créez un workflow, puis menu « ... », « Import from file », et choisissez `workflow.json`.
2. Créez un tableur Google avec un onglet nommé `Contacts`. Première ligne, à l'identique : `Date`, `Nom`, `E-mail`, `Téléphone`, `Message`.
3. Dans « Ajouter la ligne dans Google Sheets », remplacez `ID_DU_TABLEUR` par l'identifiant du tableur (la partie de son adresse située entre `/d/` et `/edit`).
4. Dans les deux nœuds d'envoi d'e-mail, remplacez l'expéditeur et le destinataire `@example.com`.
5. Associez les identifiants (ci-dessous), testez, puis publiez (activez) le workflow.

## Identifiants nécessaires

- Google Sheets (OAuth2 ou compte de service).
- SMTP pour l'envoi des e-mails.

Aucun identifiant n'est fourni dans le fichier.

## Gestion des erreurs

- Google Sheets en échec : la demande est envoyée par e-mail pour ne pas la perdre, puis l'exécution est marquée en erreur.
- Alerte e-mail en échec : la ligne est déjà dans le tableur, l'exécution est marquée en erreur.
- Si Google Sheets et l'envoi d'e-mail échouent tous les deux, la demande ne reste que dans l'historique d'exécution de n8n (à condition de le conserver).

## Limites

- Le visiteur voit le message de confirmation dès l'envoi, même si la demande est ensuite rejetée ou si l'enregistrement échoue.
- L'adresse e-mail est contrôlée sur sa forme uniquement. Les adresses avec un domaine accentué sont refusées.
- Pas de protection anti-spam avancée (ni CAPTCHA, ni limite de débit). L'option « ignorer les robots » ne filtre que les robots identifiables ; elle refuse aussi les appels par script (curl, par exemple) : testez avec un navigateur.
- Les valeurs sont écrites en mode brut (`RAW`) pour qu'un texte commençant par `=` ne soit pas interprété comme une formule. Restez prudent si vous exportez le tableur en CSV.
- Vous collectez des données personnelles : indiquez sur le formulaire ou votre site l'usage et la durée de conservation (RGPD).

## Comment tester

1. Ouvrez « Formulaire de contact », copiez l'URL de test et cliquez sur « Execute workflow ».
2. Envoyez une demande correcte : vérifiez la nouvelle ligne et l'e-mail.
3. Envoyez un message de 2 caractères : l'exécution doit passer par « Journaliser le rejet ».
4. Mettez un faux `ID_DU_TABLEUR` et renvoyez : vous devez recevoir l'e-mail « ÉCHEC ».
