import type { AttemptState, LeakCode, SubjectCode } from "@/lib/interventionAttempt";

export type GestaltDomain =
  | "document_layout"
  | "spreadsheet_logic"
  | "data_architecture"
  | "systems_infrastructure"
  | "verification_discipline";

export type GestaltDomainMeta = {
  id: GestaltDomain;
  title: string;
  shortTitle: string;
  description: string;
  crossCurriculumCoverage: {
    cat: string;
    nated: string;
    ncvQcto: string;
    certifications: string;
  };
};

export const GESTALT_DOMAINS: Record<GestaltDomain, GestaltDomainMeta> = {
  document_layout: {
    id: "document_layout",
    title: "Document Processing & Layout Precision",
    shortTitle: "Document Layout",
    description:
      "Word processing, typography, document hierarchy, tab stops, complex tables, styles, and automated mail merge.",
    crossCurriculumCoverage: {
      cat: "NSC CAT Paper 1 (Questions 1 & 2: Advanced Word Processing & Integration)",
      nated: "Computer Practice N5 & N6 (Section B: Speed, Tabulation, Display & Mail Merge)",
      ncvQcto: "NCV Office Practice & QCTO End User Computing (Module: Professional Business Documents)",
      certifications: "MOS Word Associate & Expert (Document Management & Formatting)",
    },
  },
  spreadsheet_logic: {
    id: "spreadsheet_logic",
    title: "Spreadsheet Logic & Data Modeling",
    shortTitle: "Spreadsheet Logic",
    description:
      "Formulas, absolute referencing, nested conditionals, lookup functions (VLOOKUP/XLOOKUP), data sorting, filtering, and chart construction.",
    crossCurriculumCoverage: {
      cat: "NSC CAT Paper 1 (Questions 3 & 4: Spreadsheet Logic, Advanced Formulas, and Charts)",
      nated: "Computer Practice N5 & N6 (Section C: Formulas, Logical IF, Linking & Financial Functions)",
      ncvQcto: "NCV Financial Management & QCTO Data Clerk (Module: Numerical Data Analysis & Worksheets)",
      certifications: "MOS Excel Expert (Data Analysis & Logic Modeling)",
    },
  },
  data_architecture: {
    id: "data_architecture",
    title: "Data Management & Information Queries",
    shortTitle: "Data Architecture",
    description:
      "Relational structures, primary keys, SQL/QBE query criteria, calculated fields, grouped reports, and data validation.",
    crossCurriculumCoverage: {
      cat: "NSC CAT Paper 1 (Question 5: Access Database Design, Query Criteria, Reports)",
      nated: "Information Processing N6 & Computer Practice N6 (Section D: Relational Records & Export)",
      ncvQcto: "NCV Systems Development Level 3 & QCTO Software Practitioner (Module: Relational Database Basics)",
      certifications: "Oracle Database Foundations & CompTIA ITF+ (Database Concepts)",
    },
  },
  systems_infrastructure: {
    id: "systems_infrastructure",
    title: "Systems, Cloud Collaboration & Digital Theory",
    shortTitle: "Systems & Infrastructure",
    description:
      "Computer architecture, storage hierarchies, network protocols, cloud collaboration, web structure (HTML), cybersecurity, and digital hygiene.",
    crossCurriculumCoverage: {
      cat: "NSC CAT Paper 2 Theory (Hardware, Networks, Internet Technologies, HTML, Security)",
      nated: "Computer Practice N5/N6 Section A Theory & Information Processing Systems",
      ncvQcto: "NCV ICT Level 2-4 & QCTO Tech Support Specialist (Module: Hardware & Network Essentials)",
      certifications: "CompTIA A+ (Core 1 & Core 2) & Cisco Certified Support Technician",
    },
  },
  verification_discipline: {
    id: "verification_discipline",
    title: "Exam & Practical Verification Discipline",
    shortTitle: "Verification Discipline",
    description:
      "Strict instruction adherence, timed pacing control, screenshot evidence capture, proofreading, and error defense under pressure.",
    crossCurriculumCoverage: {
      cat: "NSC CAT Practical Assessment Task (PAT) & Final Practical Exam Verification Standards",
      nated: "DHET National Examination 3-hour Timed Rules & Chief Marker Verification Rubrics",
      ncvQcto: "QCTO Final Integrated Summative Assessment (FISA) Proof-of-Work Portfolios",
      certifications: "Performance-Based Testing (PBT) in Cisco & CompTIA Environments",
    },
  },
};

