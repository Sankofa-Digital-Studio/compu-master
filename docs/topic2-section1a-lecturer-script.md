# Topic 2 Section 1A Lecturer Script and Leak Identifier

## Purpose

Topic 2 Section 1A prepares N5 students to classify network types from scenario clues. The live gate is `gate-01b`, titled **Topic 2 Network Classification Gate**. It is a CBT-style assessment because students must read, select, and submit under a controlled timer, then use the result to expose learning leaks.

The teaching point is simple: a student must not answer from memory alone. They must first find the coverage clue, then classify the network as LAN, MAN, WAN, or Internet-as-WAN.

## Three-Pass Teaching Analysis

### Pass 1: Concept

Explain the concept without jargon.

> A network type is mainly about how far the connected computers are spread. If the computers are close together, the answer is usually LAN. If they are spread across one city, the answer is usually MAN. If they are spread across provinces, countries, or the Internet, the answer is usually WAN.

Strength: this is simple enough for students who know almost nothing.

Weakness: students may over-focus on the number of computers.

Correction for the next pass: force students to identify the place or distance words before selecting an acronym.

### Pass 2: Scenario Discipline

Use this script:

1. Read the whole scenario.
2. Circle the coverage clue.
3. Ask: is it local, city-wide, or wide-area?
4. Select the network type.
5. Give the reason in one sentence.

Strength: the process makes the hidden marking logic visible.

Weakness: students may still confuse MAN and WAN when the scenario says "many branches".

Correction for the next pass: teach that "many branches" is not enough. The location of the branches decides the answer.

### Pass 3: Exam Answer Standard

Require this answer frame:

> It is a [LAN/MAN/WAN] because the scenario covers [coverage clue].

Examples:

| Scenario clue | Correct type | Exam-ready reason |
| --- | --- | --- |
| One school computer lab | LAN | It is a LAN because the network is limited to one local lab. |
| Municipal offices across a city | MAN | It is a MAN because the offices are linked across one city. |
| Bank branches across countries | WAN | It is a WAN because the branches are linked over a very wide area. |
| The public Internet | WAN | The Internet is treated as a global WAN because it connects networks worldwide. |

This pass removes the main weakness from the first two passes: students must justify the choice, not only name it.

## CBT and Psychological Framing

Use these frames consistently.

| Frame | Lecturer move | Student behaviour expected |
| --- | --- | --- |
| Retrieval practice | Ask students to recall LAN, MAN, WAN without notes. | Definitions become easier to access under time pressure. |
| Cognitive load control | Keep the decision tree to local, city, wide. | Students are not overwhelmed by extra theory while classifying. |
| Error-based learning | Treat wrong answers as leak signals, not failure. | Students can name the leak and fix the exact weakness. |
| Metacognition | Ask students to say why the answer is correct. | Students monitor their own clue-reading quality. |
| CBT-style progression | Guide, worked example, challenge gate, recovery. | Students move from support to independent timed performance. |

## Progression Path

Topic 2 Section 1A should move in this order:

1. **Guided recovery**: remove impossible options. If the clue is one room, remove MAN and WAN first.
2. **Supported application**: choose the strongest remaining option using evidence from the scenario.
3. **Independent exam proof**: give the final answer with a reason. The minimum answer is type plus coverage clue.
4. **IED**: not used for N5. Keep IED for NSC/CAT paths only.

## Automated Marking Map

The app marks `gate-01b` with weighted multiple-choice questions. The total is 30 marks. Incorrect responses create leak counts and feed recommended recovery focus.

| Question | Main skill | Marks | Leak if missed |
| --- | --- | ---: | --- |
| g1bq1 | Identify LAN from local area | 4 | THEORY_RECALL |
| g1bq2 | Identify MAN from metro area | 4 | INSTRUCTION_CONTROL |
| g1bq3 | Identify WAN from wide area | 4 | THEORY_RECALL |
| g1bq4 | Use type plus coverage justification | 6 | INSTRUCTION_CONTROL |
| g1bq5 | Treat Internet as WAN context | 4 | THEORY_RECALL |
| g1bq6 | Use "single building" clue | 4 | INSTRUCTION_CONTROL |
| g1bq7 | Check coverage words before answering | 4 | TIME_DISCIPLINE |

## Leak Identifier

| Leak | Evidence in student behaviour | Custom learning path |
| --- | --- | --- |
| THEORY_RECALL | Student cannot remember LAN, MAN, WAN, or Internet-as-WAN. | Return to the classification map, then complete five oral retrieval prompts. |
| INSTRUCTION_CONTROL | Student knows the words but ignores the scenario clue. | Use the clue-highlighting drill before another timed attempt. |
| TIME_DISCIPLINE | Student answers before reading all coverage words. | Use a 20-second read-plan-check routine on three examples before release review. |

## Release Rule

Release `gate-01b` only after `gate-01` is completed, unless the lecturer intentionally uses force release. If the student scores below 50%, do not release Topic 2 Section 2A yet. Assign the custom learning path from the dominant leak and require one recovery evidence upload.

## Lecturer Closing Script

Say this before students start:

> This gate is not asking whether you can repeat acronyms. It is asking whether you can read a scenario like an exam candidate. First find the coverage clue. Then choose LAN, MAN, WAN, or Internet. Then check that your reason matches the clue.
