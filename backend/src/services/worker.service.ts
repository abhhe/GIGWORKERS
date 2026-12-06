import { AppError } from '../middleware/errorHandler';
import { prisma } from '../utils/db';
import { parseJsonArray, sanitizeUser, sanitizeWorkerProfile } from '../utils/sanitize';
import { computeRatingSummary, formatPublicLocation } from '../utils/workerFormatting';
import { calculateProfileCompletion, computeWorkerBadges } from './profileCompletion.service';

export async function getWorkerMeData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      workerProfile: {
        include: {
          skills: { include: { skill: true } },
          portfolioProjects: { select: { id: true } },
        },
      },
    },
  });

  if (!user || !user.workerProfile) {
    throw new AppError(404, 'Worker profile not found');
  }

  const profileCompletion = calculateProfileCompletion({
    fullName: user.fullName,
    profile: user.workerProfile,
    skillsCount: user.workerProfile.skills.length,
    projectsCount: user.workerProfile.portfolioProjects.length,
  });

  return {
    user: sanitizeUser(user),
    workerProfile: {
      ...sanitizeWorkerProfile(user.workerProfile),
      skills: user.workerProfile.skills.map((ws) => ({
        id: ws.skill.id,
        name: ws.skill.name,
        category: ws.skill.category,
        yearsUsed: ws.yearsUsed,
      })),
    },
    profileCompletion,
  };
}

export async function getWorkerDashboardData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      workerProfile: {
        include: {
          skills: true,
          portfolioProjects: {
            orderBy: { updatedAt: 'desc' },
            take: 3,
            select: { id: true, title: true, category: true, updatedAt: true },
          },
          applications: {
            select: {
              id: true,
              status: true,
              updatedAt: true,
              job: { select: { id: true, title: true } },
            },
          },
          jobCompletions: { select: { id: true } },
          reviews: {
            where: { isHidden: false },
            select: { rating: true },
          },
        },
      },
    },
  });

  if (!user || !user.workerProfile) {
    throw new AppError(404, 'Worker profile not found');
  }

  const wp = user.workerProfile;
  const [totalProjects, availableJobsCount] = await Promise.all([
    prisma.portfolioProject.count({ where: { workerProfileId: wp.id } }),
    prisma.job.count({ where: { status: 'OPEN' } }),
  ]);

  const completion = calculateProfileCompletion({
    fullName: user.fullName,
    profile: wp,
    skillsCount: wp.skills.length,
    projectsCount: totalProjects,
  });

  const { reviewCount, averageRating } = computeRatingSummary(wp.reviews);

  const recentActivity = wp.portfolioProjects.map((p) => ({
    type: 'PORTFOLIO_PROJECT',
    title: `Project: ${p.title} (${p.category})`,
    timestamp: p.updatedAt,
  }));

  const badges = computeWorkerBadges({
    verificationStatus: wp.verificationStatus,
    projectsCount: totalProjects,
    completionPercentage: completion.percentage,
    averageRating,
    reviewCount,
    completedJobsCount: wp.jobCompletions.length,
  });

  return {
    workerCode: wp.workerCode,
    fullName: user.fullName,
    profession: wp.profession,
    isProfilePublic: wp.isProfilePublic,
    availabilityStatus: wp.availabilityStatus,
    verificationStatus: wp.verificationStatus,
    kaamScore: wp.kaamScore,
    badges,
    profileCompletion: completion,
    stats: {
      totalPortfolioProjects: totalProjects,
      totalCompletedJobs: wp.jobCompletions.length,
      availableJobsCount,
      applicationsSubmitted: wp.applications.length,
      pendingApplications: wp.applications.filter((a) => a.status === 'PENDING').length,
      shortlistedApplications: wp.applications.filter((a) => a.status === 'SHORTLISTED').length,
      acceptedApplications: wp.applications.filter((a) => a.status === 'ACCEPTED').length,
      rejectedApplications: wp.applications.filter((a) => a.status === 'REJECTED').length,
      profileViews: wp.profileViews,
      averageRating,
      reviewCount,
    },
    recentApplicationUpdates: wp.applications
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 4)
      .map((a) => ({
        applicationId: a.id,
        jobId: a.job.id,
        jobTitle: a.job.title,
        status: a.status,
        updatedAt: a.updatedAt,
      })),
    recentActivity,
  };
}