const LEAK_TO_GESTALT: Record<LeakCode, GestaltDomain> = {
  WORD_LAYOUT: "document_layout",
  MAIL_MERGE: "document_layout",
  PRINT_OUTPUT: "document_layout",
  RIBBON_NAV: "document_layout",

  EXCEL_REFERENCING: "spreadsheet_logic",
  EXCEL_FUNCTIONS: "spreadsheet_logic",
  SORT_FILTER: "spreadsheet_logic",

  DATABASE_LOGIC: "data_architecture",

  HTML_SYNTAX: "systems_infrastructure",
  NOTEBOOK_WORKFLOW: "systems_infrastructure",
  COMMUNICATION_THEORY: "systems_infrastructure",
  CLOUD_COLLAB: "systems_infrastructure",
  THEORY_RECALL: "systems_infrastructure",
  THEORY_EXPLANATION: "systems_infrastructure",
  FILE_MGMT: "systems_infrastructure",

  INSTRUCTION_CONTROL: "verification_discipline",
  TIME_DISCIPLINE: "verification_discipline",
  SCREENSHOT_EVIDENCE: "verification_discipline",
  INTEGRATION_CONTROL: "verification_discipline",
};

export function getGestaltDomain(leakCode: LeakCode): GestaltDomain {
  return LEAK_TO_GESTALT[leakCode] ?? "verification_discipline";
}

export function getGestaltDomainMeta(domain: GestaltDomain): GestaltDomainMeta {
  return GESTALT_DOMAINS[domain];
}

export function getAllGestaltDomains(): GestaltDomainMeta[] {
  return Object.values(GESTALT_DOMAINS);
}

export type GestaltDomainAggregation = {
  domain: GestaltDomain;
  title: string;
  shortTitle: string;
  totalAttemptsEvaluated: number;
  leakRecurrences: number;
  estimatedHealthScore: number; // 0 - 100
  status: "solid" | "developing" | "vulnerable";
};

export function aggregateGestaltHealth(
  attempts: AttemptState[]
): Record<GestaltDomain, GestaltDomainAggregation> {
  const domainKeys: GestaltDomain[] = [
    "document_layout",
    "spreadsheet_logic",
    "data_architecture",
    "systems_infrastructure",
    "verification_discipline",
  ];

  const aggregations: Record<GestaltDomain, GestaltDomainAggregation> = {
    document_layout: {
      domain: "document_layout",
      title: GESTALT_DOMAINS.document_layout.title,
      shortTitle: GESTALT_DOMAINS.document_layout.shortTitle,
      totalAttemptsEvaluated: 0,
      leakRecurrences: 0,
      estimatedHealthScore: 100,
      status: "solid",
    },
    spreadsheet_logic: {
      domain: "spreadsheet_logic",
      title: GESTALT_DOMAINS.spreadsheet_logic.title,
      shortTitle: GESTALT_DOMAINS.spreadsheet_logic.shortTitle,
      totalAttemptsEvaluated: 0,
      leakRecurrences: 0,
      estimatedHealthScore: 100,
      status: "solid",
    },
    data_architecture: {
      domain: "data_architecture",
      title: GESTALT_DOMAINS.data_architecture.title,
      shortTitle: GESTALT_DOMAINS.data_architecture.shortTitle,
      totalAttemptsEvaluated: 0,
      leakRecurrences: 0,
      estimatedHealthScore: 100,
      status: "solid",
    },
    systems_infrastructure: {
      domain: "systems_infrastructure",
      title: GESTALT_DOMAINS.systems_infrastructure.title,
      shortTitle: GESTALT_DOMAINS.systems_infrastructure.shortTitle,
      totalAttemptsEvaluated: 0,
      leakRecurrences: 0,
      estimatedHealthScore: 100,
      status: "solid",
    },
    verification_discipline: {
      domain: "verification_discipline",
      title: GESTALT_DOMAINS.verification_discipline.title,
      shortTitle: GESTALT_DOMAINS.verification_discipline.shortTitle,
      totalAttemptsEvaluated: 0,
      leakRecurrences: 0,
      estimatedHealthScore: 100,
      status: "solid",
    },
  };

  for (const attempt of attempts) {
    if (!attempt.submittedAt) continue;

    const leaks = attempt.leakCounts ?? {};
    for (const [leakKey, count] of Object.entries(leaks)) {
      if (typeof count !== "number" || count <= 0) continue;
      const domain = getGestaltDomain(leakKey as LeakCode);
      aggregations[domain].leakRecurrences += count;
    }

    // Increment evaluation count for all domains represented
    for (const key of domainKeys) {
      aggregations[key].totalAttemptsEvaluated += 1;
    }
  }

  // Calculate health score: base 100 minus leak penalty scaled to attempt count
  for (const key of domainKeys) {
    const agg = aggregations[key];
    if (agg.totalAttemptsEvaluated === 0) {
      agg.estimatedHealthScore = 100;
      agg.status = "solid";
      continue;
    }

    const leakRatePerAttempt = agg.leakRecurrences / agg.totalAttemptsEvaluated;
    // Each leak per attempt deducts ~15 points
    const calculated = Math.max(0, Math.min(100, Math.round(100 - leakRatePerAttempt * 18)));
    agg.estimatedHealthScore = calculated;

    if (calculated >= 75) {
      agg.status = "solid";
    } else if (calculated >= 50) {
      agg.status = "developing";
    } else {
      agg.status = "vulnerable";
    }
  }

  return aggregations;
}

