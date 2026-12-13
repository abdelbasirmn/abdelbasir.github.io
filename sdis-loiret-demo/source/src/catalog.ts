export const AGENTS = {
  "A01": [
    "Pilotage",
    "Plan, coordination et synthèse"
  ],
  "A02": [
    "Ingénierie des données",
    "Profilage CSV, contrôle et couverture"
  ],
  "A03": [
    "Analyse & BI",
    "Indicateurs, recettes et limites métier"
  ],
  "A04": [
    "GitHub",
    "Snapshots, PR, revues et brouillons"
  ],
  "A05": [
    "Assurance qualité",
    "Contrôle des sources avant synthèse"
  ],
  "A06": [
    "Documentation HETIC",
    "Conformité, checklist et preuves"
  ]
} as const;
export const FLOWS = {
  "AUDIT": [
    "W01",
    "Audit complet",
    [
      "A02",
      "A04",
      "A06"
    ],
    true
  ],
  "HETIC": [
    "W02",
    "Livrables HETIC",
    [
      "A04",
      "A06"
    ],
    false
  ],
  "PR": [
    "W03",
    "Analyse d’une PR",
    [
      "A04"
    ],
    false
  ],
  "QUALITY": [
    "W04",
    "Contrôle qualité",
    [
      "A02"
    ],
    false
  ],
  "RAG": [
    "W05",
    "Recherche documentaire",
    [
      "A06"
    ],
    false
  ],
  "SUMMARY": [
    "W06",
    "Synthèse pilotage",
    [
      "A03",
      "A04",
      "A06"
    ],
    false
  ],
  "HITL": [
    "W07",
    "Proposition et validation",
    [
      "A04"
    ],
    false
  ],
  "RECOVERY": [
    "W08",
    "Reprise après interruption",
    [
      "A02",
      "A06"
    ],
    false
  ]
} as const;
