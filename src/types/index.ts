export type AutoPayStatus = "Active" | "Pending" | "Failed" | "Cancelled" | "Not Set";

export type PaymentStatus = "Paid" | "Pending" | "Failed" | "Overdue";

export type PaymentMethod =
  | "UPI AutoPay"
  | "PhonePe UPI"
  | "Google Pay UPI"
  | "UPI Manual"
  | "Cash"
  | "Bank Transfer";

export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export type AttendanceStatus = "Present" | "Absent";

export type WhatsAppMessageType =
  | "Student Absent Alert"
  | "Fee Reminder"
  | "Payment Confirmation"
  | "AutoPay Mandate Link";

export type WhatsAppDeliveryStatus = "Sent" | "Delivered" | "Read" | "Failed";

export interface Batch {
  id: string;
  name: string;
  subject: string;
  grade: string;
  timing: string;
  teacherName: string;
  defaultFee: number;
  days?: Weekday[];
  academicYear?: string;
  createdAt: string;
}

export interface TimetableEntry {
  id: string;
  day: Weekday;
  timeSlot: string;
  title: string;
  subject: string;
  grade: string;
  teacherName: string;
  room?: string;
  notes?: string;
  batchId?: string;
  createdAt?: string;
}

export interface Student {
  id: string;
  slug: string;
  name: string;
  parentName: string;
  parentPhone: string;
  batchId: string;
  monthlyFee: number;
  billingDate: number; // 1-28
  autoPayStatus: AutoPayStatus;
  paymentStatus: PaymentStatus;
  mandateId?: string;
  joinedDate: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  batchId: string;
  studentId: string;
  status: AttendanceStatus;
  markedAt: string;
  notifiedParent?: boolean;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  studentId: string;
  billingMonth: string; // e.g., "December 2026"
  amount: number;
  paymentDate: string; // YYYY-MM-DD or "-"
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef?: string;
}

export interface MandateRecord {
  id: string;
  mandateId: string;
  studentId: string;
  monthlyAmount: number;
  billingDate: number;
  status: Exclude<AutoPayStatus, "Not Set">;
  upiHandle?: string;
  createdAt: string;
  lastDebitDate?: string;
}

export interface WhatsAppLog {
  id: string;
  studentId: string;
  parentName: string;
  parentPhone: string;
  messageType: WhatsAppMessageType;
  content: string;
  timestamp: string;
  status: WhatsAppDeliveryStatus;
  provider?: "meta-cloud" | "simulated";
  providerMessageId?: string;
  errorDetail?: string;
}

export interface TeacherSettings {
  teacherName: string;
  teacherPhotoUrl?: string;
  email: string;
  phone: string;
  instituteName: string;
  instituteCity: string;
  instituteAddress: string;
  upiId: string;
  upiNumber?: string;
  phonepeQrUrl?: string;
  academicYear?: string;
  currentBillingMonth?: string;
  timetableMode?: "manual" | "auto";
  receiptPrefix: string;
  autoSendAbsentAlerts: boolean;
  sendFeeRemindersDaysBefore: number;
  autoSendPaymentReceipts: boolean;
  defaultBillingDate: number;
  gracePeriodDays: number;
}

export type PlanId = "starter" | "basic" | "pro";

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  price: number;
  periodLabel: string;
  studentLimit: number;
  whatsappLimit: number;
  features: string[];
  highlighted?: boolean;
}

export interface SubscriptionInvoice {
  id: string;
  receiptNo?: string;
  date: string;
  planName: string;
  amount: number;
  status: "Paid" | "Pending";
  method?: string;
  transactionRef?: string;
  renewalDate?: string;
}

export interface TeacherSubscription {
  planId: PlanId;
  status: "Active" | "Trialing" | "Past Due" | "Cancelled";
  renewalDate: string;
  whatsappUsedThisMonth: number;
  billingHistory: SubscriptionInvoice[];
}

// Super Admin Types
export interface AdminTeacher {
  id: string;
  ownerId?: string;
  username?: string;
  name: string;
  instituteName: string;
  city: string;
  phone: string;
  email: string;
  planId: PlanId;
  studentsCount: number;
  monthlyCollection: number;
  status: "Active" | "Trial" | "Suspended";
  joinedDate: string;
}

export interface AdminTransaction {
  id: string;
  teacherName: string;
  instituteName: string;
  type: "Subscription" | "Fee AutoPay Settlement";
  amount: number;
  date: string;
  status: "Success" | "Pending" | "Failed";
  reference: string;
}

export interface AdminPlatformSettings {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  platformUpiId?: string;
  platformUpiNumber?: string;
  platformPhonepeQrUrl?: string;
  razorpayMandateFeePercent: number;
  whatsappPerMessageCost: number;
  maintenanceMode: boolean;
  autoApproveNewInstitutes: boolean;
}

export type UserRole = "teacher" | "admin";

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  instituteName?: string;
}
