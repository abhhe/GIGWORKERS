import { WorkerProfile } from '@prisma/client';
import { prisma } from '../utils/db';

export interface ProfileCompletionResult {
  percentage: number;
  completedItems: string[];
  missingItems: string[];
  nextActions: string[];
}

export interface WorkerMilestoneBadge {
  id: string;
  label: string;
  description: string;
}

export function computeWorkerBadges(params: {
  verificationStatus: string;
  projectsCount: number;
  completionPercentage: number;
  averageRating: number | null;
  reviewCount: number;
  completedJobsCount: number;
}): WorkerMilestoneBadge[] {
  const badges: WorkerMilestoneBadge[] = [];
  if (params.verificationStatus === 'VERIFIED') {
    badges.push({
      id: 'verified_identity',
      label: 'Platform Verified',
      description: 'Documents reviewed by KAAM-SETU platform team',
    });
  }
  if (params.projectsCount >= 1) {
    badges.push({
      id: 'portfolio_builder',
      label: 'Portfolio Showcase',
      description: 'Published completed work with media proof',
    });
  }
  if (params.completionPercentage >= 100) {
    badges.push({
      id: 'profile_complete',
      label: '100% Profile',
      description: 'All identity, skill, and location fields completed',
    });
  }
  if (params.averageRating !== null && params.averageRating >= 4.5 && params.reviewCount >= 1) {
    badges.push({
      id: 'top_rated',
      label: 'Top Rated',
      description: `Rated ${params.averageRating}/5 by customers`,
    });
  }
  if (params.completedJobsCount >= 1) {
    badges.push({
      id: 'proven_track_record',
      label: 'Proven Track Record',
      description: `${params.completedJobsCount} customer-confirmed job(s) completed`,
    });
  }
  return badges;
}

export function calculateProfileCompletion(params: {
  fullName: string;
  profile: WorkerProfile;
  skillsCount: number;
  projectsCount: number;
}): ProfileCompletionResult {
  const { fullName, profile, skillsCount, projectsCount } = params;
  let percentage = 0;
  const completedItems: string[] = [];
  const missingItems: string[] = [];
  const nextActions: string[] = [];

  if (fullName.trim().length >= 2 && profile.preferredLanguage) {
    percentage += 10;
    completedItems.push('Basic personal information');
  } else {
    missingItems.push('Basic personal information');
    nextActions.push('Complete your full name and preferred language.');
  }

  if (profile.profilePhotoUrl) {
    percentage += 10;
    completedItems.push('Profile photograph');
  } else {
    missingItems.push('Profile photograph');
    nextActions.push('Upload a clear profile photograph so customers recognize you.');
  }

  if (profile.profession.trim().length >= 2) {
    percentage += 10;
    completedItems.push('Primary occupation');
  } else {
    missingItems.push('Primary occupation');
    nextActions.push('Set your primary occupation.');
  }

  if (skillsCount >= 1) {
    percentage += 15;
    completedItems.push('Skills');
  } else {
    missingItems.push('Skills');
    nextActions.push('Add at least one core skill to your profile.');
  }

  if (profile.experienceYears > 0 || profile.previousExperience.trim().length > 0) {
    percentage += 10;
    completedItems.push('Work experience');
  } else {
    missingItems.push('Work experience');
    nextActions.push('Add your years of experience or previous work background.');
  }

  if (profile.city.trim().length >= 2 && (profile.area.trim().length > 0 || profile.district.trim().length > 0) && profile.state.trim().length > 0) {
    percentage += 15;
    completedItems.push('Location details');
  } else {
    missingItems.push('Complete location (city, area/district, state)');
    nextActions.push('Add your state, district, and locality for accurate local matching.');
  }

  if (profile.bio.trim().length >= 20) {
    percentage += 10;
    completedItems.push('Professional description');
  } else {
    missingItems.push('Professional description (min 20 characters)');
    nextActions.push('Write a short professional description of your work.');
  }

  if (profile.availabilityStatus) {
    percentage += 10;
    completedItems.push('Availability status');
  } else {
    missingItems.push('Availability status');
    nextActions.push('Set your current work availability.');
  }

  if (projectsCount >= 1) {
    percentage += 10;
    completedItems.push('Work portfolio');
  } else {
    missingItems.push('At least one portfolio project');
    nextActions.push('Add a completed project with photos to showcase your work.');
  }

  return {
    percentage,
    completedItems,
    missingItems,
    nextActions,
  };
}

export async function recomputeWorkerKaamScore(workerProfileId: string): Promise<void> {
  const profile = await prisma.workerProfile.findUnique({
    where: { id: workerProfileId },
    include: {
      user: { select: { fullName: true } },
      skills: true,
      portfolioProjects: { where: { isHidden: false } },
      jobCompletions: true,
      reviews: { where: { isHidden: false } },
    },
  });

  if (!profile) return;

  const completion = calculateProfileCompletion({
    fullName: profile.user.fullName,
    profile,
    skillsCount: profile.skills.length,
    projectsCount: profile.portfolioProjects.length,
  });

  const profileCompleteness = Math.round((completion.percentage / 100) * 20);
  const portfolioDepth = Math.min(20, profile.portfolioProjects.length * 10);
  const platformVerification = profile.verificationStatus === 'VERIFIED' ? 20 : 0;
  const completedJobs = Math.min(20, profile.jobCompletions.length * 5);

  let customerReviews = 0;
  if (profile.reviews.length > 0) {
    const avgRating =
      profile.reviews.reduce((sum, r) => sum + r.rating, 0) / profile.reviews.length;
    customerReviews = Math.round((avgRating / 5) * 20);
  }

  const kaamScore =
    profileCompleteness + portfolioDepth + platformVerification + completedJobs + customerReviews;

  await prisma.workerProfile.update({
    where: { id: workerProfileId },
    data: {
      kaamScore,
      kaamScoreBreakdown: JSON.stringify({
        profileCompleteness,
        portfolioDepth,
        platformVerification,
        completedJobs,
        customerReviews,
      }),
    },
  });
}
