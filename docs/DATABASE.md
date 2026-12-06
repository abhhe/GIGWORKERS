# KAAM-SETU — Database Schema & Entity Relationships

Database: **SQLite** managed via **Prisma ORM** with enforced foreign keys and indexes on frequently queried columns.

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o| WorkerProfile : "has (if WORKER)"
    User ||--o{ Job : "posts (if CUSTOMER)"
    User ||--o{ Review : "writes (if CUSTOMER)"
    User ||--o{ Complaint : "reports"
    User ||--o{ AuditLog : "performs (if ADMIN)"

    WorkerProfile ||--o{ WorkerSkill : "has"
    WorkerProfile ||--o{ PortfolioProject : "showcases"
    WorkerProfile ||--o{ JobApplication : "submits"
    WorkerProfile ||--o{ Review : "receives"
    WorkerProfile ||--o{ VerificationRequest : "requests"

    Job ||--o{ JobSkill : "requires"
    Job ||--o{ JobApplication : "receives"
    Job ||--o{ Review : "generates"

    JobApplication ||--o| Review : "reviewed in"
```

---

## 2. Table Definitions

### 2.1 `User`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `name` | String | Not Null | Display name |
| `email` | String | Unique, Index | Lowercased email |
| `phone` | String? | Unique | Optional 10-digit phone |
| `passwordHash` | String | Not Null | `bcryptjs` hash |
| `role` | String | Not Null, Index | `WORKER` \| `CUSTOMER` \| `ADMIN` |
| `isActive` | Boolean | Default `true` | Admin can suspend/reactivate |
| `isSample` | Boolean | Default `false` | True only for seeded demo accounts |
| `createdAt` | DateTime | Default `now()` | |
| `updatedAt` | DateTime | `@updatedAt` | |

### 2.2 `WorkerProfile`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `userId` | String | Unique FK -> `User.id` (Cascade) | 1:1 with `WORKER` user |
| `workerCode` | String | Unique, Index | Public ID e.g. `KS-W-0001` |
| `primaryTrade` | String | Index | e.g. `Electrician`, `Plumber` |
| `experienceYears` | Int | Default `0` | Self-reported years |
| `city` | String | Index | Normalized city name |
| `area` | String | | Locality/neighborhood |
| `state` | String | | State name |
| `bio` | String | Default `""` | Self-reported summary |
| `dailyRateMin` | Int? | | INR per day |
| `dailyRateMax` | Int? | | INR per day |
| `availabilityStatus` | String | Index, Default `"AVAILABLE"` | `AVAILABLE` \| `BUSY` \| `UNAVAILABLE` |
| `preferredLanguage` | String | Default `"en"` | `en`, `hi`, `te`, `ta` |
| `verificationStatus` | String | Index, Default `"UNVERIFIED"` | `UNVERIFIED` \| `PENDING` \| `VERIFIED` \| `REJECTED` |
| `kaamScore` | Int | Index, Default `0` | Computed `0–100` |
| `kaamScoreBreakdown` | String | Default `"{}"` | JSON breakdown |
| `createdAt` | DateTime | Default `now()` | |
| `updatedAt` | DateTime | `@updatedAt` | |

### 2.3 `WorkerSkill`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `workerProfileId` | String | FK -> `WorkerProfile.id` (Cascade), Index | |
| `name` | String | Index | Normalized skill (e.g. `House Wiring`) |
| Unique constraint | `(workerProfileId, name)` | | Prevents duplicate skills |

### 2.4 `PortfolioProject`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `workerProfileId` | String | FK -> `WorkerProfile.id` (Cascade), Index | |
| `title` | String | Not Null | Project title |
| `category` | String | Not Null | Trade/work type |
| `description` | String | Not Null | Work details |
| `location` | String | | City/area |
| `completedPeriod` | String | | e.g. `Nov 2026` |
| `imageUrl` | String? | | `/uploads/<filename>` |
| `isAiAssisted` | Boolean | Default `false` | Transparency flag |
| `provenance` | String | Default `"SELF_REPORTED"` | `SELF_REPORTED` \| `CUSTOMER_CONFIRMED` |
| `createdAt` | DateTime | Default `now()` | |

### 2.5 `Job`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `customerId` | String | FK -> `User.id` (Cascade), Index | |
| `title` | String | Not Null | |
| `description` | String | Not Null | |
| `tradeCategory` | String | Index | |
| `city` | String | Index | |
| `area` | String | | |
| `minExperienceYears` | Int | Default `0` | |
| `budgetMin` | Int? | | INR |
| `budgetMax` | Int? | | INR |
| `urgency` | String | Default `"NORMAL"` | `IMMEDIATE` \| `NORMAL` \| `FLEXIBLE` |
| `status` | String | Index, Default `"OPEN"` | `OPEN` \| `IN_PROGRESS` \| `COMPLETED` \| `CANCELLED` \| `MODERATED_HIDDEN` |
| `isSample` | Boolean | Default `false` | |
| `createdAt` | DateTime | Default `now()` | |
| `updatedAt` | DateTime | `@updatedAt` | |

### 2.6 `JobSkill`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `jobId` | String | FK -> `Job.id` (Cascade), Index | |
| `name` | String | Index | Required skill |
| Unique constraint | `(jobId, name)` | | |

### 2.7 `JobApplication`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `jobId` | String | FK -> `Job.id` (Cascade), Index | |
| `workerProfileId` | String | FK -> `WorkerProfile.id` (Cascade), Index | |
| `coverNote` | String | Default `""` | |
| `proposedRate` | Int? | | INR |
| `matchScore` | Int | Default `0` | Computed at apply time (`0–100`) |
| `matchExplanation` | String | Default `"[]"` | JSON array of reason strings |
| `status` | String | Index, Default `"APPLIED"` | `APPLIED` \| `SHORTLISTED` \| `HIRED` \| `REJECTED` \| `WITHDRAWN` \| `COMPLETED` |
| `customerConfirmedAt` | DateTime? | | Set when customer confirms completion |
| `createdAt` | DateTime | Default `now()` | |
| `updatedAt` | DateTime | `@updatedAt` | |
| Unique constraint | `(jobId, workerProfileId)` | | One application per worker per job |

### 2.8 `Review`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `jobId` | String | FK -> `Job.id` (Cascade), Index | |
| `applicationId` | String | Unique FK -> `JobApplication.id` (Cascade) | One review per completed engagement |
| `customerId` | String | FK -> `User.id` (Cascade) | |
| `workerProfileId` | String | FK -> `WorkerProfile.id` (Cascade), Index | |
| `rating` | Int | Not Null | `1–5` overall |
| `comment` | String | Default `""` | |
| `isCustomerConfirmed` | Boolean | Default `true` | Always tied to a confirmed job |
| `createdAt` | DateTime | Default `now()` | |

### 2.9 `VerificationRequest`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `workerProfileId` | String | FK -> `WorkerProfile.id` (Cascade), Index | |
| `documentType` | String | Not Null | e.g. `Aadhaar Masked`, `Skill Certificate`, `Reference` |
| `notes` | String | Default `""` | |
| `status` | String | Index, Default `"PENDING"` | `PENDING` \| `APPROVED` \| `REJECTED` |
| `reviewedById` | String? | FK -> `User.id` | Admin user |
| `reviewNotes` | String? | | |
| `createdAt` | DateTime | Default `now()` | |
| `reviewedAt` | DateTime? | | |

### 2.10 `Complaint`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `reporterId` | String | FK -> `User.id` (Cascade), Index | |
| `targetUserId` | String? | FK -> `User.id` | Optional reported user |
| `jobId` | String? | FK -> `Job.id` | Optional related job |
| `reason` | String | Not Null | |
| `description` | String | Not Null | |
| `status` | String | Index, Default `"OPEN"` | `OPEN` \| `INVESTIGATING` \| `RESOLVED` \| `DISMISSED` |
| `resolutionNotes` | String? | | |
| `resolvedById` | String? | FK -> `User.id` | Admin user |
| `createdAt` | DateTime | Default `now()` | |
| `updatedAt` | DateTime | `@updatedAt` | |

### 2.11 `AuditLog`
| Column | Type | Constraints / Indexes | Notes |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | PK | |
| `actorId` | String | FK -> `User.id` (Cascade), Index | Admin who performed action |
| `action` | String | Not Null, Index | e.g. `VERIFY_WORKER`, `MODERATE_JOB`, `RESOLVE_COMPLAINT`, `TOGGLE_USER` |
| `entityType` | String | Not Null | `User`, `WorkerProfile`, `Job`, `Complaint` |
| `entityId` | String | Not Null | |
| `details` | String | Default `"{}"` | JSON summary |
| `createdAt` | DateTime | Default `now()`, Index | |
