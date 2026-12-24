'use strict';
// Usage : node test.js   (Node.js 18+, aucune dépendance)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { spawnSync } = require('child_process');

const DOSSIERS = ['01-formulaire-contact', '02-pieces-jointes-drive', '03-rapport-hebdomadaire'];
let reussis = 0;
let echecs = 0;
function test(nom, fn) {
  try { fn(); reussis += 1; console.log(`  ok    ${nom}`); }
  catch (e) { echecs += 1; console.log(`  ÉCHEC ${nom}\n        ${e.message.split('\n').join('\n        ')}`); }
}

const fichiers = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (
  e.isDirectory() ? (['.git', 'node_modules'].includes(e.name) ? [] : fichiers(path.join(dir, e.name))) : [path.join(dir, e.name)]
));

const wf = {};
console.log('Structure des workflows');
for (const d of DOSSIERS) {
  test(`${d} : JSON valide, noms et identifiants uniques`, () => {
    wf[d] = JSON.parse(fs.readFileSync(path.join(__dirname, d, 'workflow.json'), 'utf8'));
    for (const cle of ['name', 'id']) {
      const v = wf[d].nodes.map((n) => n[cle]);
      assert.strictEqual(new Set(v).size, v.length, `doublon sur ${cle}`);
    }
    assert.strictEqual(wf[d].active, false);
    assert.strictEqual(wf[d].settings.timezone, 'Europe/Paris');
  });
  if (!wf[d]) continue;
  const noms = new Set(wf[d].nodes.map((n) => n.name));
  test(`${d} : connexions vers des nœuds existants, aucun nœud isolé`, () => {
    const atteints = new Set();
    for (const [source, sorties] of Object.entries(wf[d].connections)) {
      assert.ok(noms.has(source), `source inconnue : ${source}`);
      for (const branche of sorties.main) for (const c of branche) {
        assert.ok(noms.has(c.node), `cible inconnue : ${c.node}`);
        atteints.add(c.node);
      }
    }
    for (const n of wf[d].nodes) {
      if (n.type.endsWith('.stickyNote') || /Trigger$|emailReadImap$/.test(n.type)) continue;
      assert.ok(atteints.has(n.name), `nœud jamais atteint : ${n.name}`);
    }
  });
  test(`${d} : références $('...') et sorties d'erreur cohérentes`, () => {
    for (const m of JSON.stringify(wf[d].nodes).matchAll(/\$\('((?:\\.|[^'\\])+)'\)|\$\('(.+?)'\)/g)) {
      const nom = m[1] || m[2];
      assert.ok(noms.has(nom), `référence inconnue : ${nom}`);
    }
    const erreurs = wf[d].nodes.filter((n) => n.onError === 'continueErrorOutput');
    assert.ok(erreurs.length > 0, 'aucun chemin d\'erreur');
    for (const n of erreurs) {
      const s = wf[d].connections[n.name];
      assert.ok(s && s.main[1] && s.main[1].length, `sortie d'erreur non reliée : ${n.name}`);
    }
  });
  test(`${d} : notes présentes, aucun identifiant de connexion, aucune donnée épinglée`, () => {
    assert.ok(wf[d].nodes.some((n) => n.type.endsWith('.stickyNote')));
    assert.ok(wf[d].nodes.every((n) => !n.credentials), 'clé "credentials" présente');
    assert.deepStrictEqual(wf[d].pinData, {});
  });
}

