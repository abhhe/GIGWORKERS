export const MATCHING_WEIGHTS = {
  skill: 40,
  location: 25,
  experience: 15,
  availability: 10,
  reputation: 10,
  workType: 10,
  budget: 10,
} as const;

export interface MatchInputWorker {
  profession: string;
  skills: string[];
  specializations: string[];
  city: string;
  area: string;
  state: string;
  experienceYears: number;
  availabilityStatus: string;
  verificationStatus: string;
  averageRating: number | null;
  reviewCount: number;
  portfolioCount?: number;
  preferredEmploymentType?: string;
  dailyRateMin?: number | null;
  dailyRateMax?: number | null;
}

export interface MatchRequirements {
  profession?: string;
  requiredSkills?: string[];
  city?: string;
  area?: string;
  state?: string;
  minExperienceYears?: number;
  availability?: string;
  workType?: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
}

export interface MatchFactorDetail {
  factor: 'skill' | 'location' | 'experience' | 'availability' | 'reputation' | 'workType' | 'budget';
  earned: number;
  max: number;
  status: 'MATCHED' | 'PARTIAL' | 'MISSING' | 'NOT_REQUESTED';
  explanation: string;
}

export interface MatchResult {
  score: number;
  breakdown: {
    skill: number;
    location: number;
    experience: number;
    availability: number;
    reputation: number;
    workType: number;
    budget: number;
  };
  factors: MatchFactorDetail[];
  reasons: string[];
}

