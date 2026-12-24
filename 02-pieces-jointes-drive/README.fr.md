# Pièces jointes reçues par e-mail vers Google Drive

## Objectif

Surveiller une boîte e-mail (IMAP), classer chaque pièce jointe dans un dossier Google Drive selon l'expéditeur ou le type de fichier, et signaler les échecs.

## Règles par défaut

Elles se modifient en haut du nœud « Classer les pièces jointes ». La règle par expéditeur (adresse complète ou `@domaine`) passe avant le type de fichier.

| Type de fichier | Dossier |
|---|---|
| jpg, jpeg, png, gif, webp, heic | images |
| pdf, doc, docx, odt, txt | documents |
| xls, xlsx, ods, csv | tableurs |
| autres | autres |
| exe, msi, bat, cmd, com, scr, js, vbs, ps1, jar, apk | non enregistrés |

Les fichiers sont renommés `AAAA-MM-JJ_nom-d-origine`.

## Installation

1. Importez `workflow.json` (menu « ... », « Import from file »).
2. Créez les dossiers dans Google Drive. L'identifiant d'un dossier est la fin de son adresse, après `/folders/`.
3. Dans « Classer les pièces jointes », remplacez les cinq `ID_DOSSIER_...` et la règle d'exemple `comptabilite@example.com`.
4. Dans « Envoyer l'e-mail d'échec », remplacez les adresses `@example.com`.
5. Associez les identifiants, testez, puis publiez (activez) le workflow.

## Identifiants nécessaires

- IMAP (boîte à surveiller). Avec certains fournisseurs, dont Gmail, il faut un mot de passe d'application.
- Google Drive (OAuth2). Un compte de service demande de partager les dossiers avec lui.
- SMTP pour l'e-mail d'échec.

## Gestion des erreurs

Si un envoi vers Drive échoue, une ligne de journal est créée (visible dans la sortie du nœud « Préparer la ligne de journal ») puis envoyée par e-mail. Si cet e-mail échoue aussi, l'exécution est marquée en erreur.

## Limites

- Les e-mails traités sont marqués comme lus, même si l'envoi vers Drive échoue. L'original reste dans la boîte.
- Une panne de connexion IMAP n'est pas couverte par le chemin d'erreur : surveillez les journaux de n8n.
- Les images intégrées aux signatures peuvent être enregistrées comme des pièces jointes.
- Le blocage se fait sur l'extension : ce n'est pas un antivirus. Une archive zip peut contenir un exécutable.
- L'adresse de l'expéditeur peut être falsifiée : n'en tirez aucune décision de sécurité.
- Pas de dédoublonnage : un même fichier reçu deux fois est enregistré deux fois.
- Les très grosses pièces jointes dépendent de la mémoire disponible pour n8n.

## Comment tester

1. Utilisez de préférence une boîte de test.
2. Cliquez sur « Execute workflow », puis envoyez-vous un e-mail avec un PDF et une image.
3. Vérifiez les fichiers dans les deux dossiers.
4. Mettez un faux identifiant de dossier et recommencez : vous devez recevoir l'e-mail d'échec.
