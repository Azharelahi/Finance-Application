import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getFile } from "@/server/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const receipt = await prisma.receipt.findFirst({
    where: { id, ownerId: session.user.id },
    select: { storageKey: true, contentType: true, byteSize: true },
  });

  if (!receipt) {
    return new NextResponse("Not found", { status: 404 });
  }

  const file = await getFile(receipt.storageKey);
  if (!file) {
    return new NextResponse("File not found", { status: 404 });
  }

  const body = file.data instanceof Buffer ? new Uint8Array(file.data.buffer, file.data.byteOffset, file.data.byteLength) : file.data;

  return new NextResponse(body as unknown as BodyInit, {
    headers: {
      "Content-Type": receipt.contentType,
      "Content-Length": receipt.byteSize.toString(),
      "Cache-Control": "private, max-age=3600",
      "Content-Disposition": `inline; filename="receipt.${receipt.contentType.split("/")[1]}"`,
    },
  });
}