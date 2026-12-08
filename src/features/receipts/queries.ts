import { prisma } from "@/lib/prisma";

export async function getReceipt(ownerId: string, transactionId: string) {
  return prisma.receipt.findFirst({
    where: { transactionId, ownerId },
    select: { id: true, storageKey: true, contentType: true, byteSize: true, createdAt: true },
  });
}