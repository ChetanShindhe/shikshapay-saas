import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/serverHelpers";
import { MandateModel, PaymentModel, StudentModel, stripMongoIds } from "@/models";
import { AutoPayStatus, MandateRecord, PaymentRecord, PaymentStatus, Student } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();
    const docs = await StudentModel.find({}).sort({ joinedDate: 1 }).lean();
    return NextResponse.json({
      students: stripMongoIds(docs as unknown as Record<string, unknown>[]),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(["teacher", "admin"]);
    if (auth.errorResponse) return auth.errorResponse;

    await ensureDatabaseSeeded();

    const body = (await req.json()) as {
      name?: string;
      parentName?: string;
      parentPhone?: string;
      batchId?: string;
      monthlyFee?: number;
      billingDate?: number;
      autoPayStatus?: AutoPayStatus;
      paymentStatus?: PaymentStatus;
    };

    const name = body.name?.trim();
    const parentName = body.parentName?.trim();
    const parentPhone = body.parentPhone?.trim();
    const batchId = body.batchId?.trim();

    if (!name || !parentName || !parentPhone || !batchId) {
      return NextResponse.json(
        { error: "Student name, parent name, phone, and batch are required." },
        { status: 400 }
      );
    }

    const id = `stu-${Date.now()}`;
    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const slug = `${slugBase || "student"}-${id.slice(-4)}`;
    const autoPayStatus: AutoPayStatus = body.autoPayStatus ?? "Pending";
    const paymentStatus: PaymentStatus = body.paymentStatus ?? "Pending";
    const monthlyFee = Number(body.monthlyFee ?? 2500);
    const billingDate = Number(body.billingDate ?? 5);
    const today = getTodayISO();
    const mandateCode = `MNDT-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const studentPayload: Student = {
      id,
      slug,
      name,
      parentName,
      parentPhone,
      batchId,
      monthlyFee,
      billingDate,
      autoPayStatus,
      paymentStatus,
      mandateId: autoPayStatus !== "Not Set" ? mandateCode : undefined,
      joinedDate: today,
    };

    const paymentPayload: PaymentRecord = {
      id: `pay-${Date.now()}`,
      receiptNo: `RCPT-2026-${Math.floor(1100 + Math.random() * 8900)}`,
      studentId: id,
      billingMonth: "December 2026",
      amount: monthlyFee,
      paymentDate: paymentStatus === "Paid" ? today : "-",
      method: autoPayStatus === "Active" ? "UPI AutoPay" : "UPI Manual",
      status: paymentStatus,
    };

    const mandatePayload: MandateRecord | null =
      autoPayStatus !== "Not Set"
        ? {
            id: `m-${Date.now()}`,
            mandateId: mandateCode,
            studentId: id,
            monthlyAmount: monthlyFee,
            billingDate,
            status: autoPayStatus,
            createdAt: today,
          }
        : null;

    await Promise.all([
      StudentModel.create(studentPayload),
      PaymentModel.create(paymentPayload),
      mandatePayload ? MandateModel.create(mandatePayload) : Promise.resolve(),
    ]);

    return NextResponse.json(
      {
        student: studentPayload,
        payment: paymentPayload,
        mandate: mandatePayload,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
