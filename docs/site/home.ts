import { join } from 'node:path'

import { renderHtmlShell, SITE } from './layout'
import { withBase } from './markdown'

const PLATES_DIR = join(import.meta.dir, 'plates')

const HOME_CARDS = [
  {
    title: 'Manuel utilisateur',
    href: '/manuel/',
    description:
      'Prendre en main l’application Desktop : réclamations, impayés, synthèses, automatisations et administration.'
  },
  {
    title: 'Core Data HLM',
    href: '/core-data-hlm/',
    description:
      'Le standard ouvert de 7 tables CSV + manifeste JSON, l’outil ETL otto et le benchmark OTTO-bench.'
  },
  {
    title: 'Core Models HLM',
    href: '/core-models-hlm/',
    description:
      'Modèles open-weight, frugaux et sans GPU : CARL (réclamations & travaux, 50 ms), PÉPIN (assurances PDF, 50 ms) et MORSE (dictée vocale locale).'
  },
  {
    title: 'Core Intelligence HLM',
    href: '/core-intelligence-hlm/',
    description:
      'Savoir métier mutualisé : prompts procéduraux, modèles Word/RCS/email, paramétrages et base de connaissances HLM.'
  },
  {
    title: 'Installation & Paramétrage',
    href: '/installation/',
    description:
      'Auto-hébergement en 15 minutes, canaux CM.com et La Poste, coûts, micro-VMs smolVM et conformité DPO/RGPD.'
  },
  {
    title: 'Articles & Notes de fond',
    href: '/articles/',
    description:
      'Analyses économiques (300 M€/an) et choix d’ingénierie (SQLite et un harnais suffisent pour le logement social).'
  }
] as const

