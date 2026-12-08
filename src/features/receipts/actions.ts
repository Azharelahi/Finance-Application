"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-session";
import { generateStorageKey, storeFile, deleteFile, validateFile, inspectFileSignature } from "@/server/storage";

export async function uploadReceipt(transactionId: string, formData: FormData) {
  const user = await requireUser();
  const file = formData.get("receipt") as File;

  if (!file || file.size === 0) {
    return { success: false, error: "No file provided" };
  }

  const validation = validateFile({ size: file.size, type: file.type });
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, ownerId: user.id },
    select: { id: true },
  });

  if (!transaction) {
    return { success: false, error: "Transaction not found" };
  }

  const existingReceipt = await prisma.receipt.findUnique({ where: { transactionId } });
  if (existingReceipt) {
    return { success: false, error: "Receipt already exists for this transaction" };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const signatureCheck = await inspectFileSignature(buffer);
  if (!signatureCheck.valid) {
    return { success: false, error: signatureCheck.error ?? "Invalid file format" };
  }

  const storageKey = generateStorageKey(file.name);
  await storeFile(storageKey, buffer, file.type);

  await prisma.receipt.create({
    data: {
      ownerId: user.id,
      transactionId,
      storageKey,
      contentType: file.type,
      byteSize: file.size,
    },
  });

  revalidatePath(`/dashboard/transactions/${transactionId}`);
  return { success: true };
}

export async function deleteReceipt(transactionId: string) {
  const user = await requireUser();

  const receipt = await prisma.receipt.findFirst({
    where: { transactionId, ownerId: user.id },
    select: { storageKey: true },
  });

  if (!receipt) {
    return { success: false, error: "Receipt not found" };
  }

  await deleteFile(receipt.storageKey);
  await prisma.receipt.delete({ where: { transactionId } });

  revalidatePath(`/dashboard/transactions/${transactionId}`);
  return { success: true };
}