console.log('Secrets et adresses');
test('aucune adresse e-mail hors example.com, aucun secret', () => {
  const secrets = [/AIza[0-9A-Za-z_-]{30,}/, /ya29\.[0-9A-Za-z_-]{20,}/, /sk-[A-Za-z0-9_-]{20,}/, /gh[pousr]_[A-Za-z0-9]{30,}/,
    /xox[abprs]-[A-Za-z0-9-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY/, /\d+-[0-9a-z]{20,}\.apps\.googleusercontent\.com/,
    /"(password|apiKey|clientSecret|accessToken|refreshToken)"\s*:/i,
    /docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,}/, /drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]{15,}/];
  for (const f of fichiers(__dirname)) {
    const texte = fs.readFileSync(f, 'utf8');
    const nom = path.relative(__dirname, f);
    for (const [adresse, domaine] of texte.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g)) {
      assert.strictEqual(domaine.toLowerCase(), 'example.com', `${nom} : ${adresse}`);
    }
    if (nom !== 'test.js') for (const s of secrets) assert.ok(!s.test(texte), `${nom} : motif ${s}`);
  }
});

// Exécute le jsCode d'un nœud Code avec des imitations de $input et $().
function executer(dossier, noeud, items, { maintenant = '2026-12-28T07:00:00Z', refs = {} } = {}) {
  const code = wf[dossier].nodes.find((n) => n.name === noeud).parameters.jsCode;
  const journal = [];
  class DateFixe extends Date {
    constructor(...a) { if (a.length) super(...a); else super(maintenant); }
    static now() { return new Date(maintenant).getTime(); }
  }
  const contexte = {
    $input: { all: () => items },
    $: (nom) => ({ itemMatching: (i) => { if (!refs[nom] || !refs[nom][i]) throw new Error('pas de lien'); return refs[nom][i]; } }),
    console: { log: (m) => journal.push(m) },
    Date: DateFixe,
  };
  const sortie = vm.runInNewContext(`(function () {\n${code}\n})()`, contexte, { timeout: 2000 });
  // Repasse les objets dans le contexte principal pour les comparaisons.
  return { sortie: JSON.parse(JSON.stringify(sortie)), journal };
}

console.log('Nœuds Code : syntaxe et couverture');
const testes = new Set(['Valider les champs', 'Journaliser le rejet', 'Classer les pièces jointes', 'Préparer la ligne de journal', 'Calculer les totaux de la semaine']);
test('chaque nœud Code a des tests et accepte une entrée vide', () => {
  for (const d of DOSSIERS) for (const n of wf[d].nodes.filter((x) => x.type.endsWith('.code'))) {
    assert.ok(testes.has(n.name), `nœud Code non testé : ${n.name}`);
    const { sortie } = executer(d, n.name, []);
    assert.ok(Array.isArray(sortie));
  }
});

console.log('01 - formulaire');
const F = DOSSIERS[0];
const bon = { nom: '  Camille   Exemple ', email: ' Camille@Example.com ', telephone: '01 23 45 67 89', message: 'Bonjour,\nje voudrais un devis.' };
const valider = (json) => executer(F, 'Valider les champs', [{ json }]).sortie[0].json;
test('envoi correct : nettoyé, daté à Paris', () => {
  const r = valider(bon);
  assert.strictEqual(r.valide, true, r.erreurs.join());
  assert.strictEqual(r.nom, 'Camille Exemple');
  assert.strictEqual(r.email, 'camille@example.com');
  assert.strictEqual(r.date, '2026-12-28 08:00:00');
  assert.ok(r.message.includes('\n'));
});
test('téléphone facultatif (null)', () => assert.strictEqual(valider({ ...bon, telephone: null }).valide, true));
test('entrées vides ou mal formées : rejet sans plantage', () => {
  for (const json of [{}, { nom: null, email: null, message: null }, { nom: ['x'], email: {}, message: 42 },
    { ...bon, email: 'pas-une-adresse' }, { ...bon, email: 'a@example.com,b@example.com' },
    { ...bon, telephone: 'abc' }, { ...bon, message: 'x'.repeat(5001) }, { ...bon, nom: '   ' }]) {
    const r = valider(json);
    assert.strictEqual(r.valide, false, JSON.stringify(json).slice(0, 80));
    assert.ok(r.erreurs.length);
  }
  assert.strictEqual(executer(F, 'Valider les champs', [{}]).sortie[0].json.valide, false);
});
test('saut de ligne retiré du nom (objet de l\'e-mail)', () => assert.strictEqual(valider({ ...bon, nom: 'A\r\nBcc: x' }).nom, 'A Bcc: x'));
test('journal de rejet sans données personnelles', () => {
  const { journal } = executer(F, 'Journaliser le rejet', [{ json: { erreurs: ['e-mail : adresse invalide'], nom: 'Camille' } }, {}]);
  assert.strictEqual(journal.length, 2);
  assert.ok(!journal.join().includes('Camille'));
});