export function evaluateWorkerMatch(
  worker: MatchInputWorker,
  req: MatchRequirements
): MatchResult {
  const reasons: string[] = [];
  const factors: MatchFactorDetail[] = [];
  let applicableWeight = 0;

  // 1. Skill & Profession Relevance (40)
  let skillScore = 0;
  const reqSkills = (req.requiredSkills ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const workerTerms = new Set(
    [...worker.skills, ...worker.specializations].map((s) => s.trim().toLowerCase())
  );
  const professionRequested = Boolean(req.profession && req.profession.trim());
  const professionMatches =
    professionRequested &&
    worker.profession.trim().toLowerCase().includes(req.profession!.trim().toLowerCase());

  if (reqSkills.length > 0 || professionRequested) {
    applicableWeight += MATCHING_WEIGHTS.skill;
    if (reqSkills.length > 0) {
      const matchedSkills = reqSkills.filter((rs) =>
        Array.from(workerTerms).some((wt) => wt.includes(rs) || rs.includes(wt))
      );
      const ratio = matchedSkills.length / reqSkills.length;
      skillScore = Math.round(ratio * (professionMatches ? 40 : 32));
      if (professionMatches) skillScore = Math.min(40, skillScore + 8);

      const expText =
        matchedSkills.length > 0
          ? `Matches ${matchedSkills.length}/${reqSkills.length} requested skill(s).`
          : professionMatches
            ? `Profession matches (${worker.profession}), though specific skills were not matched.`
            : 'No requested skills matched.';
      if (matchedSkills.length > 0 || professionMatches) reasons.push(expText);
      factors.push({
        factor: 'skill',
        earned: skillScore,
        max: MATCHING_WEIGHTS.skill,
        status: skillScore === 40 ? 'MATCHED' : skillScore > 0 ? 'PARTIAL' : 'MISSING',
        explanation: expText,
      });
    } else if (professionMatches) {
      skillScore = MATCHING_WEIGHTS.skill;
      const expText = `Profession matches ${worker.profession}.`;
      reasons.push(expText);
      factors.push({
        factor: 'skill',
        earned: skillScore,
        max: MATCHING_WEIGHTS.skill,
        status: 'MATCHED',
        explanation: expText,
      });
    } else {
      factors.push({
        factor: 'skill',
        earned: 0,
        max: MATCHING_WEIGHTS.skill,
        status: 'MISSING',
        explanation: `Requested profession (${req.profession}) does not match (${worker.profession}).`,
      });
    }
  } else {
    factors.push({
      factor: 'skill',
      earned: 0,
      max: MATCHING_WEIGHTS.skill,
      status: 'NOT_REQUESTED',
      explanation: 'No specific profession or skill filter provided.',
    });
  }

  // 2. Location Suitability (25)
  let locationScore = 0;
  const locationRequested = Boolean(req.city?.trim() || req.state?.trim());
  if (locationRequested) {
    applicableWeight += MATCHING_WEIGHTS.location;
    if (req.city && worker.city) {
      const sameCity = worker.city.trim().toLowerCase() === req.city.trim().toLowerCase();
      const sameArea =
        Boolean(req.area) &&
        Boolean(worker.area) &&
        worker.area.trim().toLowerCase() === req.area!.trim().toLowerCase();

      if (sameCity && sameArea) {
        locationScore = MATCHING_WEIGHTS.location;
        const msg = `Located in ${worker.area}, ${worker.city}.`;
        reasons.push(msg);
        factors.push({
          factor: 'location',
          earned: locationScore,
          max: MATCHING_WEIGHTS.location,
          status: 'MATCHED',
          explanation: msg,
        });
      } else if (sameCity) {
        locationScore = 18;
        const msg = `Within preferred city (${worker.city}).`;
        reasons.push(msg);
        factors.push({
          factor: 'location',
          earned: locationScore,
          max: MATCHING_WEIGHTS.location,
          status: 'PARTIAL',
          explanation: msg,
        });
      } else if (
        req.state &&
        worker.state &&
        worker.state.trim().toLowerCase() === req.state.trim().toLowerCase()
      ) {
        locationScore = 8;
        const msg = `Located in ${worker.state}.`;
        reasons.push(msg);
        factors.push({
          factor: 'location',
          earned: locationScore,
          max: MATCHING_WEIGHTS.location,
          status: 'PARTIAL',
          explanation: msg,
        });
      } else {
        factors.push({
          factor: 'location',
          earned: 0,
          max: MATCHING_WEIGHTS.location,
          status: 'MISSING',
          explanation: `Worker is in ${worker.city || 'unspecified city'} (requested ${req.city || req.state}).`,
        });
      }
    } else {
      factors.push({
        factor: 'location',
        earned: 0,
        max: MATCHING_WEIGHTS.location,
        status: 'MISSING',
        explanation: 'Worker location is incomplete.',
      });
    }
  } else {
    factors.push({
      factor: 'location',
      earned: 0,
      max: MATCHING_WEIGHTS.location,
      status: 'NOT_REQUESTED',
      explanation: 'No location requirement specified.',
    });
  }

  // 3. Experience (15)
  let experienceScore = 0;
  if (req.minExperienceYears !== undefined && req.minExperienceYears > 0) {
    applicableWeight += MATCHING_WEIGHTS.experience;
    if (worker.experienceYears >= req.minExperienceYears) {
      experienceScore = MATCHING_WEIGHTS.experience;
      const msg = `Experience (${worker.experienceYears} yrs) meets the ${req.minExperienceYears}+ yr requirement.`;
      reasons.push(msg);
      factors.push({
        factor: 'experience',
        earned: experienceScore,
        max: MATCHING_WEIGHTS.experience,
        status: 'MATCHED',
        explanation: msg,
      });
    } else if (worker.experienceYears > 0) {
      experienceScore = Math.round(
        (worker.experienceYears / req.minExperienceYears) * MATCHING_WEIGHTS.experience
      );
      const msg = `Has ${worker.experienceYears} yrs experience (requested ${req.minExperienceYears}+ yrs).`;
      reasons.push(msg);
      factors.push({
        factor: 'experience',
        earned: experienceScore,
        max: MATCHING_WEIGHTS.experience,
        status: 'PARTIAL',
        explanation: msg,
      });
    } else {
      factors.push({
        factor: 'experience',
        earned: 0,
        max: MATCHING_WEIGHTS.experience,
        status: 'MISSING',
        explanation: 'No experience years listed.',
      });
    }
  } else {
    factors.push({
      factor: 'experience',
      earned: 0,
      max: MATCHING_WEIGHTS.experience,
      status: 'NOT_REQUESTED',
      explanation: 'No minimum experience specified.',
    });
  }

  // 4. Availability (10)
  let availabilityScore = 0;
  applicableWeight += MATCHING_WEIGHTS.availability;
  if (worker.availabilityStatus === 'AVAILABLE') {
    availabilityScore = MATCHING_WEIGHTS.availability;
    reasons.push('Currently available for work.');
    factors.push({
      factor: 'availability',
      earned: availabilityScore,
      max: MATCHING_WEIGHTS.availability,
      status: 'MATCHED',
      explanation: 'Currently available for work.',
    });
  } else if (worker.availabilityStatus === 'BUSY') {
    availabilityScore = 3;
    reasons.push('Currently marked busy.');
    factors.push({
      factor: 'availability',
      earned: availabilityScore,
      max: MATCHING_WEIGHTS.availability,
      status: 'PARTIAL',
      explanation: 'Currently marked busy.',
    });
  } else {
    factors.push({
      factor: 'availability',
      earned: 0,
      max: MATCHING_WEIGHTS.availability,
      status: 'MISSING',
      explanation: 'Currently unavailable.',
    });
  }

  // 5. Reputation Evidence (10) — neutral / cold-start fairness baseline when no reviews exist
  let reputationScore = 5;
  applicableWeight += MATCHING_WEIGHTS.reputation;
  if (worker.reviewCount > 0 && worker.averageRating !== null) {
    reputationScore = Math.round((worker.averageRating / 5) * MATCHING_WEIGHTS.reputation);
    const msg = `Customer-confirmed rating: ${worker.averageRating}/5 (${worker.reviewCount} reviews).`;
    reasons.push(msg);
    factors.push({
      factor: 'reputation',
      earned: reputationScore,
      max: MATCHING_WEIGHTS.reputation,
      status: 'MATCHED',
      explanation: msg,
    });
  } else if (worker.verificationStatus === 'VERIFIED' || (worker.portfolioCount ?? 0) > 0) {
    reputationScore = 6;
    const msg = 'Verified/portfolio worker baseline (no reviews yet).';
    reasons.push(msg);
    factors.push({
      factor: 'reputation',
      earned: reputationScore,
      max: MATCHING_WEIGHTS.reputation,
      status: 'PARTIAL',
      explanation: msg,
    });
  } else {
    const msg = 'No customer reviews yet (neutral baseline applied).';
    reasons.push(msg);
    factors.push({
      factor: 'reputation',
      earned: reputationScore,
      max: MATCHING_WEIGHTS.reputation,
      status: 'PARTIAL',
      explanation: msg,
    });
  }

  // 6. Optional Work Type Compatibility (10)
  let workTypeScore = 0;
  if (req.workType && worker.preferredEmploymentType) {
    applicableWeight += MATCHING_WEIGHTS.workType;
    const map: Record<string, string[]> = {
      DAILY: ['DAILY_WAGE'],
      ONE_TIME: ['PROJECT_BASED', 'DAILY_WAGE'],
      CONTRACT: ['CONTRACT', 'PROJECT_BASED'],
      LONG_TERM: ['FULL_TIME', 'CONTRACT'],
    };
    const compatible = map[req.workType]?.includes(worker.preferredEmploymentType) ?? false;
    if (compatible) {
      workTypeScore = MATCHING_WEIGHTS.workType;
      const msg = `Work type (${req.workType}) aligns with worker preference.`;
      reasons.push(msg);
      factors.push({
        factor: 'workType',
        earned: workTypeScore,
        max: MATCHING_WEIGHTS.workType,
        status: 'MATCHED',
        explanation: msg,
      });
    } else {
      factors.push({
        factor: 'workType',
        earned: 0,
        max: MATCHING_WEIGHTS.workType,
        status: 'MISSING',
        explanation: `Worker prefers ${worker.preferredEmploymentType}.`,
      });
    }
  }

  // 7. Optional Budget Compatibility (10)
  let budgetScore = 0;
  if (
    (req.budgetMax !== undefined && req.budgetMax !== null) &&
    (worker.dailyRateMin !== undefined && worker.dailyRateMin !== null)
  ) {
    applicableWeight += MATCHING_WEIGHTS.budget;
    if (worker.dailyRateMin <= req.budgetMax) {
      budgetScore = MATCHING_WEIGHTS.budget;
      const msg = `Worker daily rate (₹${worker.dailyRateMin}+) fits within budget.`;
      reasons.push(msg);
      factors.push({
        factor: 'budget',
        earned: budgetScore,
        max: MATCHING_WEIGHTS.budget,
        status: 'MATCHED',
        explanation: msg,
      });
    } else {
      factors.push({
        factor: 'budget',
        earned: 0,
        max: MATCHING_WEIGHTS.budget,
        status: 'MISSING',
        explanation: `Worker minimum rate (₹${worker.dailyRateMin}) exceeds stated budget.`,
      });
    }
  }

  if (worker.verificationStatus === 'VERIFIED') {
    reasons.push('Platform-verified worker.');
  }

  const earnedTotal =
    skillScore +
    locationScore +
    experienceScore +
    availabilityScore +
    reputationScore +
    workTypeScore +
    budgetScore;

  // Normalize to 0-100 across applicable criteria so missing optional fields do not dilute score
  const score =
    applicableWeight > 0 ? Math.min(100, Math.round((earnedTotal / applicableWeight) * 100)) : 0;

  return {
    score,
    breakdown: {
      skill: skillScore,
      location: locationScore,
      experience: experienceScore,
      availability: availabilityScore,
      reputation: reputationScore,
      workType: workTypeScore,
      budget: budgetScore,
    },
    factors,
    reasons,
  };
}
