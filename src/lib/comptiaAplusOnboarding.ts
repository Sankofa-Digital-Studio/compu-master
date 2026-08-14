export type ComptiaOnboardingLeak = "COMMAND_WORD" | "EVIDENCE_FIRST" | "SAFE_SEQUENCE" | "ONE_CHANGE_RULE";

export const comptiaModuleOne = {
  code: "A+ 220-1201 M01",
  title: "Think like a technician",
  objective: "Use scenario evidence and command words to select the next safe troubleshooting action.",
  sourceBoundary: "Module 1 source inventory only; not an official CompTIA publication or a complete exam-preparation programme.",
  reflectionLabels: ["Known", "Inferred", "Guessed"] as const,
  steps: [
    "Read the command word before choosing a technology answer.",
    "Identify the strongest observable clue.",
    "Choose the first safe action that tests one meaningful variable.",
    "Explain why a tempting alternative is too late, unsafe, or unsupported.",
  ],
  scenario: {
    prompt: "A workstation has no network access and the network port has no link light. What should the technician check FIRST?",
    choices: [
      { id: "dns", label: "Change the DNS server address", correct: false, leak: "COMMAND_WORD" as ComptiaOnboardingLeak },
      { id: "cable", label: "Check the cable seating, cable condition, and switch port", correct: true, leak: "EVIDENCE_FIRST" as ComptiaOnboardingLeak },
      { id: "reinstall", label: "Reinstall the network driver", correct: false, leak: "SAFE_SEQUENCE" as ComptiaOnboardingLeak },
      { id: "reset", label: "Reset all network settings", correct: false, leak: "ONE_CHANGE_RULE" as ComptiaOnboardingLeak },
    ],
  },
  recovery: {
    COMMAND_WORD: "FIRST means the earliest justified step. Do not choose a later configuration fix before checking the physical clue.",
    EVIDENCE_FIRST: "No link light is observable evidence of a physical-layer problem. Test the cable and port before making a theory about DNS.",
    SAFE_SEQUENCE: "Start with low-risk checks. Reinstalling software changes the system before the basic connection evidence is tested.",
    ONE_CHANGE_RULE: "Change one meaningful variable at a time so the result can teach you what caused the fault.",
  } satisfies Record<ComptiaOnboardingLeak, string>,
};