export async function renderHomePage(): Promise<string> {
  function href(path: string) {
    return withBase(path, SITE.base)
  }
  const [ottoPlate, modelsPlate, intelPlate, pullPlate] = await Promise.all([
    Bun.file(join(PLATES_DIR, 'otto-plasma-plate.html')).text(),
    Bun.file(join(PLATES_DIR, 'core-models-plasma-plate.html')).text(),
    Bun.file(join(PLATES_DIR, 'core-intelligence-plasma-plate.html')).text(),
    Bun.file(join(PLATES_DIR, 'otto-pull-plate.html')).text()
  ])

  const cardsHtml = HOME_CARDS.map(
    (card) => `<a class="home-card" href="${href(card.href)}">
      <span class="home-card-title">${card.title}</span>
      <span class="home-card-desc">${card.description}</span>
    </a>`
  ).join('')

  return renderHtmlShell({
    title: `${SITE.title} — Documentation`,
    description: SITE.description,
    canonical: `${SITE.url}${href('/')}`,
    markdownHref: href('/llms.txt'),
    currentUrl: '/',
    showMenu: false,
    extraScripts: ['/assets/home.js'],
    body: `<main id="main-content" class="home-main">
  <section class="home-hero">
    <div class="home-hero-copy">
      <h1>Tous les métiers HLM réunis dans une application IA-First, open code et gratuite.</h1>
      <p>PIERRE réunit les équipes HLM au sein d’une même expérience utilisateur et met l’intelligence artificielle au cœur de leur travail. Proposée en <strong>open code</strong>, l’application est auditable, <strong>auto-hébergeable</strong> et <strong>gratuite</strong> pour les bailleurs sociaux.</p>
      <div class="home-cta">
        <a class="btn btn-primary" href="${href('/installation/')}">Déployer PIERRE →</a>
        <a class="btn btn-secondary" href="${href('/manuel/')}">Ouvrir le manuel utilisateur</a>
      </div>
    </div>
    <div class="home-cards">${cardsHtml}</div>
  </section>

  <section class="home-section">
    <article class="prose home-prose">
      <figure class="doc-figure">
        <img src="${href('/images/home.png')}" alt="Écran d’accueil de l’application Desktop PIERRE (version alpha)" />
        <figcaption>Le point de départ de PIERRE (alpha) — portes métier et suivi quotidien.</figcaption>
      </figure>

      <h2>Architecture du projet</h2>

      <h3>D’exports CSV bruts à un socle prêt pour tout environnement agentique</h3>
      <p>L’IA HLM ne commence pas par des modèles plus intelligents, mais par de meilleures données.</p>
      <p><strong>Core Data HLM</strong> définit un référentiel minimal de sept fichiers CSV, intelligible par les humains et directement exploitable par n’importe quel agent IA, sans documentation métier supplémentaire. Il permet de répondre à des questions complexes, comme identifier les logements vacants depuis plus de trois mois dont le dernier bail s’est terminé sans relocation, ou reconstituer au centime près le solde d’un compte locataire. Cette capacité est mesurée par <code>OTTO-bench</code>, benchmark open source sur lequel le format obtient actuellement <strong>49/50</strong>.</p>
      <p><img class="inline-mascot" src="${href('/brand/otto.svg')}" width="20" height="20" alt="" aria-hidden="true" /><strong><code>OTTO</code></strong>, en hommage à Otto Neurath, est un outil ETL open source (CLI), exécuté intégralement dans votre environnement, sans transfert de données vers un serveur externe. Il audite (<code>otto audit</code>), normalise (<code>otto build</code>) les exports hétérogènes de votre SI et les livre au format Core Data HLM, prêts à être injectés dans PIERRE (<code>otto push</code>) ou tout autre environnement agentique.</p>
    </article>

    <div class="home-plate">${ottoPlate}</div>

    <article class="prose home-prose">
      <h3>Des modèles d’IA spécialisés et souverains pour le mouvement HLM</h3>
      <p>Si <strong>Core Data HLM</strong> structure les données déjà présentes dans les systèmes d’information, <strong>Core Models HLM</strong> transforme les textes et documents bruts en données métier directement exploitables.</p>
      <p>Plutôt que de mobiliser une IA-frontière, lente et coûteuse pour chaque opération, Core Models HLM mise sur des modèles compacts, frugaux, souverains, hyper-spécialisés et open-weight, entraînés pour les besoins spécifiques des bailleurs sociaux.</p>
      <p>Auto-hébergeables, ils fonctionnent sur CPU. Ils permettent ainsi de traiter des dizaines de milliers de documents à grande vitesse et à coût nul, tout en garantissant des qualifications reproductibles et une totale maîtrise des données.</p>
      <p>Au sein de <a href="${href('/core-models-hlm/')}">Core Models HLM</a> :</p>
      <ul>
        <li><img class="inline-mascot" src="${href('/brand/carl.svg')}" width="20" height="20" alt="" aria-hidden="true" /><a href="${href('/core-models-hlm/carl/')}">CARL</a> qualifie en 30 à 50 millisecondes les messages entrants (locataires, candidats) et les bons de commande de travaux dans un contrat unifié de 12 clés (métiers, ouvrages, lieux, espaces, actes, imputations, signaux et arbre GRC).</li>
        <li><img class="inline-mascot" src="${href('/brand/pepin.svg')}" width="20" height="20" alt="" aria-hidden="true" /><a href="${href('/core-models-hlm/pepin/')}">PÉPIN</a> audite les attestations d’assurance habitation au format PDF en 50 millisecondes sur 5 contrôles et en extrait les informations utiles au suivi métier, manuel, automatisé ou agentique.</li>
        <li><img class="inline-mascot" src="${href('/brand/morse.svg')}" width="20" height="20" alt="" aria-hidden="true" /><a href="${href('/core-models-hlm/morse/')}">MORSE</a> transcrit 100 % localement sur CPU les dictées vocales des collaborateurs et des locataires, sans GPU ni aucun flux audio sortant.</li>
      </ul>
      <p>Ces modèles rendent possibles la qualification systématique, le contrôle automatisé, les alertes de sécurité et les analyses croisées : des usages industrialisables, sans ressaisie manuelle dans l’ERP ni dépendance à un fournisseur d’IA.</p>
    </article>

    <div class="home-plate">${modelsPlate}</div>

    <article class="prose home-prose">
      <h3>Apprendre à l’IA les processus et le savoir-faire du métier HLM</h3>
      <p>Une IA, aussi puissante soit-elle, ne sert à rien si elle ignore les processus que le bailleur souhaite suivre — pas plus qu’un collaborateur qui travaillerait sans connaître les règles de son organisme.</p>
      <p><strong>Core Data HLM</strong> lui donne accès aux faits ; <strong>Core Models HLM</strong> qualifie les textes et les documents. <a href="${href('/core-intelligence-hlm/')}"><strong>Core Intelligence HLM</strong></a> lui apprend quoi en faire : comment raisonner sur un dossier, quelles vérifications mener, quelles étapes suivre et quelles pièces préparer pour épauler concrètement les équipes.</p>
      <p>Au sein de <a href="${href('/core-intelligence-hlm/')}">Core Intelligence HLM</a> :</p>
      <ul>
        <li>Une <a href="${href('/core-intelligence-hlm/ressources/base-connaissances/')}">base de connaissances partagée</a>, généraliste et commune au mouvement HLM (réglementation locative, charges, réparations, aides au logement, FSL, repères institutionnels), directement combinable avec les procédures internes du bailleur.</li>
        <li>Des <a href="${href('/core-intelligence-hlm/prompts/')}">prompts procéduraux</a>, rédigés en français contrôlé, qui capitalisent sur Core Data et Core Models pour guider l’IA dans le traitement d’un dossier d’impayés, d’une réclamation, d’une relocation ou d’une synthèse 360° (bail, locataire, logement, bâtiment) — en s’en tenant aux faits constatés, sans jamais rien inventer.</li>
        <li>Des <a href="${href('/core-intelligence-hlm/ressources/modeles-documents/')}">modèles de documents et de messages</a> prêts à personnaliser : diagnostic social et financier, plan d’apurement, protocole de cohésion sociale, courrier postal et relances graduées (RCS, SMS, email).</li>
        <li>Des <a href="${href('/core-intelligence-hlm/ressources/parametrages/')}">paramétrages métier</a> de démarrage pour les modules (phases de recouvrement, seuils d’alerte, suivi de remise en location, paniers de réclamations) et les agents conversationnels, publics ou internes.</li>
      </ul>
      <p>Plutôt que de repartir d’une feuille blanche, chaque bailleur peut utiliser ce socle tel quel dès le premier jour, ou l’adapter librement — en français ordinaire et sans développement informatique — à ses propres règles, délais, seuils et ton. Publié sous licence ouverte, ce savoir-faire évolue avec le terrain : les pratiques éprouvées par un organisme peuvent ainsi bénéficier à l’ensemble du mouvement.</p>
    </article>

    <div class="home-plate">${intelPlate}</div>

    <article class="prose home-prose">
      <h3>Ouvrir votre socle Core Data HLM à tout votre SI, sans connecteur payant</h3>
      <p>PIERRE ne crée pas un nouveau silo : il déverrouille votre ERP historique pour tout le reste de votre système d’information. Tout ce que vos équipes et les modèles d’IA enrichissent et valident au quotidien — baux, qualifications CARL, dates de relocation, coordonnées vérifiées, historique des actions, courriers et pièces validés — est immédiatement consommable librement.</p>
      <p><img class="inline-mascot" src="${href('/brand/otto.svg')}" width="20" height="20" alt="" aria-hidden="true" />En sens inverse d’<code>otto push</code>, l’<strong>API ouverte <code>/otto</code></strong> (JSON, CSV, PDF streamés) et le client <strong><code>otto pull</code></strong> (miroir <code>.sqlite</code> auto-incrémental ou dossier CSV) mettent ces données à disposition de tout outil moderne ou historique, sans connecteur propriétaire :</p>
      <ul>
        <li>les <strong>tables Core Data HLM</strong> nettoyées et enrichies (<code>baux</code>, <code>reclamations</code> + CARL, <code>bons_travaux</code> + CARL, patrimoine, écritures, candidatures) ;</li>
        <li>le <strong>journal des activités</strong> et les messages validés à reporter dans votre ERP ;</li>
        <li>les <strong>documents validés</strong> (courriers, recommandés, attestations, plans signés) streamés prêts à archiver en GED.</li>
      </ul>
      <p>Power BI, GED, automatisations, portails, applis internes et votre ERP historique travaillent enfin de concert sur la même réalité à jour, sans ressaisie manuelle ni verrou d’éditeur.</p>
    </article>

    <div class="home-plate">${pullPlate}</div>

    <article class="prose home-prose">
      <h2>Cinq principes fondateurs</h2>
      <ol>
        <li><strong>Une expérience commune à tous les métiers HLM</strong> : réclamations, impayés, relocation, assurance habitation… Les mêmes repères d’un métier à l’autre et une continuité entre les processus et les équipes. Moins de frictions et de ruptures, davantage de capacité d’action et de performance opérationnelle.</li>
        <li><strong>L’IA au cœur du travail, pas greffée sur les logiciels historiques</strong> : votre agent comprend les dossiers, prépare les décisions et communications, exécute les tâches répétitives et mobilise les bonnes personnes au bon moment sur la base de <strong>vos</strong> processus. PIERRE fait travailler les humains et l’IA côte à côte.</li>
        <li><strong>Trois socles mutualisés pour inventer et construire l’IA HLM</strong> : <a href="${href('/core-data-hlm/')}">Core Data HLM</a> donne aux données un langage commun pour les humains et les machines. <a href="${href('/core-models-hlm/')}">Core Models HLM</a> propose des modèles de langage ouverts, compacts et hyper-spécialisés. <a href="${href('/core-intelligence-hlm/')}">Core Intelligence HLM</a> mutualise les connaissances métier, les instructions et les capacités d’action.</li>
        <li><strong>L’évident intégré nativement</strong> : collaboration, notifications, mentions, SMS/RCS, emails, courriers postaux (avec ou sans recommandé), signature électronique et dictée vocale.</li>
        <li><strong>Un actif commun et souverain pour le mouvement HLM</strong> : chaque bailleur garde la maîtrise de ses données, de son hébergement et du modèle d’IA qu’il utilise. Les organismes peuvent enrichir ensemble l’application et transformer leurs contributions locales en progrès collectif.</li>
      </ol>

      <h2>Construire un « commun numérique » pour le mouvement HLM</h2>

      <h3>300 M€/an. Depuis plus de vingt ans</h3>
      <p>Le mouvement HLM consacre chaque année près de <strong>300 millions d’euros</strong> à ses applications métier. Sur vingt ans : <a href="${href('/articles/2026-08-19-300m-for-it/')}">6 milliards</a>.</p>
      <p>Le problème n’est pas tant le montant que ce qu’en obtient en échange le mouvement. Nul ne s’en satisfait, malgré l’engagement de ceux qui ont porté ces systèmes. Ni les locataires, ni les collaborateurs, ni les directions informatiques, ni les directions générales.</p>
      <p>Les progrès de l’intelligence artificielle rendent aujourd’hui possible une nouvelle génération de logiciels HLM. Le principal enjeu devient collectif : organiser et conduire cette transformation.</p>

      <h3>On ne greffe pas l’IA sur les logiciels d’hier</h3>
      <p>Au fil des décennies, <strong>les logiciels HLM historiques ont trop accumulé</strong>. Trop d’interfaces, trop de dette technique, trop de code spaghetti, trop de feuilles de route qui s’étirent à l’infini. Cette accumulation frustre les utilisateurs, complexifie les processus, introduit des lenteurs et progressivement, mais sûrement, fait diverger les outils des pratiques du quotidien.</p>
      <p>À l’image d’un directeur général HLM qui oublierait ce qu’est le métier de gardien, les éditeurs logiciels ont oublié le terrain.</p>
      <p>Introduire l’IA dans les processus HLM ne consiste pas à superposer un chatbot à des logiciels inchangés. <strong>Il faut réinventer le logiciel lui-même</strong>, ainsi que la structure des données sur laquelle il repose.</p>
      <p>PIERRE est un <strong>applicatif « User-First × IA-First »</strong> : l’intelligence artificielle n’est utile que lorsqu’elle simplifie concrètement le travail et renforce la capacité d’action des équipes. Son principe : « <strong>Human + IA : side-by-side</strong> ».</p>

      <h3>Pas de données métier, pas d’IA métier</h3>
      <p>Sans données structurées et à jour, pas de systèmes agentiques capables d’interpréter les données et les dossiers. Sans données réelles, pas de modèles de langage spécialisés. <strong>L’IA HLM ne se décrète pas : elle s’invente et se construit</strong>.</p>
      <p><a href="${href('/core-data-hlm/')}">Core Data HLM</a> définit un référentiel de données minimal, robuste et intelligible par les humains comme par les machines. Il permet aux systèmes agentiques d’interpréter les données et les dossiers, et démultiplie les usages utiles aux équipes.</p>

      <h3>Le mouvement HLM n’a pas les contraintes de Wall Street</h3>
      <p>À l’échelle du mouvement, les volumes se comptent en millions (de logements, de réclamations, de bons de commande et de quittances). Le « temps réel », quant à lui, s’apprécie et se mesure en minutes, non en millisecondes. Divisée par le nombre de bailleurs, cette échelle est — quoi qu’en dise le gotha HLM informatique — anecdotique.</p>
      <p>Dans ce contexte, une architecture simple n’est pas un manque d’ambition. C’est un choix d’ingénierie : privilégier la robustesse et la sobriété plutôt qu’une complexité inutile et datée. Ce parti pris est exposé dans « <a href="${href('/articles/2026-05-27-rag-sqlite/')}">SQLite et un harnais suffisent pour le logement social français</a> » (article en anglais).</p>
      <p><strong>La simplicité ne se fait pas au détriment de la sécurité</strong>. PIERRE propose nativement une approche BYOK (« Bring Your Own Key ») : chaque bailleur choisit son modèle d’IA, maîtrise ses clés et détermine les conditions d’utilisation. Les traitements agentiques s’exécutent dans des environnements confinés avec une isolation matérielle stricte. Auto-hébergeable, vos données sont à Paris, à Dijon ou ailleurs, à votre discrétion. Auditable, vous pouvez challenger l’implémentation.</p>
      <p>Cette architecture a fait l’objet d’une analyse d’impact relative à la protection des données (AIPD) conduite avec <a href="https://www.granddijonhabitat.fr/" target="_blank" rel="noopener">Grand Dijon Habitat</a>. Souveraineté et sécurité des données <em>by design</em>.</p>

      <h3>Le logiciel comme actif commun</h3>
      <p>Le modèle historique des logiciels HLM repose sur des licences onéreuses, des projets d’intégration coûteux et une forte dépendance à l’éditeur. <strong>PIERRE propose une orthogonale</strong>.</p>
      <p><strong>PIERRE est disponible en open code</strong> : son code est accessible, auditable et auto-hébergeable. Tous les bailleurs sociaux peuvent le télécharger, l’installer et l’utiliser <strong>gratuitement</strong> pour leurs propres besoins (sans licence ni coût par utilisateur), et suggérer des améliorations qui profitent à l’ensemble du mouvement.</p>
      <p>Son <strong>modèle économique</strong> repose sur les contributions libres du mouvement HLM, dans l’esprit de très nombreux projets open source. Sa <strong>gouvernance</strong> reste à inventer à l’intersection de l’USH, des fédérations, des bailleurs et de leurs besoins.</p>
      <p>Depuis 1853, le mouvement HLM construit des communs immobiliers. Il peut désormais construire ses communs numériques. Le logiciel devient ainsi un actif plutôt qu’une dépendance. PIERRE entend constituer cette première brique de <strong>souveraineté numérique</strong> du mouvement HLM. Parce que l’époque est au <em>build</em>.</p>

      <h2>Rejoindre la co-construction</h2>
      <p>Un commun ne vaut que par ceux qui s’en emparent. Un nouvel outil demande toujours un effort. En utiliser une vingtaine, sans cohérence d’interface ni continuité entre les processus, en demande davantage encore, chaque jour.</p>
      <p>PIERRE réduit les obstacles à l’adoption en proposant une expérience utilisateur cohérente pour l’ensemble des métiers. Mais un outil ne transforme pas à lui seul les pratiques : l’implication des équipes, l’exemplarité du management, la formation et l’accompagnement du changement restent essentiels.</p>
      <p>PIERRE se construit actuellement avec <a href="https://www.granddijonhabitat.fr/" target="_blank" rel="noopener">Grand Dijon Habitat</a>. Les organismes qui souhaitent contribuer à ce commun numérique et en développer les usages sont invités à rejoindre la co-construction.</p>

      <h2>Mise en œuvre</h2>

      <aside class="alert alert-caution">
        <p class="alert-title">Attention</p>
        <p><strong>Statut pré-production</strong> — PIERRE est actuellement en version alpha et n’est pas encore prêt pour un déploiement en production ; la mise en production est prévue dans quelques semaines.</p>
      </aside>

      <p>PIERRE est conçu pour une mise en œuvre progressive, sans projet d’intégration de plusieurs mois. En autonomie, les ordres de grandeur sont les suivants :</p>

      <div class="table-scroll" tabindex="0" role="region">
        <table>
          <thead>
            <tr><th>Étape</th><th>Ordre de grandeur</th><th>Guide</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Installation &amp; déploiement</strong></td><td>1 à 2 heures (Linux, DNS, MDM/UEM)</td><td><a href="${href('/installation/deployer/serveur/')}">Serveur Linux</a></td></tr>
            <tr><td><strong>Paramétrage des modules</strong></td><td>De quelques minutes à quelques heures avec le métier</td><td><a href="${href('/manuel/20-admin-encyclopedie/')}">Manuel · Administration</a></td></tr>
            <tr><td><strong>Extraction Core Data HLM</strong></td><td>De quelques heures à quelques jours selon la DSI</td><td><a href="${href('/core-data-hlm/')}">Core Data HLM</a></td></tr>
            <tr><td><strong>Prise en main équipes</strong></td><td>Immédiate, pensée pour le terrain</td><td><a href="${href('/manuel/')}">Manuel utilisateur</a></td></tr>
          </tbody>
        </table>
      </div>

      <p>Nous pouvons vous accompagner à chaque étape : démonstration, cadrage, hébergement, déploiement, paramétrage et formation des équipes — <a href="mailto:charnould@pierre-ia.org">charnould@pierre-ia.org</a>.</p>
    </article>
  </section>
</main>`
  })
}
