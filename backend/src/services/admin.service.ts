import { AppError } from '../middleware/errorHandler';
import { prisma } from '../utils/db';
import { recomputeWorkerKaamScore } from './profileCompletion.service';

const VERIFICATION_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['UNDER_REVIEW', 'ADDITIONAL_INFORMATION_REQUIRED', 'APPROVED', 'REJECTED'],
  UNDER_REVIEW: ['ADDITIONAL_INFORMATION_REQUIRED', 'APPROVED', 'REJECTED'],
  ADDITIONAL_INFORMATION_REQUIRED: ['UNDER_REVIEW', 'APPROVED', 'REJECTED'],
};

export async function processVerificationDecision(params: {
  id: string;
  adminId: string;
  status: string;
  reviewNotes: string;
  checkedItems: string;
}) {
  const existing = await prisma.verificationRequest.findUnique({
    where: { id: params.id },
    include: { workerProfile: { select: { id: true, userId: true } } },
  });
  if (!existing) {
    throw new AppError(404, 'Verification request not found');
  }

  const allowed = VERIFICATION_TRANSITIONS[existing.status] ?? [];
  if (!allowed.includes(params.status)) {
    throw new AppError(
      400,
      `Invalid verification transition from ${existing.status} to ${params.status}`
    );
  }

  const workerVerifStatus =
    params.status === 'APPROVED'
      ? 'VERIFIED'
      : params.status === 'REJECTED'
        ? 'REJECTED'
        : 'PENDING';

  const updated = await prisma.$transaction(async (tx) => {
    const vr = await tx.verificationRequest.update({
      where: { id: params.id },
      data: {
        status: params.status,
        reviewNotes: params.reviewNotes,
        checkedItems: params.checkedItems || existing.checkedItems,
        reviewedById: params.adminId,
        reviewedAt: new Date(),
      },
    });

    await tx.verificationHistory.create({
      data: {
        verificationRequestId: params.id,
        fromStatus: existing.status,
        toStatus: params.status,
        actorId: params.adminId,
        note: params.reviewNotes,
      },
    });

    await tx.workerProfile.update({
      where: { id: existing.workerProfileId },
      data: { verificationStatus: workerVerifStatus },
    });

    await tx.notification.create({
      data: {
        userId: existing.workerProfile.userId,
        title: `Verification ${params.status}`,
        message: `Your verification request is now ${params.status}. Note: ${params.reviewNotes}`,
        type: 'VERIFICATION',
        linkUrl: '/worker/settings',
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.adminId,
        action: `VERIFICATION_${params.status}`,
        entityType: 'VerificationRequest',
        entityId: params.id,
        details: JSON.stringify({
          before: existing.status,
          after: params.status,
          checkedItems: params.checkedItems,
          reason: params.reviewNotes,
        }),
      },
    });

    return vr;
  });

  await recomputeWorkerKaamScore(existing.workerProfileId);
  return updated;
}

export async function moderateEntityVisibility(params: {
  kind: 'REVIEW' | 'PORTFOLIO_PROJECT';
  id: string;
  adminId: string;
  isHidden: boolean;
  reason: string;
}) {
  if (params.kind === 'REVIEW') {
    const existing = await prisma.review.findUnique({ where: { id: params.id } });
    if (!existing) throw new AppError(404, 'Review not found');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id: params.id },
        data: { isHidden: params.isHidden },
      });
      await tx.moderationAction.create({
        data: {
          adminId: params.adminId,
          targetType: 'REVIEW',
          targetId: params.id,
          action: params.isHidden ? 'HIDE' : 'RESTORE',
          reason: params.reason,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: params.adminId,
          action: 'MODERATE_REVIEW',
          entityType: 'Review',
          entityId: params.id,
          details: JSON.stringify({
            before: existing.isHidden,
            after: params.isHidden,
            reason: params.reason,
          }),
        },
      });
      return updated;
    });
  }

  const existing = await prisma.portfolioProject.findUnique({ where: { id: params.id } });
  if (!existing) throw new AppError(404, 'Project not found');

  return prisma.$transaction(async (tx) => {
    const updated = await tx.portfolioProject.update({
      where: { id: params.id },
      data: { isHidden: params.isHidden },
    });
    await tx.moderationAction.create({
      data: {
        adminId: params.adminId,
        targetType: 'PORTFOLIO_PROJECT',
        targetId: params.id,
        action: params.isHidden ? 'HIDE' : 'RESTORE',
        reason: params.reason,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: params.adminId,
        action: 'MODERATE_PROJECT',
        entityType: 'PortfolioProject',
        entityId: params.id,
        details: JSON.stringify({
          before: existing.isHidden,
          after: params.isHidden,
          reason: params.reason,
        }),
      },
    });
    return updated;
  });
}
