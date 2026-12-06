import { AppError } from '../middleware/errorHandler';
import { prisma } from '../utils/db';
import { recomputeWorkerKaamScore } from './profileCompletion.service';

export async function resolveSkillIds(skillNames: string[], category: string): Promise<string[]> {
  const ids: string[] = [];
  for (const rawName of skillNames) {
    const name = rawName.trim();
    if (!name) continue;
    let skill = await prisma.skill.findUnique({ where: { name } });
    if (!skill) {
      skill = await prisma.skill.create({ data: { name, category } });
    }
    ids.push(skill.id);
  }
  return Array.from(new Set(ids));
}

export interface FormattableJob {
  id: string;
  customerId: string;
  title: string;
  description: string;
  tradeCategory: string;
  state: string;
  district: string;
  city: string;
  area: string;
  workType: string;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetType: string;
  expectedStartDate: string;
  expectedDuration: string;
  workersRequired: number;
  minExperienceYears: number;
  urgency: string;
  applicationDeadline: string;
  contactPreference: string;
  status: string;
  workStatus: string;
  completionRequestedBy: string | null;
  cancellationReason: string | null;
  disputeReason: string | null;
  isSample: boolean;
  createdAt: Date;
  updatedAt: Date;
  customer?: { fullName: string; customerProfile?: { customerType: string; city: string } | null };
  requiredSkills?: Array<{ skill: { id: string; name: string; category: string } }>;
  _count?: { applications: number; assignments: number };
}

export function formatJob(job: FormattableJob) {
  return {
    id: job.id,
    title: job.title,
    description: job.description,
    tradeCategory: job.tradeCategory,
    state: job.state,
    district: job.district,
    city: job.city,
    area: job.area,
    workType: job.workType,
    budgetMin: job.budgetMin,
    budgetMax: job.budgetMax,
    budgetType: job.budgetType,
    expectedStartDate: job.expectedStartDate,
    expectedDuration: job.expectedDuration,
    workersRequired: job.workersRequired,
    minExperienceYears: job.minExperienceYears,
    urgency: job.urgency,
    applicationDeadline: job.applicationDeadline,
    contactPreference: job.contactPreference,
    status: job.status,
    workStatus: job.workStatus,
    completionRequestedBy: job.completionRequestedBy,
    cancellationReason: job.cancellationReason,
    disputeReason: job.disputeReason,
    isSample: job.isSample,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    customer: job.customer
      ? {
          fullName: job.customer.fullName,
          customerType: job.customer.customerProfile?.customerType ?? 'INDIVIDUAL',
          city: job.customer.customerProfile?.city ?? job.city,
        }
      : undefined,
    requiredSkills: job.requiredSkills?.map((js) => js.skill) ?? [],
    applicationCount: job._count?.applications ?? 0,
    assignmentCount: job._count?.assignments ?? 0,
  };
}

export async function verifyJobParticipant(jobId: string, userId: string, role: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: {
      assignments: {
        where: { status: 'ACTIVE' },
        include: { workerProfile: { select: { id: true, userId: true } } },
      },
    },
  });
  if (!job) {
    throw new AppError(404, 'Job not found');
  }

  const isOwner = role === 'CUSTOMER' && job.customerId === userId;
  const isAssignedWorker =
    role === 'WORKER' && job.assignments.some((a) => a.workerProfile.userId === userId);

  if (!isOwner && !isAssignedWorker) {
    throw new AppError(403, 'Forbidden: not a participant of this job');
  }
  return job;
}

export async function startJobWork(jobId: string, userId: string, role: string) {
  const job = await verifyJobParticipant(jobId, userId, role);
  if (job.assignments.length === 0) {
    throw new AppError(400, 'Cannot start work before a worker is accepted');
  }
  if (job.workStatus !== 'NOT_STARTED') {
    throw new AppError(400, `Cannot start work from state ${job.workStatus}`);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.job.update({
      where: { id: job.id },
      data: { workStatus: 'IN_PROGRESS', status: 'IN_PROGRESS' },
    });

    const targetUserIds =
      role === 'CUSTOMER'
        ? job.assignments.map((a) => a.workerProfile.userId)
        : [job.customerId];

    for (const uid of targetUserIds) {
      await tx.notification.create({
        data: {
          userId: uid,
          title: 'Work Started',
          message: `Work has commenced on "${job.title}".`,
          type: 'JOB_UPDATE',
          linkUrl: `/jobs/${job.id}`,
        },
      });
    }
    return updated;
  });
}

