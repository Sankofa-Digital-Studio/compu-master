# Sankofa Digital Edu_Labs: User Credentials & Authentication Register

**Document Version:** 1.1.0  
**Application Version:** 0.2.8  
**Environment:** Dev & Pilot Deployment  
**Database File:** `data/intervention.db` (SQLite) / Managed Persistence

---

## 1. Executive Overview

This document provides the definitive directory of all pre-configured student identities, lecturer access controls, initial access codes, and passphrase policies active in the Sankofa Edu_Labs database.

Access is partitioned into two distinct security domains:
1. **Student Learner Access**: Individual student profiles bound to single active devices, authenticated via one-time lecturer access codes on first login followed by private student passphrases.
2. **Lecturer / Administrator Access**: Elevated operational access to the Mission Control Console (`/admin`) and release management, secured via a lecturer PIN.

---

## 2. Student Identities & Credential Directory

All student records are seeded into the `identities` table in `data/intervention.db`. The database has been cleanly purged and all 9 accounts are reverted to their initial lecturer access codes with zero saved passwords or device bindings.

| Programme / Subject | Student Code | Full Name | Initial Access Code | Authentication Type | Current Passphrase State |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Computer Practice N5 (`n5`)** | `N5-N5THOSO1` | Ntula Otto Thoso | `N5THOSO1` | Initial Code | Initial code ready (`N5THOSO1`) |
| **Computer Practice N5 (`n5`)** | `N5-N5MOKOTJO1` | Tokelo Mokotjo | `N5MOKOTJO1` | Initial Code | Initial code ready (`N5MOKOTJO1`) |
| **Computer Practice N5 (`n5`)** | `N5-N5LESENYEHO1` | Relebohile Lesenyeho | `N5LESENYEHO1` | Initial Code | Initial code ready (`N5LESENYEHO1`) |
| **Computer Practice N5 (`n5`)** | `N5-N5NKALUSE1` | Lebohang Nkaluse | `N5NKALUSE1` | Initial Code | Initial code ready (`N5NKALUSE1`) |
| **Computer Practice N5 (`n5`)** | `N5-N5KGWARE1` | Reabetswe Kgware | `N5KGWARE1` | Initial Code | Initial code ready (`N5KGWARE1`) |
| **Computer Practice N5 (`n5`)** | `N5-N5HLELISI1` | Refilwe Hlelisi | `N5HLELISI1` | Initial Code | Initial code ready (`N5HLELISI1`) |
| **Computer Practice N6 (`n6`)** | `N6-N6OTTO1` | Mr Otto | `N6OTTO1` | Initial Code | Initial code ready (`N6OTTO1`) |
| **NSC CAT Grade 12 (`cat`)** | `CAT-CATOTTO1` | Mr Otto | `CATOTTO1` | Initial Code | Initial code ready (`CATOTTO1`) |
| **NSC CAT Grade 12 (`cat`)** | `CAT-CATTSHEPANG1` | Tshepang Learner | `CATTSHEPANG1` | Initial Code | Initial code ready (`CATTSHEPANG1`) |

---

## 3. Student Passphrase Security Lifecycle

1. **Roster Lookup & Selection**:
   - The student visits `/students?subject=<code&gt;`.
   - The student chooses their name from the surname-grouped accordions (`A-D`, `E-H`, `I-L`, `M-P`, `Q-T`, `U-Z`).
   - The UI immediately isolates that student profile and hides the rest of the roster and missing-profile inquiry cards.

2. **First-Time Activation (Lecturer Code Claim)**:
   - For accounts without a configured passphrase, the learner enters their **Initial Access Code** (e.g. `N5THOSO1`).
   - The backend validates the code and triggers a mandatory **Passphrase Setup Blocker Modal** (for non-exempt accounts) or logs them in directly.
   - For accounts setting up a passphrase, the learner sets a private, case-sensitive passphrase meeting security constraints:
     - Minimum 12 characters.
     - Contains letters, numbers, and special characters.
   - The passphrase hash is persisted in the `metadata` table under key `student_passphrase:<subject>::<student_code>`.
   - The initial one-time access code is retired once replaced by the student passphrase.

3. **Subsequent Sign-In**:
   - For accounts with a configured passphrase, the input directly requests the student's **Private Passphrase** with a `Show passphrase` toggle.
   - A single-session device cookie (`sankofa-student-access`) is minted upon successful verification.

---

## 4. Lecturer Access & Operational Security

| Role | Access URL | Authentication Method | Default Value | Production Override Variable |
| :--- | :--- | :--- | :--- | :--- |
| **Lecturer / Admin** | `/teacher-access` | Lecturer PIN | `SANKOFA2040` | `TEACHER_ACCESS_PIN_HASH_SHA256` |

- **Security Protocol**:
  - In development and pilot testing, entering `SANKOFA2040` unlocks the Lecturer Mission Control Console at `/admin`.
  - In production, `release.mjs` strictly prohibits default PIN usage and enforces a SHA-256 hashed secret in `TEACHER_ACCESS_PIN_HASH_SHA256`.
  - Logging out a lecturer shows a blocking dialog while invalidating the server token in `teacher_sessions`.

---

## 5. Security & Isolation Invariants

- **Redaction**: Public student roster endpoints (`/api/intervention/students`) redact all access codes, device IDs, and verification hashes from unauthenticated requests.
- **Device Locking**: A device locked to one learner identity rejects attempts to switch to another learner profile without explicit logout.

---

## 6. Database Reset & Clean Command

To purge all stored passphrases, revoke all device bindings, clear active sessions, and revert all learners back to their canonical initial access codes:

```bash
npm run db:clean
```
Or directly:
```bash
node scripts/clean-student-db.mjs
```