console.log('02 - pièces jointes');
const P = DOSSIERS[1];
const pj = (fileName, extra = {}) => ({ fileName, data: 'AA==', mimeType: 'application/octet-stream', ...extra });
const classer = (from, fichiersJoints) => executer(P, 'Classer les pièces jointes', [{
  json: { from, subject: 'Test' },
  binary: Object.fromEntries(fichiersJoints.map((f, i) => [`attachment_${i}`, f])),
}]).sortie;
test('classement par extension, un élément par fichier', () => {
  const r = classer('Camille <camille@example.com>', [pj('photo.JPG'), pj('devis.pdf'), pj('ventes.xlsx'), pj('truc.zzz')]);
  assert.deepStrictEqual(r.map((x) => x.json.categorie), ['images', 'documents', 'tableurs', 'autres']);
  assert.strictEqual(r[0].json.nomFichier, '2026-12-28_photo.JPG');
  assert.strictEqual(r[0].json.dossierId, 'ID_DOSSIER_IMAGES');
  assert.ok(r[0].binary.data);
  assert.strictEqual(r[3].pairedItem.item, 0);
});
test('l\'expéditeur est prioritaire', () => assert.strictEqual(classer('COMPTABILITE@example.com', [pj('a.jpg')])[0].json.categorie, 'factures'));
test('fichiers exécutables ignorés', () => assert.strictEqual(classer('a@example.com', [pj('virus.exe'), pj('x.pdf.js'), pj('y.exe. ')]).length, 0));
test('noms dangereux, absents ou très longs', () => {
  const r = classer('', [pj('../../etc/pa:ss?.pdf'), pj(undefined, { fileExtension: 'png' }), pj(`${'a'.repeat(300)}.pdf`), pj('constructor')]);
  assert.ok(!/[\\/:?]/.test(r[0].json.nomFichier));
  assert.strictEqual(r[1].json.categorie, 'images');
  assert.ok(r[2].json.nomFichier.length <= 161 && r[2].json.nomFichier.endsWith('.pdf'));
  assert.strictEqual(r[3].json.categorie, 'autres');
});
test('sans pièce jointe ou élément mal formé : aucune sortie, aucun plantage', () => {
  for (const item of [{}, { json: {} }, { json: { from: 42 }, binary: {} }, { binary: { attachment_0: null } }]) {
    assert.strictEqual(executer(P, 'Classer les pièces jointes', [item]).sortie.length, 0);
  }
});
test('ligne de journal avec et sans lien vers la pièce jointe', () => {
  const refs = { 'Classer les pièces jointes': [{ json: { nomFichier: 'a.pdf', expediteur: 'a@example.com', objet: 'Test' } }] };
  const a = executer(P, 'Préparer la ligne de journal', [{ json: { error: 'quota dépassé' } }], { refs }).sortie[0].json.ligneJournal;
  assert.ok(a.includes('a.pdf') && a.includes('quota dépassé'), a);
  const b = executer(P, 'Préparer la ligne de journal', [{ json: { error: { message: 'refusé' } } }, {}]).sortie;
  assert.ok(b[0].json.ligneJournal.includes('refusé'));
  assert.ok(b[1].json.ligneJournal.includes('erreur inconnue'));
});

