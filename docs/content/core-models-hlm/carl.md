---
title: 'CARL'
description: 'Modèle unifié open-weight ModernBERT (ONNX CPU, ~30–50 ms) qui qualifie les messages entrants et les bons de travaux HLM dans un contrat unique de 12 clés.'
sidebar:
  order: 1
  label: 'CARL'
  badge:
    text: '50 ms'
    variant: 'success'
bench: 'carl'
---

`carl-2.0.0` · `ONNX · CPU · ~30–50 ms` · `12 clés unifiées · 0 GPU · 0 €`

**CARL** est le modèle unifié de perception patrimoniale, juridique et financière de **Core Models HLM**. En **30 à 50 millisecondes**, directement sur le processeur (CPU) de votre serveur et sans GPU, il lit et structure deux registres complémentaires dans **un seul et même langage** :

- la **symptomatologie entrante** (`reclamations.message_initial` : locataire, candidat, voisin, gardien) ;
- la **prescription travaux** (`bons_travaux.prestations` : texte BPU brut ou prose libre).

Volontairement **aveugle à l’ERP** — jamais de prix, de prestataire, de SIREN, de code marché, de compte comptable, de dates ni d’attributs patrimoine en entrée — CARL ne lit que le texte brut afin de pouvoir **auditer l’ERP** en toute neutralité.

