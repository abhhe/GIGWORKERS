import { CustomerProfile, User, WorkerProfile } from '@prisma/client';

export function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function sanitizeUser(user: User) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    isSample: user.isSample,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function sanitizeWorkerProfile(profile: WorkerProfile) {
  let kaamScoreBreakdown: Record<string, unknown> = {};
  try {
    kaamScoreBreakdown = JSON.parse(profile.kaamScoreBreakdown || '{}');
  } catch {
    kaamScoreBreakdown = {};
  }

  return {
    id: profile.id,
    userId: profile.userId,
    workerCode: profile.workerCode,
    profession: profile.profession,
    profilePhotoUrl: profile.profilePhotoUrl,
    specializations: parseJsonArray(profile.specializations),
    preferredCategories: parseJsonArray(profile.preferredCategories),
    previousExperience: profile.previousExperience,
    certifications: profile.certifications,
    experienceYears: profile.experienceYears,
    city: profile.city,
    district: profile.district,
    area: profile.area,
    state: profile.state,
    serviceRadiusKm: profile.serviceRadiusKm,
    bio: profile.bio,
    dailyRateMin: profile.dailyRateMin,
    dailyRateMax: profile.dailyRateMax,
    availabilityStatus: profile.availabilityStatus,
    preferredWorkingHours: profile.preferredWorkingHours,
    preferredEmploymentType: profile.preferredEmploymentType,
    preferredLanguage: profile.preferredLanguage,
    showPhonePublicly: profile.showPhonePublicly,
    showEmailPublicly: profile.showEmailPublicly,
    publicLocationLevel: profile.publicLocationLevel,
    isProfilePublic: profile.isProfilePublic,
    profileViews: profile.profileViews,
    verificationStatus: profile.verificationStatus,
    kaamScore: profile.kaamScore,
    kaamScoreBreakdown,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

export function sanitizeCustomerProfile(profile: CustomerProfile) {
  return {
    id: profile.id,
    userId: profile.userId,
    customerType: profile.customerType,
    profilePhotoUrl: profile.profilePhotoUrl,
    state: profile.state,
    district: profile.district,
    city: profile.city,
    area: profile.area,
    preferredLanguage: profile.preferredLanguage,
    contactPreference: profile.contactPreference,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}