export async function getWorkerEarningsData(userId: string) {
  const worker = await prisma.workerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!worker) {
    throw new AppError(404, 'Worker profile not found');
  }

  const assignments = await prisma.jobAssignment.findMany({
    where: {
      workerProfileId: worker.id,
      OR: [{ status: 'COMPLETED' }, { job: { workStatus: 'COMPLETED' } }],
    },
    orderBy: { updatedAt: 'desc' },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          city: true,
          budgetMin: true,
          budgetMax: true,
          budgetType: true,
        },
      },
    },
  });

  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  let totalEarnings = 0;
  let thisMonthEarnings = 0;
  let lastMonthEarnings = 0;

  const entries = assignments.map((a) => {
    const amount = a.agreedRate ?? a.job.budgetMax ?? a.job.budgetMin ?? 0;
    totalEarnings += amount;
    if (a.updatedAt >= thisMonthStart) {
      thisMonthEarnings += amount;
    } else if (a.updatedAt >= lastMonthStart && a.updatedAt < thisMonthStart) {
      lastMonthEarnings += amount;
    }
    return {
      assignmentId: a.id,
      jobId: a.job.id,
      jobTitle: a.job.title,
      city: a.job.city,
      budgetType: a.job.budgetType,
      amount,
      completedAt: a.updatedAt,
    };
  });

  const monthlyChangePercent =
    lastMonthEarnings > 0
      ? Math.round(((thisMonthEarnings - lastMonthEarnings) / lastMonthEarnings) * 100)
      : thisMonthEarnings > 0
        ? 100
        : 0;

  return {
    totalEarnings,
    thisMonthEarnings,
    lastMonthEarnings,
    monthlyChangePercent,
    completedJobsCount: entries.length,
    entries,
  };
}

export async function getPublicWorkerProfileData(
  workerCode: string,
  viewer?: { id: string; role: string }
) {
  const worker = await prisma.workerProfile.findUnique({
    where: { workerCode },
    include: {
      user: {
        select: {
          fullName: true,
          email: true,
          phone: true,
          isActive: true,
          isSample: true,
        },
      },
      skills: { include: { skill: true } },
      portfolioProjects: {
        where: { isHidden: false },
        include: { media: { orderBy: { createdAt: 'asc' } } },
        orderBy: { createdAt: 'desc' },
      },
      reviews: {
        where: { isHidden: false },
        orderBy: { createdAt: 'desc' },
        include: { customer: { select: { fullName: true } } },
      },
      jobCompletions: { select: { id: true } },
    },
  });

  if (!worker || !worker.user.isActive) {
    throw new AppError(404, 'Worker profile not found');
  }

  if (!worker.isProfilePublic) {
    throw new AppError(403, 'This worker profile is currently set to private');
  }

  await prisma.workerProfile.update({
    where: { id: worker.id },
    data: { profileViews: { increment: 1 } },
  });

  if (viewer?.role === 'CUSTOMER') {
    await prisma.recentlyViewedWorker.upsert({
      where: {
        customerId_workerProfileId: {
          customerId: viewer.id,
          workerProfileId: worker.id,
        },
      },
      update: { viewedAt: new Date() },
      create: {
        customerId: viewer.id,
        workerProfileId: worker.id,
      },
    });
  }

  const { reviewCount, averageRating } = computeRatingSummary(worker.reviews);

  const completion = calculateProfileCompletion({
    fullName: worker.user.fullName,
    profile: worker,
    skillsCount: worker.skills.length,
    projectsCount: worker.portfolioProjects.length,
  });

  const badges = computeWorkerBadges({
    verificationStatus: worker.verificationStatus,
    projectsCount: worker.portfolioProjects.length,
    completionPercentage: completion.percentage,
    averageRating,
    reviewCount,
    completedJobsCount: worker.jobCompletions.length,
  });

  return {
    workerCode: worker.workerCode,
    fullName: worker.user.fullName,
    isSample: worker.user.isSample,
    profession: worker.profession,
    profilePhotoUrl: worker.profilePhotoUrl,
    specializations: parseJsonArray(worker.specializations),
    experienceYears: worker.experienceYears,
    previousExperience: worker.previousExperience,
    certifications: worker.certifications,
    bio: worker.bio,
    location: formatPublicLocation(worker),
    availability: {
      status: worker.availabilityStatus,
      preferredWorkingHours: worker.preferredWorkingHours,
      preferredEmploymentType: worker.preferredEmploymentType,
    },
    contact: {
      phone: worker.showPhonePublicly ? worker.user.phone : null,
      email: worker.showEmailPublicly ? worker.user.email : null,
      showPhonePublicly: worker.showPhonePublicly,
      showEmailPublicly: worker.showEmailPublicly,
    },
    verification: {
      status: worker.verificationStatus,
      provenanceNote:
        worker.verificationStatus === 'VERIFIED'
          ? 'Platform-reviewed verification'
          : 'Self-reported profile (not yet platform-verified)',
    },
    kaamScore: worker.kaamScore,
    badges,
    completedJobsCount: worker.jobCompletions.length,
    averageRating,
    reviewCount,
    skills: worker.skills.map((ws) => ({
      id: ws.skill.id,
      name: ws.skill.name,
      category: ws.skill.category,
      yearsUsed: ws.yearsUsed,
    })),
    portfolioProjects: worker.portfolioProjects.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      description: p.description,
      skillsDemonstrated: parseJsonArray(p.skillsDemonstrated),
      location: p.location,
      completionDate: p.completionDate,
      duration: p.duration,
      provenance: p.provenance,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      media: p.media,
    })),
    reviews: worker.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      customerName: r.customer.fullName,
      isCustomerConfirmed: r.isCustomerConfirmed,
      createdAt: r.createdAt,
    })),
  };
}
