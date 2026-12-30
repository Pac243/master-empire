import { createClient, type Client, type InValue } from '@libsql/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const url = process.env.TURSO_DATABASE_URL ??
  `file:${resolve(process.cwd(), 'data', 'master-empire.db')}`;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  throw new Error('TURSO_DATABASE_URL est requise.');
}

const client: Client = createClient({
  url,
  authToken,
  intMode: 'number'
});

type QueryArgs = unknown[];

function normalizeArgs(args: QueryArgs): InValue[] {
  return args.map((value) => {
    if (value === undefined) return null;
    if (typeof value === 'bigint') return Number(value);
    return value as InValue;
  });
}

async function execute(sql: string, args: QueryArgs = []) {
  return client.execute({
    sql,
    args: normalizeArgs(args)
  });
}

export const db = {
  prepare(sql: string) {
    return {
      async all(...args: QueryArgs) {
        const result = await execute(sql, args);
        return result.rows as unknown[];
      },
      async get(...args: QueryArgs) {
        const result = await execute(sql, args);
        return result.rows[0] as unknown;
      },
      async run(...args: QueryArgs) {
        const result = await execute(sql, args);
        return {
          changes: result.rowsAffected,
          lastInsertRowid: result.lastInsertRowid
        };
      }
    };
  },
  async batch(statements: Array<{ sql: string; args?: QueryArgs }>) {
    return client.batch(
      statements.map(({ sql, args = [] }) => ({
        sql,
        args: normalizeArgs(args)
      }))
    );
  }
};

async function columnExists(table: string, column: string): Promise<boolean> {
  const result = await execute(`PRAGMA table_info(${table})`);
  return result.rows.some((col: any) => col.name === column);
}

