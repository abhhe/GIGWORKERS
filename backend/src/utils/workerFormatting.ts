import { parseJsonArray } from './sanitize';

export interface RatingSummary {
  reviewCount: number;
  averageRating: number | null;
}

/**
 * Computes review count and 1-decimal average rating from a list of reviews.
 */
export function computeRatingSummary(reviews: ReadonlyArray<{ rating: number }>): RatingSummary {
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
      : null;
  return { reviewCount, averageRating };
}

export interface PublicLocationInput {
  city: string;
  area: string;
  district: string;
  state: string;
  serviceRadiusKm: number;
  publicLocationLevel: string;
}

/**
 * Formats worker location respecting the worker's publicLocationLevel privacy setting.
 */
export function formatPublicLocation(profile: PublicLocationInput) {
  return {
    city: profile.city,
    area: profile.publicLocationLevel === 'CITY_AREA' ? profile.area : null,
    district: profile.publicLocationLevel === 'CITY_AREA' ? profile.district : null,
    state: profile.state,
    serviceRadiusKm: profile.serviceRadiusKm,
    visibilityLevel: profile.publicLocationLevel,
  };
}

export interface PublicWorkerSummaryInput {
  workerCode: string;
  profession: string;
  profilePhotoUrl: string | null;
  specializations: string;
  experienceYears: number;
  city: string;
  district: string;
  area: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  serviceRadiusKm: number;
  bio: string;
  availabilityStatus: string;
  preferredEmploymentType: string;
  publicLocationLevel: string;
  verificationStatus: string;
  kaamScore: number;
  updatedAt: Date;
  user: { fullName: string; isSample: boolean };
  skills: Array<{ skill: { id: string; name: string; category: string }; yearsUsed: number }>;
  portfolioProjects: Array<{ id: string }>;
  reviews: Array<{ rating: number }>;
  jobCompletions: Array<{ id: string }>;
}

/**
 * Maps a WorkerProfile with relations into the public discovery summary payload.
 */
export function formatPublicWorkerSummary(w: PublicWorkerSummaryInput) {
  const { reviewCount, averageRating } = computeRatingSummary(w.reviews);

  return {
    workerCode: w.workerCode,
    fullName: w.user.fullName,
    isSample: w.user.isSample,
    profession: w.profession,
    profilePhotoUrl: w.profilePhotoUrl,
    specializations: parseJsonArray(w.specializations),
    experienceYears: w.experienceYears,
    bio: w.bio,
    location: formatPublicLocation(w),
    availabilityStatus: w.availabilityStatus,
    preferredEmploymentType: w.preferredEmploymentType,
    verificationStatus: w.verificationStatus,
    kaamScore: w.kaamScore,
    portfolioCount: w.portfolioProjects.length,
    completedJobsCount: w.jobCompletions.length,
    averageRating,
    reviewCount,
    skills: w.skills.map((ws) => ({
      id: ws.skill.id,
      name: ws.skill.name,
      category: ws.skill.category,
      yearsUsed: ws.yearsUsed,
    })),
    updatedAt: w.updatedAt,
  };
}
