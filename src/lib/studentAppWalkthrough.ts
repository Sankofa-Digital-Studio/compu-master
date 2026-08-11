export type WalkthroughSegment = {
  id: string;
  hour: number;
  minutes: number;
  title: string;
  appSurface: string;
  route: string;
  studentOutcome: string;
  lecturerPrompt: string;
  evidence: string;
  metacognitiveCheck: string;
  remediationTrigger: string;
};

export const studentAppWalkthroughTotalMinutes = 360;

export const studentAppWalkthroughSegments: WalkthroughSegment[] = [
  {
    id: "access-readiness-map",
    hour: 1,
    minutes: 60,
    title: "Identity, readiness route, and app purpose",
    appSurface: "Home + Student Access",
    route: "/students",
    studentOutcome:
      "Learner understands that the app is an intervention loop, selects the correct subject, locks their profile, and knows why identity control matters.",
    lecturerPrompt:
      "Show the class that every mark, leak, upload, and recovery action must attach to the correct learner profile before any assessment work begins.",
    evidence:
      "Profile selected, subject confirmed, readiness route understood, and learner can state the next page they must open.",
    metacognitiveCheck:
      "Ask: What will go wrong if I use the wrong profile or skip the readiness route?",
    remediationTrigger:
      "If the learner cannot explain the route, keep them on Student Access until they can describe profile, subject, and next step without help.",
  },
  {
    id: "dashboard-decision-centre",
    hour: 2,
    minutes: 60,
    title: "Dashboard as the decision centre",
    appSurface: "Dashboard",
    route: "/dashboard",
    studentOutcome:
      "Learner can read active gate, readiness band, top leaks, marks risk, current curriculum pathway, and next remediation action.",
    lecturerPrompt:
      "Walk through the dashboard top-down once, then force learners to identify only the three panels that decide what they do next.",
    evidence:
      "Learner writes a short action statement: my active gate is X, my risk is Y, my next proof/remediation action is Z.",
    metacognitiveCheck:
      "Ask: Which dashboard signal is evidence and which is just feeling confident?",
    remediationTrigger:
      "If learners scroll randomly, route them back to active gate, top leak, and next remediation only.",
  },
  {
    id: "active-gate-proof",
    hour: 3,
    minutes: 60,
    title: "Active gate attempt and proof discipline",
    appSurface: "Exam / Active Gate",
    route: "/exam",
    studentOutcome:
      "Learner attempts the released gate, plans before answering, and understands that submission creates the evidence used for recovery.",
    lecturerPrompt:
      "Model how to read instructions, predict traps, attempt the task, and submit only after checking output evidence.",
    evidence:
      "Gate submitted or dry-run checklist completed with plan, attempt, and verification notes.",
    metacognitiveCheck:
      "Ask: What did I check before submitting, and what could still be wrong?",
    remediationTrigger:
      "If learners submit without verification, assign verification-discipline remediation before another gate.",
  },
  {
    id: "leaks-recovery-loop",
    hour: 4,
    minutes: 60,
    title: "Leak reading and recovery loop",
    appSurface: "Practice / Recovery",
    route: "/practice",
    studentOutcome:
      "Learner can explain what a leak means, start with the highest-value correction, and complete targeted recovery instead of random revision.",
    lecturerPrompt:
      "Use one visible leak profile and show how a raw mark becomes a correction path: memory, inspection, formula logic, file control, or time discipline.",
    evidence:
      "Recovery drill completed with strong/partial/weak result and one correction note in learner language.",
    metacognitiveCheck:
      "Ask: Did recovery change my method, or did I only memorise an answer?",
    remediationTrigger:
      "If recovery does not change behaviour, repeat with a smaller drill and require a written correction rule.",
  },
  {
    id: "support-evidence-upload",
    hour: 5,
    minutes: 60,
    title: "Support resources, evidence, and file discipline",
    appSurface: "Support + Resources",
    route: "/practice/support",
    studentOutcome:
      "Learner knows when support is released, how to use it without bypassing assessment, and how evidence files must be named, saved, and uploaded.",
    lecturerPrompt:
      "Demonstrate that support resources are not a dumping ground. Every opened resource must connect to a leak, proof task, or lecturer instruction.",
    evidence:
      "Learner opens the correct support path, identifies the reason for using it, and submits or records the correct evidence location.",
    metacognitiveCheck:
      "Ask: Which support item solves my current gap, and what evidence proves I used it properly?",
    remediationTrigger:
      "Wrong-folder, wrong-file, or unsupported resource use routes to file-control and instruction-control remediation.",
  },
  {
    id: "independent-cycle",
    hour: 6,
    minutes: 60,
    title: "Independent app cycle and escalation rules",
    appSurface: "Full loop",
    route: "/guide",
    studentOutcome:
      "Learner can independently move through Student Access, Dashboard, Gate, Recovery, Support, and final reflection without lecturer navigation prompts.",
    lecturerPrompt:
      "Run a timed independent cycle. Intervene only when the learner cannot justify the next action from app evidence.",
    evidence:
      "Completed walkthrough reflection: route used, task attempted, leak/remediation identified, evidence checked, next action chosen.",
    metacognitiveCheck:
      "Ask: Can I justify my next action from evidence, not panic, habit, or guessing?",
    remediationTrigger:
      "If the learner cannot complete the loop, assign the weakest hour segment again before releasing independent LMS progression.",
  },
];

export const walkthroughAcceptanceCriteria = [
  "Student can enter through the correct profile and subject without lecturer rescue.",
  "Student can explain that the dashboard is a decision centre, not a decoration page.",
  "Student can attempt a gate or dry-run gate with plan, execution, and verification evidence.",
  "Student can read a leak and choose targeted recovery rather than random revision.",
  "Student can use support resources only when tied to a leak, proof task, or lecturer instruction.",
  "Student can complete one full app loop and state the next action from evidence.",
];