async function initializeSchema() {
  try {
    const schema = readFileSync(resolve(process.cwd(), 'db/schema.sql'), 'utf8');
    await client.executeMultiple(schema);
  } catch (error) {
    console.error('Erreur initialisation schéma:', error);
  }

  // migrations défensives
  if (await columnExists('registrations', 'user_id') === false) {
    try { await execute('ALTER TABLE registrations ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL'); } catch {}
  }
  try { await execute('CREATE INDEX IF NOT EXISTS idx_registrations_user ON registrations(user_id)'); } catch {}

  if (await columnExists('users', 'status') === false) {
    try { await execute("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'actif' CHECK (status IN ('actif', 'suspendu'))"); } catch {}
  }

  try { await execute('CREATE TABLE IF NOT EXISTS page_views (id INTEGER PRIMARY KEY AUTOINCREMENT, ip TEXT, day TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)'); } catch {}
  try { await execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_page_views_ip_day ON page_views(ip, day)'); } catch {}
  try { await execute('CREATE TABLE IF NOT EXISTS message_reads (user_id INTEGER NOT NULL, message_id INTEGER NOT NULL, PRIMARY KEY(user_id, message_id))'); } catch {}

  if (await columnExists('users', 'updated_at') === false) {
    try { await execute('ALTER TABLE users ADD COLUMN updated_at TEXT DEFAULT CURRENT_TIMESTAMP'); } catch {}
  }

  // migrations pour les nouveaux champs de paiement
  const regColumns = await columnExists('registrations', 'total_amount');
  if (!regColumns) {
    try { await execute("ALTER TABLE registrations ADD COLUMN total_amount TEXT NOT NULL DEFAULT '0'"); } catch {}
  }
  if (!await columnExists('registrations', 'amount_paid')) {
    try { await execute("ALTER TABLE registrations ADD COLUMN amount_paid TEXT NOT NULL DEFAULT '0'"); } catch {}
  }
  if (!await columnExists('registrations', 'amount_remaining')) {
    try { await execute("ALTER TABLE registrations ADD COLUMN amount_remaining TEXT NOT NULL DEFAULT '0'"); } catch {}
  }
  if (!await columnExists('registrations', 'payment_status')) {
    try { await execute("ALTER TABLE registrations ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'impayé' CHECK (payment_status IN ('impayé', 'partiel', 'complet'))"); } catch {}
  }
  if (!await columnExists('registrations', 'invoice_number')) {
    try { await execute('ALTER TABLE registrations ADD COLUMN invoice_number TEXT'); } catch {}
  }
  if (!await columnExists('registrations', 'invoice_generated_at')) {
    try { await execute('ALTER TABLE registrations ADD COLUMN invoice_generated_at TEXT'); } catch {}
  }
  try { await execute('CREATE INDEX IF NOT EXISTS idx_registrations_payment ON registrations(payment_status)'); } catch {}

  // table invoices
  try {
    await execute(`
      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        registration_id INTEGER NOT NULL,
        invoice_number TEXT NOT NULL UNIQUE,
        client_name TEXT NOT NULL,
        client_phone TEXT NOT NULL,
        client_email TEXT NOT NULL,
        item_title TEXT NOT NULL,
        item_type TEXT NOT NULL CHECK (item_type IN ('formation', 'service')),
        total_amount TEXT NOT NULL,
        amount_paid TEXT NOT NULL DEFAULT '0',
        amount_remaining TEXT NOT NULL DEFAULT '0',
        payment_status TEXT NOT NULL DEFAULT 'impayé' CHECK (payment_status IN ('impayé', 'partiel', 'complet')),
        generated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE
      )
    `);
  } catch {}
  try { await execute('CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices(invoice_number)'); } catch {}
  try { await execute('CREATE INDEX IF NOT EXISTS idx_invoices_registration ON invoices(registration_id)'); } catch {}
}

const seedItems = [
  ['formation', 'Anglais', 'Anglais général – Niveau débutant', 'Construisez des bases solides pour parler avec confiance.', 'Niveau A1-A2 : alphabet et prononciation, vocabulaire du quotidien, phrases simples, présentations personnelles, verbes essentiels, présent simple, questions, écoute courte et conversation guidée.', '8 semaines', 'Débutant', 'Sur devis'],
  ['formation', 'Anglais', 'Anglais général – Niveau intermédiaire', 'Communiquez avec aisance dans des situations quotidiennes et professionnelles.', 'Niveau B1-B2 : dialogues variés, temps du passé et du futur, grammaire intermédiaire, vocabulaire professionnel, écriture d’e-mails, discussions guidées, écoute de contenus plus longs et expression d’un avis.', '10 semaines', 'Intermédiaire', 'Sur devis'],
  ['formation', 'Anglais', 'Anglais général – Niveau avancé', 'Parlez avec fluidité, précision et confiance dans toutes les situations.', 'Niveau C1-C2 : débats, expression spontanée, rédaction avancée, compréhension de contenus complexes, argumentation, prononciation fine, présentations et préparation à un usage professionnel ou académique.', '12 semaines', 'Avancé', 'Sur devis'],
  ['formation', 'Anglais', 'Anglais Business', 'Développez votre anglais professionnel pour communiquer avec confiance au travail.', 'Programme orienté monde professionnel : réunions, présentations, négociation, e-mails professionnels, appels téléphoniques, vocabulaire corporate, prise de parole, rédaction de rapports et simulations de situations d’entreprise.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Anglais', 'Anglais accéléré', 'Progressez rapidement avec un programme intensif et ciblé sur vos objectifs.', 'Formation intensive conçue pour apprendre vite : immersion, pratique quotidienne, conversations guidées, mémorisation accélérée, exercices ciblés, suivi personnalisé et objectifs hebdomadaires pour gagner en aisance rapidement.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Bureautique complète', 'Maîtriser les outils indispensables du monde professionnel.', 'Traitement de texte, tableurs, présentations, fichiers et collaboration en ligne.', '6 semaines', 'Débutant', 'Sur devis'],
  ['formation', 'Informatique', 'Développement web', 'Créer des sites modernes avec HTML, CSS, JavaScript et React.', 'HTML/CSS, JavaScript, React, API, responsive design et projet final.', '12 semaines', 'Débutant à intermédiaire', 'Sur devis'],
  ['formation', 'Informatique', 'Analyse de données', 'Transformer des données en décisions claires.', 'Excel avancé, SQL, tableaux de bord, visualisation et étude de cas.', '8 semaines', 'Intermédiaire', 'Sur devis'],
  ['formation', 'Informatique', 'Initiation à l\'Informatique et Environnement Windows', 'Maîtrisez l\'utilisation quotidienne d\'un ordinateur en toute autonomie.', 'Maîtrisez l\'utilisation quotidienne d\'un ordinateur en toute autonomie. Vous apprendrez à naviguer efficacement dans le système Windows, organiser vos dossiers et fichiers de manière professionnelle, utiliser Internet en toute sécurité et gérer une messagerie électronique professionnelle.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Microsoft Word : Rédaction et Mise en Page Professionnelle', 'Apprenez à concevoir des documents administratifs, des rapports et des travaux académiques impeccables.', 'Apprenez à concevoir des documents administratifs, des rapports et des travaux académiques impeccables. Vous maîtriserez la mise en forme avancée, la création automatique de tables des matières, l\'insertion de tableaux et la gestion des en-têtes et pieds de page.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Microsoft Excel : Gestion de Données et Calculs', 'Découvrez l\'outil indispensable du monde professionnel.', 'Découvrez l\'outil indispensable du monde professionnel. Vous apprendrez à concevoir des tableaux structurés, automatiser vos calculs grâce aux formules essentielles (SOMME, MOYENNE, SI), trier et filtrer de grandes listes de données et créer des graphiques clairs pour illustrer vos résultats.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Excel Avancé et Tableaux de Bord Décisionnels', 'Passez à la vitesse supérieure dans l\'analyse de données d\'entreprise.', 'Passez à la vitesse supérieure dans l\'analyse de données d\'entreprise. Vous maîtriserez les fonctions complexes (RECHERCHEV, RECHERCHEX, INDEX/EQUIV), les tableaux croisés dynamiques (TCD) et la création de tableaux de bord interactifs pour le suivi financier, commercial ou logistique.', null, 'Intermédiaire', 'Sur devis'],
  ['formation', 'Informatique', 'Microsoft PowerPoint : Présentations Percutantes', 'Apprenez à captiver votre auditoire lors de vos réunions, conférences ou soutenances.', 'Apprenez à captiver votre auditoire lors de vos réunions, conférences ou soutenances. Vous saurez structurer vos idées, concevoir des diapositives modernes et esthétiques, intégrer des animations fluides et maîtriser les techniques de prise de parole avec support visuel.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Outils Collaboratifs et Cloud', 'Travaillez en équipe à distance avec les outils modernes du Cloud.', 'Travaillez en équipe à distance avec les outils modernes du Cloud. Vous apprendrez à partager et modifier des documents en temps réel sur Google Drive et Google Docs, concevoir des formulaires d\'enquête professionnels avec Google Forms et planifier efficacement vos réunions.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Analyse et Visualisation de Données avec Power BI', 'Transformez des données brutes en rapports visuels stratégiques.', 'Transformez des données brutes en rapports visuels stratégiques pour aider les entreprises à prendre les meilleures décisions. Vous apprendrez à importer, nettoyer et modéliser des données provenant de plusieurs sources afin de créer des rapports dynamiques.', null, 'Intermédiaire', 'Sur devis'],
  ['formation', 'Informatique', 'Design Graphique et Communication Visuelle (Canva & Photoshop)', 'Créez vos propres supports de communication sans dépendre d\'un prestataire externe.', 'Créez vos propres supports de communication sans dépendre d\'un prestataire externe. Vous apprendrez les bases du design graphique pour concevoir des affiches publicitaires, des flyers, des logos et des visuels professionnels adaptés aux réseaux sociaux.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Création de Sites Web Professionnels', 'Apprenez à concevoir, personnaliser et mettre en ligne un site web vitrine ou un blog de A à Z.', 'Apprenez à concevoir, personnaliser et mettre en ligne un site web vitrine ou un blog de A à Z sans avoir besoin de coder. Vous maîtriserez la gestion des pages, l\'intégration de formulaires de contact, l\'optimisation de l\'affichage sur mobile et la sécurisation du site.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Informatique', 'Marketing Digital et Gestion des Réseaux Sociaux', 'Développez la visibilité d\'une marque ou d\'une entreprise sur Internet.', 'Développez la visibilité d\'une marque ou d\'une entreprise sur Internet. Vous apprendrez à élaborer une stratégie de contenu, animer efficacement des pages professionnelles (Facebook, Instagram, LinkedIn) et lancer des campagnes publicitaires ciblées pour attirer des clients.', null, 'Tous niveaux', 'Sur devis'],
  ['formation', 'Autres formations', 'Entrepreneuriat pratique', 'Passer de l’idée à un plan d’action réaliste.', 'Validation d’idée, offre, budget, vente, communication et lancement.', '5 semaines', 'Tous niveaux', 'Sur devis'],
  ['formation', 'Autres formations', 'Management', 'Développez les compétences nécessaires pour manager une équipe avec efficacité.', 'Leadership, organisation du travail, délégation, communication managériale, motivation, prise de décision, gestion des conflits, suivi des objectifs et amélioration de la performance.', '6 semaines', 'Tous niveaux', 'Sur devis'],
  ['service', 'Conseil', 'Conseil stratégique', 'Un accompagnement clair pour décider et avancer.', 'Diagnostic, recommandations, feuille de route et suivi personnalisé.', null, null, 'Sur devis'],
  ['service', 'Développement', 'Développement web & applications', 'Des solutions digitales rapides, sécurisées et adaptées à vos besoins.', 'Analyse, design, développement, tests, mise en ligne et maintenance.', null, null, 'Sur devis'],
  ['service', 'Traduction', 'Traduction professionnelle', 'Des contenus précis, naturels et adaptés à votre audience.', 'Traduction français/anglais, relecture, mise en forme et confidentialité.', null, null, 'Sur devis'],
  ['service', 'Accompagnement', 'Accompagnement académique & professionnel', 'Un soutien personnalisé pour réussir vos projets.', 'CV, lettre de motivation, préparation d’entretien, mémoire et soutenance.', null, null, 'Sur devis'],
  ['service', 'Ingénierie digitale', 'Digitalisation, sites web & applications mobiles', 'Transformez votre idée ou votre activité en une solution numérique performante.', 'Expert ingénieur en digitalisation, je vous accompagne de l’analyse de vos besoins à la mise en production. Services : digitalisation et automatisation des processus, création de sites web professionnels, développement d’applications mobiles, conception d’interfaces, intégration de fonctionnalités et accompagnement technique.', null, null, 'Sur devis']
] as const;

async function initializeSeed() {
  try {
    const count = await db.prepare('SELECT COUNT(*) AS count FROM catalog_items').get() as { count: number };
    if (count.count === 0) {
      await db.batch(seedItems.map((row) => ({
        sql: `
          INSERT INTO catalog_items
            (type, category, title, short_description, details, duration, level, price)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [...row]
      })));
    }
  } catch (error) {
    console.error('Erreur seed:', error);
  }
}

await initializeSchema();
await initializeSeed();
