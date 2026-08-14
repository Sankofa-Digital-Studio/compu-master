import "server-only";

import type { ComptiaModuleTwoLeak } from "@/lib/comptiaModuleTwoContent";
export type { ComptiaModuleTwoLeak } from "@/lib/comptiaModuleTwoContent";

/* Answer key: server-only. Do not import this module into learner components. */
const assessedScenarios = {
  branches: {
    correct: "wan",
    closestDistractor: "man",
    clue: "The branches are in distant cities and depend on provider infrastructure.",
    recovery: {
      SCALE_OVER_PURPOSE: "Multiple buildings alone do not make a MAN. Compare the geographic reach and provider dependency before deciding.",
      WIRELESS_IS_INTERNET: "Technology words do not decide the classification here. The controlling clues are distance and provider links.",
      ROUTER_EQUALS_WAN: "A router is not enough evidence by itself. The wide geographic reach and carrier links make this a WAN.",
      STORAGE_BY_DISTANCE: "SAN is defined by specialised storage traffic, not by an organisation having several sites.",
    },
  },
  storage: {
    correct: "san",
    closestDistractor: "lan",
    clue: "Dedicated block-level storage traffic defines a SAN, regardless of the room or building size.",
    recovery: {
      SCALE_OVER_PURPOSE: "Do not decide from room size alone. The dedicated storage purpose is the controlling clue.",
      WIRELESS_IS_INTERNET: "No wireless-access clue is present. Focus on the specialised storage traffic described.",
      ROUTER_EQUALS_WAN: "No distant-site or provider-link clue is present. This is defined by storage function, not routing.",
      STORAGE_BY_DISTANCE: "SAN is recognised by dedicated storage traffic and block-level access, not geographic distance.",
    },
  },
} as const;

export function evaluateComptiaModuleTwo(input: { scenarioId: string; selectedId: string; rejectedId: string }) {
  const scenario = assessedScenarios[input.scenarioId as keyof typeof assessedScenarios];
  if (!scenario) return null;
  const correct = input.selectedId === scenario.correct;
  const eliminatedClosestDistractor = input.rejectedId === scenario.closestDistractor;
  const leak: ComptiaModuleTwoLeak = !correct
    ? input.scenarioId === "storage" ? "STORAGE_BY_DISTANCE" : "SCALE_OVER_PURPOSE"
    : !eliminatedClosestDistractor ? "ROUTER_EQUALS_WAN" : "WIRELESS_IS_INTERNET";
  return { correct, eliminatedClosestDistractor, clue: scenario.clue, recovery: scenario.recovery[leak], leak };
}