CARL est le premier modèle de **Core Models HLM** : une [famille](/core-models-hlm/) de modèles open-weight, auto-hébergeables, frugaux et souverains, conçus pour le logement social français. La taxonomie et les données d’entraînement ont été enrichies grâce à la contribution de [Grand Dijon Habitat](https://www.granddijonhabitat.fr/) et de cinq bailleurs sociaux sur le corpus travaux. CARL est un hommage à [Carl von Linné](https://fr.wikipedia.org/wiki/Carl_von_Linn%C3%A9), le « grand nomenclateur », qui a posé les bases de la nomenclature binominale moderne.

Vous souhaitez proposer une amélioration à l’ontologie ou contribuer des messages ou des bons de travaux anonymisés pour améliorer CARL ? Écrivez à [charnould@pierre-ia.org](mailto:charnould@pierre-ia.org).

## Cinq invariants de conception

1. **Cécité absolue à l’ERP** — aucune métadonnée financière, fournisseur ou comptable en entrée : la lecture reste purement factuelle.
2. **Une loi de nommage unique** — **1 mot français ASCII sans underscore par clé** ; singulier = scalaire (`string | null`), pluriel = tableau (`string[]`) ; même clé = même type, même vocabulaire, même sens sur les réclamations comme sur les travaux.
3. **Zéro sentinelle, zéro pont** — aucun `sans_objet`, `indetermine` ni table de correspondance intermédiaire : l’absence vaut `null` (scalaire) ou `[]` (tableau).
4. **Symétrie fractale à 2 niveaux** — axe technique **`metiers` ← `ouvrages`** et axe spatial **`lieux` ← `espaces`**, tous deux gouvernés par la même règle probabiliste ascendante.
5. **Un seul tronc neuronal partagé** — un unique encodeur `mmBERT-base-fra-32768` multi-tâches (`[RECLAMATION]` / `[TRAVAUX]`) partageant les 6 têtes du socle commun (~550 Mo au lieu de deux modèles séparés).

## Deux registres, un seul langage : exemples concrets

### 1. Message entrant (réclamation locataire)

> _« L’eau passe par le toit et coule au plafond de ma salle de bain ! »_

```json title="Sortie JSON de CARL (registre réclamation)"
{
  "domaine": "technique",
  "theme": "enveloppe",
  "motif": "toiture_infiltration",
  "integrite": "intacte",
  "ton": "neutre",
  "metiers": ["enveloppe", "platrerie"],
  "ouvrages": [],
  "lieux": ["logement", "toit_facade"],
  "espaces": ["salle_de_bain", "toiture"],
  "imputations": ["bailleur"],
  "signaux": ["sinistre"]
}
```

### 2. Bon de commande de travaux (BPU multi-lignes)

> _« Tableau NFC 15-100 | Dépose/pose sol PVC séjour | Débarras encombrants | Abattant WC et flexible douche »_

```json title="Sortie JSON de CARL (registre travaux)"
{
  "actes": ["securisation", "remplacement", "entretien"],
  "metiers": ["electricite", "sol", "proprete", "plomberie"],
  "ouvrages": ["tableau", "wc", "robinetterie"],
  "lieux": ["logement"],
  "espaces": ["sejour", "wc", "salle_de_bain", "logement_entier"],
  "imputations": ["bailleur", "locataire"],
  "signaux": ["degradation", "amiante"]
}
```

> [!NOTE]
> **Texte vide ou opaque** — En cas de texte inexploitable (ex. « Forfait de prise en charge »), CARL active `signaux: ["inexploitable"]` et vide toutes les autres clés (`null` ou `[]`, en conservant `ton` sur une réclamation). Si le texte ne dit pas un fait sans ambiguïté, CARL s’abstient.

## Contrat de sortie unifié (12 clés)

| Axe            | Clé           | Type             | Réclamation | Travaux | Rôle                                                                                               |
| -------------- | ------------- | ---------------- | :---------: | :-----: | -------------------------------------------------------------------------------------------------- |
| **Technique**  | `metiers`     | `string[]`       |      ●      |    ●    | 20 métiers HLM canoniques                                                                          |
| **Technique**  | `ouvrages`    | `string[]`       |      ●      |    ●    | 22 ouvrages et équipements sous les 7 métiers composites                                           |
| **Spatial**    | `lieux`       | `string[]`       |      ●      |    ●    | 5 lieux patrimoniaux (+ 2 relationnels en réclamation)                                             |
| **Spatial**    | `espaces`     | `string[]`       |      ●      |    ●    | 19 espaces patrimoniaux (dont `toiture` et `facade`)                                               |
| **Économique** | `imputations` | `string[]`       |      ●      |    ●    | 3 régimes légaux : `bailleur`, `locataire`, `recuperable` (`[]` si vétusté / EDL requis)           |
| **Économique** | `actes`       | `string[]`       |      —      |    ●    | 6 gestes : `entretien`, `remplacement`, `diagnostic`, `fourniture`, `securisation`, `desamiantage` |
| **Enjeux**     | `signaux`     | `string[]`       |      ●      |    ●    | 6 signaux communs + `amiante` (travaux) + `hors_perimetre` (réclamation)                           |
| **GRC**        | `domaine`     | `string \| null` |      ●      |    —    | `technique`, `administratif`, `tranquillite`, `assistance`                                         |
| **GRC**        | `theme`       | `string \| null` |      ●      |    —    | En `technique` : **bijection 20/20 avec `metiers`** (+ `autre`) ; ailleurs : thème GRC             |
| **GRC**        | `motif`       | `string \| null` |      ●      |    —    | Cas atomique principal de routage                                                                  |
| **GRC**        | `integrite`   | `string \| null` |      ●      |    —    | Personnes uniquement : `intacte`, `menacee`, `atteinte`                                            |
| **GRC**        | `ton`         | `string \| null` |      ●      |    —    | Posture envers le bailleur : `neutre`, `insatisfait`, `agressif`                                   |

## Ce que cette unification débloque pour un bailleur

Parce que les réclamations et les bons de travaux partagent exactement les mêmes clés (`metiers`, `ouvrages`, `lieux`, `espaces`, `imputations`, `signaux`) — accompagnées de probabilités calibrées pour le filtrage haute précision (`P95`) — PIERRE exécute en pur SQL, sans aucun coût LLM, les principaux contrôles de gestion et de sécurité HLM :

- **Alertes immédiates et routage** — isoler dès réception les messages où `integrite` vaut `menacee` ou `atteinte` (fuite de gaz, fil électrique dangereux, détresse sociale, incendie), les tons `agressif` et les sécurisations provisoires non suivies d’un bon définitif.
- **Imputations légales et charges récupérables** — détecter les réparations locatives (décret n° 87-712) non refacturées, les sur-imputations ou sous-imputations de charges récupérables (décret n° 87-713) et les hors-forfaits P2 / multiservices.
- **Conformité comptable, fiscale et réglementaire** — repérer les anomalies de TVA (5,5 % / 10 % / 20 %), les composants M31 / GER passés en entretien courant, les garanties construction encore actives (GPA, biennale, décennale) et les gestes invasifs amiante SS4 sur patrimoine construit avant 1997 sans diagnostic récent.
- **Recours, abattements et subventions** — repérer les sinistres hors contexte IRSI, les interventions sûreté en QPV éligibles à l’abattement TFPB, les adaptations PMR / RPLS et les travaux énergétiques sur passoires DPE (`E`, `F`, `G`).
- **Pilotage qualité & reprises prestataires** — croiser directement réclamations et bons de travaux sur les mêmes `metiers`, `ouvrages` et `espaces` pour mesurer les reprises après chantier, sans table de transcodage.

## Fiche technique

| Caractéristique       | Valeur                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------- |
| **Version**           | `carl-2.0.0` (spécification unifiée CARL v2)                                                  |
| **Architecture**      | ModernBERT / LAAT-Gated multi-tâches (socle commun 79 sigmoïdes + tête actes + têtes GRC)     |
| **Modèle de base**    | [mmBERT-base-fra-32768](https://huggingface.co/alphaedge-ai/mmBERT-base-fra-32768) (MIT)      |
| **Longueur maximale** | Jusqu’à 2 048 tokens (couvre les bons TCE multi-lignes et courriels longs sans troncature)    |
| **Poids**             | ONNX · FP32 · opset 18 · ~550 Mo (~136M paramètres)                                           |
| **Exécution**         | CPU standard (~30 à 50 ms par appel, aucun GPU requis, 100 % local)                           |
| **Validation**        | _Leave-One-Landlord-Out_ (LOLO) sur 5 bailleurs + corpus réel GDH + suite adversariale pièges |

## Comment utiliser CARL ?

1. **Automatiquement dans PIERRE** : `pierre install` et `pierre update` déploient CARL localement ; chaque ligne chargée via [`core.reclamations.csv`](/core-data-hlm/tables/reclamations/) et [`core.bons_travaux.csv`](/core-data-hlm/tables/bons-travaux/) est qualifiée automatiquement et injectée dans la base IA.
2. **En test autonome** : téléchargez l’archive depuis la dernière release `carl-*` sur les [releases GitHub](https://github.com/charnould/pierre/releases), décompressez le dossier et exécutez le classifieur CPU local (`classify.py` ou le module TypeScript zéro dépendance inclus).
3. **Dans votre propre applicatif** : selon les conditions de la [licence](https://github.com/charnould/pierre/blob/master/LICENSE.md).

## Ontologie partagée et garde-fous métier

<details>
<summary>Normalisation préalable et règles déterministes (<code>legalize</code> L1→L5)</summary>

Avant l’inférence, deux profils de normalisation stricts (parité bit-à-bit Python ≡ TypeScript) nettoient le texte brut sans altérer le signal utile :

- **Profil `reclamation` (`S1→S2`)** : assainissement CP1252, `NFKC`, réparation `U+FFFD`, retrait des coordonnées PII (email, téléphone, IBAN) et normalisation des espaces, tout en **préservant les accents et la casse** (indispensables pour détecter `ton`).
- **Profil `travaux` (`S1→S10`)** : retire les scories d’export ERP (`###`, lignes annulées `Qté:0`, codes articles, unités collées, PII, segments dupliqués) tout en préservant les acronymes techniques (`NFC 15-100`, `DAAF`, `VMC`, `RAAT`, `PMR`, `IRVE`).

En sortie, `legalize` applique cinq règles déterministes sur les probabilités calibrées (parité Python ≡ TypeScript) :

1. **`L1` — Cohérence ascendante probabiliste** : chaque `espace` remonte sur son `lieu_parent`, chaque `ouvrage` remonte sur son `metier_parent`, `enveloppe` remonte sur `toit_facade`, et le `theme` technique est garanti actif dans `metiers`.
2. **`L2` — Seuillage calibré** : application des seuils F1 régularisés aux têtes sigmoïdes et argmax sur `domaine`/`theme`/`motif`, `integrite` et `ton`.
3. **`L3` — Arbitrage `inexploitable` / `hors_perimetre`** : un texte opaque vide les autres têtes (sauf `ton` en réclamation), sans jamais écraser un métier ou un acte identifié avec certitude (`>= 0,80`).
4. **`L4` — Cohérence `amiante`** : `amiante` (geste physique invasif SS4 sur support potentiellement amianté) est purgé sur `diagnostic` seul, `fourniture` seule ou `desamiantage` SS3 dédié ; une mention « niveau 0 » ou « non amianté » ne l’active jamais.
5. **`L5` — Invariants statutaires `imputations`** : cohérence avec les décrets 87-712 / 87-713 (ex. jamais `recuperable` sur un espace purement privatif ou `toit_facade` ; `bailleur` garanti sur `desamiantage` et `pmr` ; abstention `[]` lorsque la vétusté ou l’état des lieux est nécessaire).

</details>

<details>
<summary>Consulter l’ontologie partagée complète de CARL v2</summary>

```yaml title="carl-ontology.yaml"
metiers: # 20 métiers HLM canoniques (bijection 20/20 avec theme sous domaine = technique)
  # Finitions (4)
  - peinture
  - sol
  - faience
  - platrerie
  # Fluides & énergie (6)
  - plomberie
  - assainissement
  - electricite
  - chauffage
  - gaz
  - ventilation
  # Fermetures & métallerie (2)
  - menuiserie
  - serrurerie
  # Propreté & hygiène (2)
  - proprete
  - nuisibles
  # Sécurité, collectif, enveloppe, structure, extérieurs (6)
  - securite_incendie
  - exterieurs
  - ascenseur
  - enveloppe
  - structure
  - acces

ouvrages: # 22 ouvrages sous les 7 métiers composites
  plomberie: [wc, robinetterie, sanitaire, canalisation]
  chauffage: [chaudiere, radiateur]
  electricite: [tableau, appareillage, courants_faibles]
  menuiserie: [fenetre, volet, porte_interieure]
  acces: [interphonie, portail_porte]
  securite_incendie: [daaf, securite_collective]
  exterieurs: [espaces_verts, cloture, voirie]
  transverses: [ecs, porte_paliere, boite_lettres]

lieux:
  communs: [logement, annexe, parties_communes, toit_facade, abords]
  reclamation_uniquement: [chez_voisin, plusieurs_logements]

espaces: # 19 espaces patrimoniaux groupés par lieu_parent
  logement:
    - cuisine
    - salle_de_bain
    - wc
    - sejour
    - chambre
    - entree_couloir
    - rangement_buanderie
    - balcon_terrasse
    - logement_entier
  annexe: [cave_dependance, garage_box]
  parties_communes: [circulations_communes, locaux_communs, locaux_techniques]
  toit_facade: [toiture, facade]
  abords: [jardin_privatif, voirie_espaces_verts]
  transverse: [parking] # collectif : souterrain -> parties_communes, aérien -> abords

actes: # 6 gestes travaux
  - entretien
  - remplacement
  - diagnostic
  - fourniture
  - securisation
  - desamiantage

imputations: # 3 régimes légaux (abstention [] si EDL / vétusté requis)
  - bailleur # Loi 89-462 art. 6
  - locataire # Décret 87-712 & dégradations
  - recuperable # Décret 87-713

signaux:
  communs: [sinistre, surete, degradation, pmr, energie, inexploitable]
  travaux_uniquement: [amiante]
  reclamation_uniquement: [hors_perimetre]

grc: # Clés scalaires réclamation
  domaine: [technique, administratif, tranquillite, assistance]
  integrite: [intacte, menacee, atteinte]
  ton: [neutre, insatisfait, agressif]
```

</details>

## Attribution du modèle de base

CARL est un modèle fine-tuné à partir de [alphaedge-ai/mmBERT-base-fra-32768](https://huggingface.co/alphaedge-ai/mmBERT-base-fra-32768) (MIT).
