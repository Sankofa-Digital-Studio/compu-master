# UX Metacognition & Feedback Architecture Specification

**Document Version:** 1.0.0  
**Application Version:** 0.2.8  
**Scope:** Navigation, Authentication, Feedback Hierarchy, and Screen Composition

---

## 1. Problem Statement & Metacognitive Critique

An audit of previous iterations surfaced three critical anti-patterns that degraded user confidence and introduced cognitive friction:
1. **Container & Button Duplication**:
   - The navigation drawer contained duplicate "Student Access" links, a redundant "No profile locked" card, and an orange "Student Access" CTA button within the same view.
   - The landing page presented a "Current Learning Path" box containing a nested "Selected Path" box repeating the exact same title, description, and status.
   - The student sign-in page featured a button that scrolled to an input field located immediately beneath it.
2. **Missing State Incoherence**:
   - When a student selected their name from the roster and was typing their passphrase, a "Profile Not Listed? Report missing profile" card remained visible directly below the form, confusing users who had already found and chosen their profile.
3. **Improper Feedback Primitives (Toasts vs. Loaders vs. Blockers)**:
   - Toasts were fired for simple local UI state changes (e.g. clicking an accordion item in the roster), cluttering the screen and distracting the user.
   - Ephemeral toasts were used during navigation transitions, disappearing before users could comprehend them.

---

## 2. Metacognitive Feedback Hierarchy

We establish strict rules for when to use each feedback primitive based on user agency, operational duration, and reversibility.

```
+-----------------------------------------------------------------------------------+
|                                 USER INTERACTION                                  |
+-----------------------------------------------------------------------------------+
          |                                  |                                |
  [Local State Switch]             [Async Data Validation]            [Security Boundary]
          |                                  |                                |
          v                                  v                                v
+----------------------+           +----------------------+           +----------------------+
|   INSTANT REACTIVE   |           |    INLINE LOADER     |           |    HARD BLOCKER      |
|     UI MUTATION      |           |  (Spinner / Pulse)   |           |    MODAL DIALOG      |
+----------------------+           +----------------------+           +----------------------+
| No toast or overlay. |           | Inside the triggered |           | Hard modal barrier;  |
| The screen updates   |           | element (button/card)|           | disables background. |
| state instantly.     |           | Keeps agency intact. |           | E.g.: Passphrase     |
+----------------------+           +----------------------+           | Setup, Logout        |
                                             |                        +----------------------+
                                             v                                   |
                                   +----------------------+                      v
                                   |   ASYNC COMPLETED    |             +--------------------+
                                   +----------------------+             | PAGE REDIRECTION   |
                                      /                \                +--------------------+
                                     /                  \               | Full screen lock   |
                                    v                    v              | preventing double  |
                           [Success Outcome]       [Error State]        | clicks.            |
                                    |                    |              +--------------------+
                                    v                    v
                         +--------------------+ +--------------------+
                         |  EPHEMERAL TOAST   | |  INLINE ALERT BOX  |
                         | Non-obtrusive corner| | Embedded in card   |
                         | 2000ms auto-dismiss| | near affected input|
                         +--------------------+ +--------------------+
```

### 2.1 Inline Loaders
- **Trigger**: User initiates an asynchronous operation by clicking a CTA (e.g. "Confirm learner profile", "Sending profile issue...").
- **Behavior**:
  - The button enters `disabled` state with reduced opacity (`opacity-60`).
  - Text shifts to an active continuous verb (e.g. "Confirming profile access...").
  - An animated pulse bar or spinner activates inside the button container.
- **Rule**: Never freeze the background viewport during standard API calls.

### 2.2 Hard Blockers (Modal Barriers)
- **Trigger**: Mandatory security boundaries, irreversible credential setups, or session invalidation.
- **Examples**:
  - `passphraseSetup`: When a student claims a profile for the first time, a full-screen backdrop (`fixed inset-0 bg-black/75`, `role="dialog"`, `aria-modal="true"`) locks the application until a private 12+ character passphrase is created.
  - `clearingLecturer`: When an instructor signs out, a blocking full-screen modal prevents concurrent network actions while server session tokens are invalidated.