console.log('03 - rapport hebdomadaire');
const R = DOSSIERS[2];
const rapport = (lignes, options) => executer(R, 'Calculer les totaux de la semaine', lignes.map((json) => ({ json })), options).sortie[0].json;
const L = (Date_, Categorie, Montant) => ({ row_number: 2, Date: Date_, Categorie, Montant });
test('totaux de la semaine écoulée et de la précédente', () => {
  const r = rapport([L('21/12/2026', 'Services', '1 234,56 €'), L('2026-12-27', 'Produits', 0.1), L('27/12/2026', 'Produits', 0.2),
    L(46377, 'Services', '10.00'), L('20/12/2026', 'Services', 100), L('28/12/2026', 'Services', 999), L('01/01/2020', 'Services', 5)]);
  // 46377 = 21/12/2026
  assert.strictEqual(r.total, 1244.86);
  assert.strictEqual(r.nbLignes, 4);
  assert.strictEqual(r.totalPrecedent, 100);
  assert.strictEqual(r.nbIgnorees, 0);
  assert.ok(r.sujet.includes('du 21/12/2026 au 27/12/2026'), r.sujet);
});
test('tableur vide : rapport à zéro', () => {
  for (const lignes of [[], [{}], [L('', '', '')]]) {
    const r = rapport(lignes);
    assert.strictEqual(r.total, 0);
    assert.strictEqual(r.nbIgnorees, 0);
    assert.ok(r.html.includes('Aucune ligne'));
  }
});
test('lignes mal formées comptées et signalées', () => {
  const r = rapport([L('31/02/2026', 'a', 1), L('hier', 'a', 1), L('21/12/2026', 'a', 'douze'), L('21/12/2026', 'a', ''),
    L(null, 'a', null), L({}, 'a', []), { date: '21/12/2026', montant: 5 }]);
  assert.strictEqual(r.total, 0);
  assert.strictEqual(r.nbIgnorees, 7);
  assert.ok(r.html.includes('ignorée'));
});
test('HTML échappé', () => {
  const r = rapport([L('21/12/2026', '<script>alert(1)</script>', 1)]);
  assert.ok(!r.html.includes('<script>') && r.html.includes('&lt;script&gt;'));
});
test('dimanche soir UTC = lundi à Paris, et changement d\'année', () => {
  assert.ok(rapport([], { maintenant: '2026-12-27T23:30:00Z' }).sujet.includes('du 21/12/2026 au 27/12/2026'));
  assert.ok(rapport([], { maintenant: '2027-01-04T07:00:00Z' }).sujet.includes('du 28/12/2026 au 03/01/2027'));
});

console.log('Import réel dans n8n (Docker)');
const docker = (args, timeout) => spawnSync('docker', args, { encoding: 'utf8', timeout });
const info = docker(['info'], 10000);
if (info.status !== 0) {
  console.log('  NON FAIT : Docker absent ou arrêté. L\'import n\'est pas vérifié par ce script.');
} else if (docker(['image', 'inspect', 'docker.n8n.io/n8nio/n8n'], 10000).status !== 0) {
  console.log('  NON FAIT : image docker.n8n.io/n8nio/n8n absente (ce script ne télécharge rien).');
} else {
  const nom = `n8n-test-import-${process.pid}`;
  test('import des trois fichiers dans un conteneur jetable sans port publié', () => {
    try {
      const c = docker(['run', '-d', '--name', nom, '--network', 'none', '--entrypoint', 'sleep', 'docker.n8n.io/n8nio/n8n', '90'], 15000);
      assert.strictEqual(c.status, 0, c.stderr);
      for (const d of DOSSIERS) {
        docker(['cp', path.join(__dirname, d, 'workflow.json'), `${nom}:/tmp/${d}.json`], 10000);
        const r = docker(['exec', nom, 'n8n', 'import:workflow', `--input=/tmp/${d}.json`], 15000);
        assert.strictEqual(r.status, 0, `${d} : ${r.stdout}${r.stderr}`);
      }
    } finally {
      docker(['rm', '-f', nom], 15000);
    }
  });
}

console.log(`\n${reussis} réussi(s), ${echecs} échec(s)`);
process.exit(echecs ? 1 : 0);