export async function requestJobCompletion(jobId: string, userId: string, role: string) {
  const job = await verifyJobParticipant(jobId, userId, role);
  if (job.workStatus !== 'IN_PROGRESS') {
    throw new AppError(400, 'Work must be IN_PROGRESS to request completion');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.job.update({
      where: { id: job.id },
      data: {
        workStatus: 'COMPLETION_REQUESTED',
        completionRequestedBy: role,
      },
    });

    const targetUserIds =
      role === 'CUSTOMER'
        ? job.assignments.map((a) => a.workerProfile.userId)
        : [job.customerId];

    for (const uid of targetUserIds) {
      await tx.notification.create({
        data: {
          userId: uid,
          title: 'Completion Confirmation Requested',
          message: `Completion confirmation was requested for "${job.title}".`,
          type: 'JOB_UPDATE',
          linkUrl: `/jobs/${job.id}`,
        },
      });
    }
    return updated;
  });
}

export async function confirmJobCompletion(jobId: string, userId: string, role: string) {
  const job = await verifyJobParticipant(jobId, userId, role);
  if (job.workStatus !== 'COMPLETION_REQUESTED') {
    throw new AppError(400, 'Completion has not been requested for this job');
  }
  if (job.completionRequestedBy === role) {
    throw new AppError(400, 'The other party must confirm completion');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const j = await tx.job.update({
      where: { id: job.id },
      data: { workStatus: 'COMPLETED', status: 'COMPLETED' },
    });

    for (const assignment of job.assignments) {
      await tx.jobAssignment.update({
        where: { id: assignment.id },
        data: { status: 'COMPLETED' },
      });

      await tx.jobCompletion.upsert({
        where: { applicationId: assignment.applicationId },
        update: {},
        create: {
          jobId: job.id,
          applicationId: assignment.applicationId,
          customerId: job.customerId,
          workerProfileId: assignment.workerProfileId,
          notes: 'Confirmed by both parties',
        },
      });

      await tx.notification.create({
        data: {
          userId: assignment.workerProfile.userId,
          title: 'Job Completed',
          message: `"${job.title}" has been confirmed as completed!`,
          type: 'JOB_UPDATE',
          linkUrl: `/jobs/${job.id}`,
        },
      });
    }

    await tx.notification.create({
      data: {
        userId: job.customerId,
        title: 'Job Completed',
        message: `"${job.title}" is now marked completed. You can submit a review.`,
        type: 'JOB_UPDATE',
        linkUrl: `/jobs/${job.id}`,
      },
    });

    return j;
  });

  for (const assignment of job.assignments) {
    await recomputeWorkerKaamScore(assignment.workerProfileId);
  }

  return updated;
}

export async function createJobReview(params: {
  jobId: string;
  customerId: string;
  rating: number;
  comment: string;
  applicationId?: string;
}) {
  const job = await prisma.job.findUnique({
    where: { id: params.jobId },
    include: {
      assignments: {
        where: { status: 'COMPLETED' },
        include: { workerProfile: { select: { id: true, userId: true } } },
      },
      reviews: true,
    },
  });

  if (!job) throw new AppError(404, 'Job not found');
  if (job.customerId !== params.customerId) {
    throw new AppError(403, 'Forbidden: you do not own this job');
  }
  if (job.workStatus !== 'COMPLETED' || job.assignments.length === 0) {
    throw new AppError(400, 'Reviews can only be submitted for confirmed completed jobs');
  }

  const targetAssignment = params.applicationId
    ? job.assignments.find((a) => a.applicationId === params.applicationId)
    : job.assignments[0];

  if (!targetAssignment) {
    throw new AppError(404, 'Completed assignment not found for this job');
  }

  const alreadyReviewed = job.reviews.some(
    (r) => r.applicationId === targetAssignment.applicationId
  );
  if (alreadyReviewed) {
    throw new AppError(409, 'A review has already been submitted for this assignment');
  }

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        jobId: job.id,
        applicationId: targetAssignment.applicationId,
        customerId: params.customerId,
        workerProfileId: targetAssignment.workerProfileId,
        rating: params.rating,
        comment: params.comment,
        isCustomerConfirmed: true,
      },
    });

    await tx.notification.create({
      data: {
        userId: targetAssignment.workerProfile.userId,
        title: 'New Customer Review',
        message: `You received a ${params.rating}/5 review for "${job.title}".`,
        type: 'REVIEW',
        linkUrl: `/jobs/${job.id}`,
      },
    });

    return created;
  });

  await recomputeWorkerKaamScore(targetAssignment.workerProfileId);
  return review;
}
