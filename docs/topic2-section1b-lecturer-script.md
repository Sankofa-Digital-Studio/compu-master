# Topic 2 Section 1B Lecturer Script and Leak Identifier

## Purpose

Topic 2 Section 1B prepares N5 students to identify network components and connection devices from scenario roles. The live gate is `gate-01b2`, titled **Topic 2 Network Components Gate**. It is a CBT-style assessment because students must read a device role, select the correct component, submit under a fixed timer, and use the result to expose learning leaks.

The teaching point is direct: a student must not choose a component because the word looks familiar. They must first ask what the device does in the scenario.

## Three-Pass Teaching Analysis

### Pass 1: Concept

Explain the concept without jargon.

> A network component has a job. A server provides something. A client uses something. A switch connects devices inside one local network. A router connects different networks. A wireless access point lets wireless devices join the local network.

Strength: students can attach each component to one simple job.

Weakness: students may still confuse devices that both "connect" things.

Correction for the next pass: separate inside-network connection from between-network connection.

### Pass 2: Scenario Discipline

Use this script:

1. Read the whole scenario.
2. Circle the role clue: provides, requests, connects inside, connects between, wireless, or provider link.
3. Ask what job is being described.
4. Select the component.
5. Give the reason in one sentence.

Strength: the process stops label guessing.

Weakness: students may still over-focus on the physical object instead of the network role.

Correction for the next pass: require the answer frame to include both the component and the role clue.

### Pass 3: Exam Answer Standard

Require this answer frame:

> It is a [component] because it [role clue] in the network.

Examples:

| Scenario clue | Correct component | Exam-ready reason |
| --- | --- | --- |
| Provides shared files and controls access | Server | It is a server because it provides shared resources to other computers. |
| Opens or uses shared files | Client/workstation | It is a client because it uses a service from the network. |
| Connects many wired computers in one lab | Switch | It is a switch because it connects devices inside the LAN. |
| Links the LAN to another network or the Internet | Router | It is a router because it forwards traffic between networks. |
| Lets laptops join the school network wirelessly | Wireless access point | It is an access point because it allows wireless devices to join the local network. |

This pass removes the main weakness from the first two passes: students must justify the component by role.

## CBT and Psychological Framing

| Frame | Lecturer move | Student behaviour expected |
| --- | --- | --- |
| Retrieval practice | Ask students to recall the job of server, client, switch, router, access point, and modem. | Component roles become easier to access under time pressure. |
| Cognitive load control | Teach one job per component before mixing scenarios. | Students do not drown in device terminology. |
| Error-based learning | Treat wrong answers as leak signals, not failure. | Students can name whether the error is recall, role reading, or time control. |
| Metacognition | Ask students to say which word in the scenario proved the answer. | Students monitor their own role-clue reading. |
| CBT-style progression | Guide, worked example, challenge gate, recovery. | Students move from supported recognition to independent timed decisions. |

## Progression Path

Topic 2 Section 1B should move in this order:

1. **Guided recovery**: remove impossible components that do not match the role clue.
2. **Supported application**: choose the strongest remaining component using the scenario action.
3. **Independent exam proof**: give the final answer with the component and the role clue.
4. **IED**: not used for N5. Keep IED for NSC/CAT paths only.

## Automated Marking Map

The app marks `gate-01b2` with weighted multiple-choice questions. The total is 35 marks. Incorrect responses create leak counts and feed recommended recovery focus.

| Question | Main skill | Marks | Leak if missed |
| --- | --- | ---: | --- |
| g1b2q1 | Identify server from shared service role | 5 | THEORY_RECALL |
| g1b2q2 | Identify client/workstation from request/use role | 5 | THEORY_RECALL |
| g1b2q3 | Identify switch from inside-LAN wired connection | 5 | INSTRUCTION_CONTROL |
| g1b2q4 | Identify router from between-network connection | 5 | INSTRUCTION_CONTROL |
| g1b2q5 | Identify wireless access point from wireless joining | 5 | THEORY_RECALL |
| g1b2q6 | Use component plus role justification | 5 | INSTRUCTION_CONTROL |
| g1b2q7 | Separate switch/router by inside vs between networks | 5 | TIME_DISCIPLINE |

## Leak Identifier

| Leak | Evidence in student behaviour | Custom learning path |
| --- | --- | --- |
| THEORY_RECALL | Student cannot remember what the component does. | Rebuild the one-job-per-component map, then complete six oral recall prompts. |
| INSTRUCTION_CONTROL | Student knows component names but ignores the scenario role. | Use the role-highlighting drill before another timed attempt. |
| TIME_DISCIPLINE | Student rushes and confuses inside-network with between-network wording. | Use a 20-second read-role-check routine on three examples before release review. |

## Release Rule

Release `gate-01b2` only after `gate-01b` is completed, unless the lecturer intentionally uses force release. If the student scores below 50%, do not release Topic 2 Section 2A yet. Assign the custom learning path from the dominant leak and require one recovery evidence upload.

## Lecturer Closing Script

Say this before students start:

> This gate is not asking whether you recognise device names. It is asking whether you can read what the device does. First find the role clue. Then choose the component. Then check that your reason matches the role.