- **Rule**: Must be accessible, trap focus, have explicit ARIA landmark labels, and provide clear explanation.

### 2.3 Ephemeral Toasts
- **Trigger**: Asynchronous notifications where the user does not leave the page (e.g. "Profile issue sent to lecturer").
- **Placement**: Docked to `fixed bottom-6 right-6 z-[160]` with a maximum width of `26rem`.
- **Rule**:
  - Never place toasts dead-center over primary interactive inputs.
  - Automatically dismiss after 2,000 milliseconds.
  - Never fire a toast for purely local state transitions (e.g. selecting an accordion item).

---

## 3. Screen Deduplication Reference

### 3.1 Mobile Navigation Drawer (`src/components/Navbar.tsx`)
- **Before**: "Student Access" listed in primary navigation, followed by "Student Profile: No student profile locked", followed by a duplicate orange "Student Access" button.
- **After**:
  - If locked: Shows personalized learner card with name, access number, subject code, and "Log out student" button.
  - If not locked: Shows a single, elegant "Student Sign In" card inviting the learner to authenticate, with zero duplicate buttons.

### 3.2 Landing Page Hero Card (`src/app/page.tsx`)
- **Before**: Outer "Current Learning Path" card containing a nested "Selected Path" box repeating the title twice.
- **After**: Unified glassmorphic card presenting the Active Learning Path title, curriculum focus, and an aligned "Change learning path" action.

### 3.3 Student Authentication View (`src/app/students/page.tsx`)
- **Before**: Roster accordions, confirmation inputs, and "Profile Not Listed?" card were displayed simultaneously, even after a student chose a profile.
- **After**:
  - **Stage 1 (Browsing)**: Roster accordions with search, surname ranges (`A-D`, `E-H`, etc.), and the "Profile Not Listed?" inquiry card.
  - **Stage 2 (Selected)**: The roster and "Profile Not Listed?" card vanish. Focus narrows to a single centered card containing the selected student's credentials, passphrase input, and primary confirmation CTA with a "← Back to profiles" escape hatch.


---

## 4. Primary Loader Symbol Redesign (Critic Loop & Elimination)

### 4.1 Problem
The legacy loader displayed an unidentifiable geometric cutout (a dark box with an arbitrary tab cutting into a rising orange rectangle) that failed to communicate the brand identity, pedagogical purpose, or educational excellence of Sankofa Digital Edu_Labs.

### 4.2 Brainstormed Candidates
1. **Option 1: The Literal Sankofa Bird Silhouette**
   - *Design*: Traditional Adinkra bird looking backward with an egg on its back.
   - *Critic / Devil's Advocate*: High-frequency vector details (beak, feet, tail feathers) suffer severe aliasing and visual noise when scaled down to compact loader sizes (3.5rem / 48px). Does not support a clean vertical fill animation.
   - *Outcome*: **Eliminated**.
2. **Option 2: The Dual-Arc Circuit Infinity Loop**
   - *Design*: Abstract computing data loop with circuit traces and bus nodes.
   - *Critic / Devil's Advocate*: Overly generic; strips the platform of its distinct African cultural soul and namesake heritage ("Sankofa"). Looks like an interchangeable cloud or telecom icon.
   - *Outcome*: **Eliminated**.
3. **Option 3 (Selected Winner): The Modern Sankofa Mastery Crest**
   - *Design*: Symmetrical Adinkra Sankofa heart-wings curling upward and inward, crowned by an illuminated mastery diamond and radiant core.
   - *Critic / Devil's Advocate*: Balances heritage and technical discipline. Scales with crisp contrast from 32px to 512px. Allows a dynamic liquid-gold fill to illuminate the crest from base to crown as learning spaces boot.
   - *Outcome*: **Selected & Deployed**.
