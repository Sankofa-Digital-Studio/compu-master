export type NavigationGuide = {
  pageTitle: string;
  summary: string;
  whatToDo: string[];
  resultsMean: string[];
  nextStep: string;
};

export function getNavigationGuide(pathname: string): NavigationGuide {
  if (pathname.startsWith("/dashboard")) {
    return {
      pageTitle: "Dashboard",
      summary:
        "This is the student control room. It shows the active gate, the current readiness band, top leaks, and the next recovery pressure areas.",
      whatToDo: [
        "Check your readiness band first.",
        "Read the top leaks because they explain where marks are dropping.",
        "Use the active gate or recovery action before moving elsewhere.",
      ],
      resultsMean: [
        "Exam-ready means the current gate is stable enough to progress.",
        "Developing means progress exists but the method is not fully reliable yet.",
        "Unstable means weak control is still costing marks and recovery should happen next.",
        "Critical means the gate foundation is still broken and progression should stop.",
      ],
      nextStep: "Open the active gate if it is not complete. If it is complete, go straight to recovery and fix the top leaks.",
    };
  }

  if (pathname.startsWith("/exam")) {
    return {
      pageTitle: "Active Gate",
      summary:
        "This page is the timed assessment space. It is where the current released gate is completed and where the scored result is attached to your learner record.",
      whatToDo: [
        "Read the gate instructions before answering.",
        "Complete the full gate and submit it once.",
        "After submission, read the leak summary instead of only looking at the percent.",
      ],
      resultsMean: [
        "The percent shows your mark for this gate only.",
        "Recommended focus shows the main leak areas to repair next.",
        "Rubric bars show whether the weakness was accuracy, method, timing, or verification.",
      ],
      nextStep: "Once the gate is submitted, move to recovery and repair the highest leak first.",
    };
  }

  if (pathname.startsWith("/practice")) {
    return {
      pageTitle: "Recovery",
      summary:
        "This page is not generic revision. It is targeted correction built from the latest submitted gate and its leak pattern.",
      whatToDo: [
        "Answer the drills linked to the current leak set.",
        "Read the missing points carefully when feedback is partial or weak.",
        "Use the evidence and resource panels to understand why the answer is expected.",
      ],
      resultsMean: [
        "Strong means the memo points were covered well enough.",
        "Partial means some core ideas were present but key parts are still missing.",
        "Weak means the leak is still open and must be corrected before the next timed task.",
      ],
      nextStep: "Stay here until the dominant leaks make sense, then return to the dashboard or next gate with cleaner method control.",
    };
  }

  if (pathname.startsWith("/students")) {
    return {
      pageTitle: "Student Access",
      summary:
        "This page locks the learner identity on the device. It is where a student selects an existing profile or creates one if none exists yet.",
      whatToDo: [
        "Choose the correct student profile for the current stream.",
        "Use the access number to confirm identity.",
        "Continue into the dashboard once the device lock is set.",
      ],
      resultsMean: [
        "This page does not show academic results.",
        "Its job is identity control so the correct learner data follows the device session.",
      ],
      nextStep: "Lock the correct profile, then move into the dashboard.",
    };
  }

  if (pathname.startsWith("/teacher-access") || pathname.startsWith("/admin")) {
    return {
      pageTitle: "Lecturer Access",
      summary:
        "This area is for lecturer-controlled release, oversight, and intervention management rather than student completion.",
      whatToDo: [
        "Review student progress and leak patterns.",
        "Release the correct next gate instead of opening everything at once.",
        "Use the evidence and source packs to justify interventions.",
      ],
      resultsMean: [
        "Student marks here should be read as intervention signals, not only totals.",
        "Repeated leaks across attempts point to method failure, not bad luck.",
      ],
      nextStep: "Use this area to control progression. Students should return to their own dashboard, gate, or recovery flow.",
    };
  }

  return {
    pageTitle: "Home",
    summary:
      "This is the start of the app. From here the student should identify their profile, open the dashboard, and then move through gate and recovery in order.",
    whatToDo: [
      "Open student access if no learner profile is locked yet.",
      "Use the dashboard to see the current position.",
      "Move from active gate to recovery instead of jumping around randomly.",
    ],
    resultsMean: [
      "The app works in a loop: gate result, leak analysis, targeted recovery, then next gate.",
      "Marks matter, but leaks matter more because they explain what has to be fixed.",
    ],
    nextStep: "Open the full app guide for the full system explanation, then lock a student profile and begin from the dashboard.",
  };
}
