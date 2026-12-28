import { AdminTeacher, AdminTransaction, SubscriptionPlan } from "@/types";

export interface AdminRevenuePoint {
  month: string;
  mrr: number;
  gtv: number;
}

export function calculateAdminMrr(
  teachers: AdminTeacher[],
  plans: SubscriptionPlan[]
): number {
  return teachers.reduce((sum, teacher) => {
    if (teacher.status !== "Active") return sum;
    const plan = plans.find((p) => p.id === teacher.planId);
    return sum + (plan?.price ?? 0);
  }, 0);
}

export function buildAdminRevenueSeries(
  transactions: AdminTransaction[],
  teachers: AdminTeacher[]
): AdminRevenuePoint[] {
  const succeeded = transactions.filter((tx) => tx.status === "Success");
  const hasFeeVolume = teachers.some((t) => t.monthlyCollection > 0);
  if (succeeded.length === 0 && !hasFeeVolume) {
    return [];
  }

  const buckets = new Map<string, { label: string; sortKey: string; mrr: number; gtv: number }>();

  const ensureBucket = (isoDate: string) => {
    const parsed = new Date(isoDate);
    const valid = !Number.isNaN(parsed.getTime());
    const year = valid ? parsed.getFullYear() : new Date().getFullYear();
    const monthIndex = valid ? parsed.getMonth() : new Date().getMonth();
    const sortKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    const label = new Date(year, monthIndex, 1).toLocaleDateString("en-IN", {
      month: "short",
      year: "2-digit",
    });
    if (!buckets.has(sortKey)) {
      buckets.set(sortKey, { label, sortKey, mrr: 0, gtv: 0 });
    }
    return buckets.get(sortKey)!;
  };

  for (const tx of succeeded) {
    const bucket = ensureBucket(tx.date);
    if (tx.type === "Subscription") {
      bucket.mrr += tx.amount;
    } else {
      bucket.gtv += tx.amount;
    }
  }

  if (hasFeeVolume) {
    const todayKey = new Date().toISOString().slice(0, 10);
    const currentBucket = ensureBucket(todayKey);
    const totalTeacherFeeVol = teachers.reduce((sum, t) => sum + (t.monthlyCollection || 0), 0);
    if (currentBucket.gtv === 0 && totalTeacherFeeVol > 0) {
      currentBucket.gtv = totalTeacherFeeVol;
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ label, mrr, gtv }) => ({ month: label, mrr, gtv }));
}
