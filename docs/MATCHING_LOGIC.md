# KAAM-SETU — Explainable Matching Logic

## 1. Design Principles

- **Deterministic Foundation:** All matching scores are computed deterministically in `backend/src/services/matching.service.ts` (`evaluateWorkerMatch`).
- **Job-Relevant Factors Only:** Only profession, skills, location, experience, availability, customer-confirmed reputation, work type, and budget are evaluated.
- **Anti-Discrimination:** Sensitive attributes (caste, religion, gender, age, disability) are never accepted or used in scoring.
- **No Unfair Penalties:** Workers without reviews receive a neutral `5/10` reputation baseline. Missing optional job requirements are excluded from normalization rather than treated as negative signals.

## 2. Configurable Weights (`MATCHING_WEIGHTS`)

| Factor | Max Weight | When Applied |
| :--- | :--- | :--- |
| `skill` (Profession & Skills) | `40` | Applied when `profession` or `requiredSkills` is specified |
| `location` (City, Area, State) | `25` | Applied when `city` or `state` is specified |
| `experience` (Years) | `15` | Applied when `minExperienceYears > 0` |
| `availability` | `10` | Always evaluated (`AVAILABLE` = 10, `BUSY` = 3, `UNAVAILABLE` = 0) |
| `reputation` (Customer Reviews) | `10` | Always evaluated (proportional when reviews exist; neutral `5` when 0 reviews) |
| `workType` | `10` | Applied when both job `workType` and worker `preferredEmploymentType` exist |
| `budget` | `10` | Applied when both `budgetMax` and worker `dailyRateMin` exist |

## 3. Score Normalization Formula

$$\text{Score} = \min\left(100, \text{round}\left(\frac{\sum \text{earnedPoints}}{\sum \text{applicableWeights}} \times 100\right)\right)$$

If no criteria are applicable (`applicableWeights === 0`), the score is `0`.

## 4. Explainability Output

Each match result returns:
- `score` (`0–100`)
- `breakdown` (earned points per factor)
- `factors[]` (`factor`, `earned`, `max`, `status`: `MATCHED | PARTIAL | MISSING | NOT_REQUESTED`, `explanation`)
- `reasons[]` (human-readable evidence strings)
