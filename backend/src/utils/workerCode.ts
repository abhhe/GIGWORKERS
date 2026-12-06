import crypto from 'crypto';
import { Prisma, PrismaClient } from '@prisma/client';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCodePart(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

export async function generateUniqueWorkerCode(
  prismaClient: PrismaClient | Prisma.TransactionClient
): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `KS-W-${randomCodePart(6)}`;
    const existing = await prismaClient.workerProfile.findUnique({
      where: { workerCode: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
  }
  throw new Error('Failed to generate unique workerCode');
}
