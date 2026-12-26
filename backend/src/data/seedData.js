import { daysAgoISO, getTodayISO } from "../utils/format.js";

export const SUBSCRIPTION_PLANS = [
  {
    id: "starter",
    name: "Starter Trial",
    price: 0,
    periodLabel: "14 Days",
    studentLimit: 30,
    whatsappLimit: 50,
    features: [
      "Up to 30 students",
      "Unlimited attendance",
      "50 WhatsApp absence alerts",
      "Demo AutoPay link",
    ],
  },
  {
    id: "basic",
    name: "Basic Tuition",
    price: 249,
    periodLabel: "month",
    studentLimit: 75,
    whatsappLimit: 500,
    features: [
      "Up to 75 students",
      "Unlimited batches",
      "500 WhatsApp absence alerts/month",
      "Manual fee reminders",
    ],
  },
  {
    id: "pro",
    name: "Pro AutoPay",
    price: 499,
    periodLabel: "month",
    studentLimit: 200,
    whatsappLimit: 1500,
    highlighted: true,
    features: [
      "Up to 200 students",
      "1,500 WhatsApp alerts/month",
      "UPI AutoPay recurring collection",
      "Branded receipts",
    ],
  },
];

export const INITIAL_BATCHES = [
  {
    id: "batch-10-math",
    name: "Class 10 CBSE Maths",
    subject: "Mathematics",
    grade: "Class 10",
    timing: "4:00 PM – 5:30 PM",
    teacherName: "Prof. Rajesh Kulkarni",
    defaultFee: 2500,
    days: ["Mon", "Wed", "Fri", "Sat"],
    createdAt: "2026-04-01",
  },
  {
    id: "batch-10-state-math",
    name: "Class 10 State Maths",
    subject: "Mathematics",
    grade: "Class 10",
    timing: "2:00 PM – 3:00 PM",
    teacherName: "Prof. Rajesh Kulkarni",
    defaultFee: 2200,
    days: ["Mon", "Tue", "Thu", "Sat"],
    createdAt: "2026-04-02",
  },
  {
    id: "batch-10-state-sci",
    name: "Class 10 State Science",
    subject: "Science",
    grade: "Class 10",
    timing: "4:15 PM – 5:30 PM",
    teacherName: "Ananya Deshmukh",
    defaultFee: 2200,
    days: ["Tue", "Thu", "Sat"],
    createdAt: "2026-04-03",
  },
  {
    id: "batch-12-phys",
    name: "Class 12 Physics JEE",
    subject: "Physics",
    grade: "Class 12",
    timing: "5:45 PM – 7:15 PM",
    teacherName: "Prof. Rajesh Kulkarni",
    defaultFee: 3500,
    days: ["Tue", "Thu", "Fri", "Sat"],
    createdAt: "2026-04-05",
  },
  {
    id: "batch-9-sci",
    name: "Class 9 Science Foundation",
    subject: "Science",
    grade: "Class 9",
    timing: "3:00 PM – 4:00 PM",
    teacherName: "Ananya Deshmukh",
    defaultFee: 2000,
    days: ["Mon", "Wed", "Fri"],
    createdAt: "2026-05-10",
  },
  {
    id: "batch-11-chem",
    name: "Class 11 Chemistry NEET",
    subject: "Chemistry",
    grade: "Class 11",
    timing: "7:30 AM – 9:00 AM",
    teacherName: "Prof. Rajesh Kulkarni",
    defaultFee: 3200,
    days: ["Mon", "Wed", "Fri", "Sat"],
    createdAt: "2026-06-01",
  },
];

export const INITIAL_STUDENTS = [
  { id: "stu-1", slug: "demo-aarav-sharma", name: "Aarav Sharma", parentName: "Vikram Sharma", parentPhone: "9820411234", batchId: "batch-10-math", monthlyFee: 2500, billingDate: 5, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8841", joinedDate: "2026-04-12" },
  { id: "stu-2", slug: "ananya-patel", name: "Ananya Patel", parentName: "Neha Patel", parentPhone: "9879234510", batchId: "batch-10-math", monthlyFee: 2500, billingDate: 5, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8842", joinedDate: "2026-04-15" },
  { id: "stu-3", slug: "rohan-deshmukh", name: "Rohan Deshmukh", parentName: "Sanjay Deshmukh", parentPhone: "9823019876", batchId: "batch-10-math", monthlyFee: 2500, billingDate: 10, autoPayStatus: "Pending", paymentStatus: "Pending", mandateId: "MNDT-2026-8890", joinedDate: "2026-05-02" },
  { id: "stu-4", slug: "diya-iyer", name: "Diya Iyer", parentName: "Karthik Iyer", parentPhone: "9840122334", batchId: "batch-10-math", monthlyFee: 2500, billingDate: 5, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8845", joinedDate: "2026-04-20" },
  { id: "stu-5", slug: "kabir-malhotra", name: "Kabir Malhotra", parentName: "Ritu Malhotra", parentPhone: "9811245678", batchId: "batch-12-phys", monthlyFee: 3500, billingDate: 1, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8901", joinedDate: "2026-04-08" },
  { id: "stu-6", slug: "meera-nair", name: "Meera Nair", parentName: "Suresh Nair", parentPhone: "9895067890", batchId: "batch-12-phys", monthlyFee: 3500, billingDate: 5, autoPayStatus: "Failed", paymentStatus: "Failed", mandateId: "MNDT-2026-8904", joinedDate: "2026-04-18" },
  { id: "stu-7", slug: "vivaan-joshi", name: "Vivaan Joshi", parentName: "Prashant Joshi", parentPhone: "9822087654", batchId: "batch-12-phys", monthlyFee: 3500, billingDate: 7, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8910", joinedDate: "2026-05-01" },
  { id: "stu-8", slug: "ishita-verma", name: "Ishita Verma", parentName: "Alok Verma", parentPhone: "9910334455", batchId: "batch-12-phys", monthlyFee: 3500, billingDate: 12, autoPayStatus: "Not Set", paymentStatus: "Overdue", joinedDate: "2026-06-03" },
  { id: "stu-9", slug: "aditya-rao", name: "Aditya Rao", parentName: "Madhuri Rao", parentPhone: "9845099887", batchId: "batch-9-sci", monthlyFee: 2000, billingDate: 5, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8922", joinedDate: "2026-05-12" },
  { id: "stu-10", slug: "saanvi-gupta", name: "Saanvi Gupta", parentName: "Manish Gupta", parentPhone: "9818776655", batchId: "batch-9-sci", monthlyFee: 2000, billingDate: 15, autoPayStatus: "Pending", paymentStatus: "Pending", mandateId: "MNDT-2026-8931", joinedDate: "2026-05-19" },
  { id: "stu-11", slug: "arjun-choudhary", name: "Arjun Choudhary", parentName: "Deepak Choudhary", parentPhone: "9829011223", batchId: "batch-9-sci", monthlyFee: 2000, billingDate: 5, autoPayStatus: "Cancelled", paymentStatus: "Overdue", mandateId: "MNDT-2026-8940", joinedDate: "2026-06-10" },
  { id: "stu-12", slug: "kavya-reddy", name: "Kavya Reddy", parentName: "Srinivas Reddy", parentPhone: "9849055443", batchId: "batch-11-chem", monthlyFee: 3200, billingDate: 5, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8955", joinedDate: "2026-06-05" },
  { id: "stu-13", slug: "reyansh-kulkarni", name: "Reyansh Kulkarni", parentName: "Swati Kulkarni", parentPhone: "9820998811", batchId: "batch-11-chem", monthlyFee: 3200, billingDate: 10, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8961", joinedDate: "2026-06-14" },
  { id: "stu-14", slug: "tanya-bhatia", name: "Tanya Bhatia", parentName: "Harish Bhatia", parentPhone: "9810456789", batchId: "batch-11-chem", monthlyFee: 3200, billingDate: 8, autoPayStatus: "Pending", paymentStatus: "Pending", mandateId: "MNDT-2026-8972", joinedDate: "2026-07-02" },
  { id: "stu-15", slug: "omkar-kadam", name: "Omkar Kadam", parentName: "Prakash Kadam", parentPhone: "9822134567", batchId: "batch-10-state-math", monthlyFee: 2200, billingDate: 5, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8981", joinedDate: "2026-06-20" },
  { id: "stu-16", slug: "shruti-bhosale", name: "Shruti Bhosale", parentName: "Manoj Bhosale", parentPhone: "9850123498", batchId: "batch-10-state-math", monthlyFee: 2200, billingDate: 10, autoPayStatus: "Pending", paymentStatus: "Pending", mandateId: "MNDT-2026-8982", joinedDate: "2026-07-05" },
  { id: "stu-17", slug: "pranav-jadhav", name: "Pranav Jadhav", parentName: "Sunita Jadhav", parentPhone: "9881245690", batchId: "batch-10-state-sci", monthlyFee: 2200, billingDate: 5, autoPayStatus: "Active", paymentStatus: "Paid", mandateId: "MNDT-2026-8985", joinedDate: "2026-06-22" },
  { id: "stu-18", slug: "sneha-sawant", name: "Sneha Sawant", parentName: "Nitin Sawant", parentPhone: "9890345123", batchId: "batch-10-state-sci", monthlyFee: 2200, billingDate: 8, autoPayStatus: "Not Set", paymentStatus: "Overdue", joinedDate: "2026-07-10" },
];

export function buildInitialAttendance() {
  const today = getTodayISO();
  const base = [
    { id: "att-t1", date: today, batchId: "batch-10-math", studentId: "stu-1", status: "Present", markedAt: `${today}T16:05:00` },
    { id: "att-t2", date: today, batchId: "batch-10-math", studentId: "stu-2", status: "Present", markedAt: `${today}T16:05:00` },
    { id: "att-t3", date: today, batchId: "batch-10-math", studentId: "stu-3", status: "Absent", markedAt: `${today}T16:05:00`, notifiedParent: true },
    { id: "att-t4", date: today, batchId: "batch-10-math", studentId: "stu-4", status: "Present", markedAt: `${today}T16:05:00` },
    { id: "att-t5", date: today, batchId: "batch-9-sci", studentId: "stu-9", status: "Present", markedAt: `${today}T15:08:00` },
    { id: "att-t6", date: today, batchId: "batch-9-sci", studentId: "stu-10", status: "Present", markedAt: `${today}T15:08:00` },
    { id: "att-t7", date: today, batchId: "batch-9-sci", studentId: "stu-11", status: "Absent", markedAt: `${today}T15:08:00`, notifiedParent: true },
    { id: "att-y1", date: daysAgoISO(1), batchId: "batch-10-math", studentId: "stu-1", status: "Present", markedAt: `${daysAgoISO(1)}T16:04:00` },
    { id: "att-y2", date: daysAgoISO(1), batchId: "batch-10-math", studentId: "stu-2", status: "Present", markedAt: `${daysAgoISO(1)}T16:04:00` },
    { id: "att-y3", date: daysAgoISO(1), batchId: "batch-10-math", studentId: "stu-3", status: "Present", markedAt: `${daysAgoISO(1)}T16:04:00` },
    { id: "att-y4", date: daysAgoISO(1), batchId: "batch-10-math", studentId: "stu-4", status: "Present", markedAt: `${daysAgoISO(1)}T16:04:00` },
    { id: "att-y5", date: daysAgoISO(1), batchId: "batch-12-phys", studentId: "stu-5", status: "Present", markedAt: `${daysAgoISO(1)}T17:50:00` },
    { id: "att-y6", date: daysAgoISO(1), batchId: "batch-12-phys", studentId: "stu-6", status: "Absent", markedAt: `${daysAgoISO(1)}T17:50:00`, notifiedParent: true },
    { id: "att-y7", date: daysAgoISO(1), batchId: "batch-12-phys", studentId: "stu-7", status: "Present", markedAt: `${daysAgoISO(1)}T17:50:00` },
    { id: "att-y8", date: daysAgoISO(1), batchId: "batch-12-phys", studentId: "stu-8", status: "Present", markedAt: `${daysAgoISO(1)}T17:50:00` },
    { id: "att-2d1", date: daysAgoISO(2), batchId: "batch-10-math", studentId: "stu-1", status: "Present", markedAt: `${daysAgoISO(2)}T16:05:00` },
    { id: "att-2d2", date: daysAgoISO(2), batchId: "batch-10-math", studentId: "stu-2", status: "Absent", markedAt: `${daysAgoISO(2)}T16:05:00`, notifiedParent: true },
    { id: "att-2d3", date: daysAgoISO(2), batchId: "batch-10-math", studentId: "stu-3", status: "Present", markedAt: `${daysAgoISO(2)}T16:05:00` },
    { id: "att-2d4", date: daysAgoISO(2), batchId: "batch-10-math", studentId: "stu-4", status: "Present", markedAt: `${daysAgoISO(2)}T16:05:00` },
    { id: "att-2d5", date: daysAgoISO(2), batchId: "batch-11-chem", studentId: "stu-12", status: "Present", markedAt: `${daysAgoISO(2)}T07:40:00` },
    { id: "att-2d6", date: daysAgoISO(2), batchId: "batch-11-chem", studentId: "stu-13", status: "Present", markedAt: `${daysAgoISO(2)}T07:40:00` },
    { id: "att-2d7", date: daysAgoISO(2), batchId: "batch-11-chem", studentId: "stu-14", status: "Present", markedAt: `${daysAgoISO(2)}T07:40:00` },
    { id: "att-4d1", date: daysAgoISO(4), batchId: "batch-10-math", studentId: "stu-1", status: "Present", markedAt: `${daysAgoISO(4)}T16:05:00` },
    { id: "att-5d1", date: daysAgoISO(5), batchId: "batch-10-math", studentId: "stu-1", status: "Absent", markedAt: `${daysAgoISO(5)}T16:05:00`, notifiedParent: true },
    { id: "att-6d1", date: daysAgoISO(6), batchId: "batch-10-math", studentId: "stu-1", status: "Present", markedAt: `${daysAgoISO(6)}T16:05:00` },
    { id: "att-st1", date: daysAgoISO(1), batchId: "batch-10-state-math", studentId: "stu-15", status: "Present", markedAt: `${daysAgoISO(1)}T14:05:00` },
    { id: "att-st2", date: daysAgoISO(1), batchId: "batch-10-state-math", studentId: "stu-16", status: "Absent", markedAt: `${daysAgoISO(1)}T14:05:00`, notifiedParent: true },
    { id: "att-st3", date: daysAgoISO(1), batchId: "batch-10-state-sci", studentId: "stu-17", status: "Present", markedAt: `${daysAgoISO(1)}T16:20:00` },
    { id: "att-st4", date: daysAgoISO(1), batchId: "batch-10-state-sci", studentId: "stu-18", status: "Present", markedAt: `${daysAgoISO(1)}T16:20:00` },
  ];

  const existingKeys = new Set(base.map((r) => `${r.date}::${r.studentId}`));
  const lowAttendanceIds = new Set(["stu-3", "stu-6", "stu-11", "stu-16", "stu-18"]);
  const history = [];

  for (let daysAgo = 1; daysAgo <= 52; daysAgo++) {
    const dateObj = new Date();
    dateObj.setDate(dateObj.getDate() - daysAgo);
    const dayOfWeek = dateObj.getDay();
    if (dayOfWeek === 0) continue;

    const dateISO = daysAgoISO(daysAgo);

    INITIAL_BATCHES.forEach((batch, bIdx) => {
      const hasClassToday =
        dayOfWeek === 1 ||
        dayOfWeek === 3 ||
        dayOfWeek === 5 ||
        (bIdx % 2 === 0 ? dayOfWeek === 6 : dayOfWeek === 2);
      if (!hasClassToday) return;

      const batchStudents = INITIAL_STUDENTS.filter((s) => s.batchId === batch.id);
      batchStudents.forEach((stu, sIdx) => {
        const key = `${dateISO}::${stu.id}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);

        const isAbsent = lowAttendanceIds.has(stu.id)
          ? (daysAgo + sIdx) % 3 === 0
          : (daysAgo + sIdx * 2 + bIdx) % 9 === 0;

        history.push({
          id: `att-hist-${daysAgo}-${stu.id}`,
          date: dateISO,
          batchId: batch.id,
          studentId: stu.id,
          status: isAbsent ? "Absent" : "Present",
          markedAt: `${dateISO}T16:05:00`,
          ...(isAbsent ? { notifiedParent: true } : {}),
        });
      });
    });
  }

  return [...base, ...history];
}

export const INITIAL_PAYMENTS = [
  { id: "pay-1", receiptNo: "RCPT-2026-1041", studentId: "stu-1", billingMonth: "December 2026", amount: 2500, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434019882711" },
  { id: "pay-2", receiptNo: "RCPT-2026-1042", studentId: "stu-2", billingMonth: "December 2026", amount: 2500, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434019883109" },
  { id: "pay-3", receiptNo: "RCPT-2026-1043", studentId: "stu-3", billingMonth: "December 2026", amount: 2500, paymentDate: "-", method: "UPI AutoPay", status: "Pending" },
  { id: "pay-4", receiptNo: "RCPT-2026-1044", studentId: "stu-4", billingMonth: "December 2026", amount: 2500, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434019884512" },
  { id: "pay-5", receiptNo: "RCPT-2026-1045", studentId: "stu-5", billingMonth: "December 2026", amount: 3500, paymentDate: "2026-12-01", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/433610294418" },
  { id: "pay-6", receiptNo: "RCPT-2026-1046", studentId: "stu-6", billingMonth: "December 2026", amount: 3500, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Failed", transactionRef: "ERR_INSUFFICIENT_BAL" },
  { id: "pay-7", receiptNo: "RCPT-2026-1047", studentId: "stu-7", billingMonth: "December 2026", amount: 3500, paymentDate: "2026-12-07", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434218827341" },
  { id: "pay-8", receiptNo: "RCPT-2026-1048", studentId: "stu-8", billingMonth: "December 2026", amount: 3500, paymentDate: "-", method: "UPI Manual", status: "Overdue" },
  { id: "pay-9", receiptNo: "RCPT-2026-1049", studentId: "stu-9", billingMonth: "December 2026", amount: 2000, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434019991234" },
  { id: "pay-10", receiptNo: "RCPT-2026-1050", studentId: "stu-10", billingMonth: "December 2026", amount: 2000, paymentDate: "-", method: "UPI AutoPay", status: "Pending" },
  { id: "pay-11", receiptNo: "RCPT-2026-1051", studentId: "stu-11", billingMonth: "December 2026", amount: 2000, paymentDate: "-", method: "Cash", status: "Overdue" },
  { id: "pay-12", receiptNo: "RCPT-2026-1052", studentId: "stu-12", billingMonth: "December 2026", amount: 3200, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434020018723" },
  { id: "pay-13", receiptNo: "RCPT-2026-1053", studentId: "stu-13", billingMonth: "December 2026", amount: 3200, paymentDate: "2026-12-10", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434510992841" },
  { id: "pay-14", receiptNo: "RCPT-2026-1054", studentId: "stu-14", billingMonth: "December 2026", amount: 3200, paymentDate: "-", method: "UPI AutoPay", status: "Pending" },
  { id: "pay-nov-1", receiptNo: "RCPT-2026-0912", studentId: "stu-1", billingMonth: "November 2026", amount: 2500, paymentDate: "2026-11-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/430918827100" },
  { id: "pay-oct-1", receiptNo: "RCPT-2026-0804", studentId: "stu-1", billingMonth: "October 2026", amount: 2500, paymentDate: "2026-10-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/427911220987" },
  { id: "pay-15", receiptNo: "RCPT-2026-1055", studentId: "stu-15", billingMonth: "December 2026", amount: 2200, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434020119402" },
  { id: "pay-16", receiptNo: "RCPT-2026-1056", studentId: "stu-16", billingMonth: "December 2026", amount: 2200, paymentDate: "-", method: "UPI AutoPay", status: "Pending" },
  { id: "pay-17", receiptNo: "RCPT-2026-1057", studentId: "stu-17", billingMonth: "December 2026", amount: 2200, paymentDate: "2026-12-05", method: "UPI AutoPay", status: "Paid", transactionRef: "UPI/434020124815" },
  { id: "pay-18", receiptNo: "RCPT-2026-1058", studentId: "stu-18", billingMonth: "December 2026", amount: 2200, paymentDate: "-", method: "UPI Manual", status: "Overdue" },
];

export const INITIAL_MANDATES = [
  { id: "m-1", mandateId: "MNDT-2026-8841", studentId: "stu-1", monthlyAmount: 2500, billingDate: 5, status: "Active", upiHandle: "vikram.sharma@okicici", createdAt: "2026-04-12", lastDebitDate: "2026-12-05" },
  { id: "m-2", mandateId: "MNDT-2026-8842", studentId: "stu-2", monthlyAmount: 2500, billingDate: 5, status: "Active", upiHandle: "nehapatel@oksbi", createdAt: "2026-04-15", lastDebitDate: "2026-12-05" },
  { id: "m-3", mandateId: "MNDT-2026-8890", studentId: "stu-3", monthlyAmount: 2500, billingDate: 10, status: "Pending", createdAt: "2026-12-08" },
  { id: "m-4", mandateId: "MNDT-2026-8845", studentId: "stu-4", monthlyAmount: 2500, billingDate: 5, status: "Active", upiHandle: "karthik.iyer@ybl", createdAt: "2026-04-20", lastDebitDate: "2026-12-05" },
  { id: "m-5", mandateId: "MNDT-2026-8901", studentId: "stu-5", monthlyAmount: 3500, billingDate: 1, status: "Active", upiHandle: "ritu.m@okhdfcbank", createdAt: "2026-04-08", lastDebitDate: "2026-12-01" },
  { id: "m-6", mandateId: "MNDT-2026-8904", studentId: "stu-6", monthlyAmount: 3500, billingDate: 5, status: "Failed", upiHandle: "sureshnair@paytm", createdAt: "2026-04-18", lastDebitDate: "2026-12-05" },
  { id: "m-7", mandateId: "MNDT-2026-8910", studentId: "stu-7", monthlyAmount: 3500, billingDate: 7, status: "Active", upiHandle: "prashantj@okaxis", createdAt: "2026-05-01", lastDebitDate: "2026-12-07" },
  { id: "m-8", mandateId: "MNDT-2026-8922", studentId: "stu-9", monthlyAmount: 2000, billingDate: 5, status: "Active", upiHandle: "madhuri.rao@ybl", createdAt: "2026-05-12", lastDebitDate: "2026-12-05" },
  { id: "m-9", mandateId: "MNDT-2026-8931", studentId: "stu-10", monthlyAmount: 2000, billingDate: 15, status: "Pending", createdAt: "2026-12-10" },
  { id: "m-10", mandateId: "MNDT-2026-8940", studentId: "stu-11", monthlyAmount: 2000, billingDate: 5, status: "Cancelled", upiHandle: "deepak.c@oksbi", createdAt: "2026-06-10", lastDebitDate: "2026-10-05" },
  { id: "m-11", mandateId: "MNDT-2026-8955", studentId: "stu-12", monthlyAmount: 3200, billingDate: 5, status: "Active", upiHandle: "srinivas.r@okicici", createdAt: "2026-06-05", lastDebitDate: "2026-12-05" },
  { id: "m-12", mandateId: "MNDT-2026-8961", studentId: "stu-13", monthlyAmount: 3200, billingDate: 10, status: "Active", upiHandle: "swatik@ybl", createdAt: "2026-06-14", lastDebitDate: "2026-12-10" },
  { id: "m-13", mandateId: "MNDT-2026-8972", studentId: "stu-14", monthlyAmount: 3200, billingDate: 8, status: "Pending", createdAt: "2026-12-11" },
  { id: "m-14", mandateId: "MNDT-2026-8981", studentId: "stu-15", monthlyAmount: 2200, billingDate: 5, status: "Active", upiHandle: "prakash.k@okicici", createdAt: "2026-06-20", lastDebitDate: "2026-12-05" },
  { id: "m-15", mandateId: "MNDT-2026-8982", studentId: "stu-16", monthlyAmount: 2200, billingDate: 10, status: "Pending", createdAt: "2026-12-09" },
  { id: "m-16", mandateId: "MNDT-2026-8985", studentId: "stu-17", monthlyAmount: 2200, billingDate: 5, status: "Active", upiHandle: "sunita.jadhav@ybl", createdAt: "2026-06-22", lastDebitDate: "2026-12-05" },
];

export function buildInitialWhatsAppLogs() {
  const today = getTodayISO();
  return [
    { id: "wa-1", studentId: "stu-3", parentName: "Sanjay Deshmukh", parentPhone: "9823019876", messageType: "Student Absent Alert", content: "Namaste Sanjay ji, Rohan Deshmukh was marked ABSENT for Class 10 CBSE Maths today (4:00 PM – 5:30 PM) at BrightMinds Academy.", timestamp: `${today}T16:06:00`, status: "Read" },
    { id: "wa-2", studentId: "stu-11", parentName: "Deepak Choudhary", parentPhone: "9829011223", messageType: "Student Absent Alert", content: "Namaste Deepak ji, Arjun Choudhary was marked ABSENT for Class 9 Science Foundation today (3:00 PM – 4:00 PM) at BrightMinds Academy.", timestamp: `${today}T15:09:00`, status: "Delivered" },
    { id: "wa-3", studentId: "stu-6", parentName: "Suresh Nair", parentPhone: "9895067890", messageType: "Fee Reminder", content: "Dear Suresh ji, UPI AutoPay debit of ₹3,500 for Meera Nair (Class 12 Physics JEE - Dec 2026) did not go through. Please approve or pay via your Parent Portal link.", timestamp: `${daysAgoISO(1)}T11:30:00`, status: "Read" },
    { id: "wa-4", studentId: "stu-13", parentName: "Swati Kulkarni", parentPhone: "9820998811", messageType: "Payment Confirmation", content: "Thank you Swati ji! Tuition fee of ₹3,200 for Reyansh Kulkarni (Dec 2026) has been received via UPI AutoPay. Receipt #RCPT-2026-1053 is ready.", timestamp: "2026-12-10T09:15:00", status: "Read" },
    { id: "wa-5", studentId: "stu-1", parentName: "Vikram Sharma", parentPhone: "9820411234", messageType: "Payment Confirmation", content: "Thank you Vikram ji! Tuition fee of ₹2,500 for Aarav Sharma (Dec 2026) has been received via UPI AutoPay. Receipt #RCPT-2026-1041 is ready.", timestamp: "2026-12-05T08:42:00", status: "Read" },
    { id: "wa-6", studentId: "stu-8", parentName: "Alok Verma", parentPhone: "9910334455", messageType: "Fee Reminder", content: "Namaste Alok ji, tuition fee of ₹3,500 for Ishita Verma (Class 12 Physics JEE) is overdue for December 2026. Kindly complete payment via UPI.", timestamp: `${daysAgoISO(2)}T10:15:00`, status: "Sent" },
    { id: "wa-7", studentId: "stu-14", parentName: "Harish Bhatia", parentPhone: "9810456789", messageType: "AutoPay Mandate Link", content: "Namaste Harish ji, please enable hassle-free monthly UPI AutoPay (₹3,200 on 8th of every month) for Tanya Bhatia using this secure link.", timestamp: `${daysAgoISO(3)}T14:20:00`, status: "Failed" },
  ];
}

export const INITIAL_TEACHER_SETTINGS = {
  teacherName: "Prof. Rajesh Kulkarni",
  teacherPhotoUrl: "",
  email: "rajesh.kulkarni@brightminds.in",
  phone: "9820145678",
  instituteName: "BrightMinds Tuition Academy",
  instituteCity: "Pune, Maharashtra",
  instituteAddress: "204, Saraswati Chambers, Kothrud, Pune - 411038",
  upiId: "brightminds.kothrud@okicici",
  upiNumber: "9820145678",
  phonepeQrUrl: "",
  academicYear: "2026",
  currentBillingMonth: "December 2026",
  timetableMode: "manual",
  receiptPrefix: "RCPT-2026",
  autoSendAbsentAlerts: true,
  sendFeeRemindersDaysBefore: 3,
  autoSendPaymentReceipts: true,
  defaultBillingDate: 5,
  gracePeriodDays: 4,
};

export const INITIAL_TEACHER_SUBSCRIPTION = {
  planId: "pro",
  status: "Active",
  renewalDate: "2027-01-05",
  whatsappUsedThisMonth: 342,
  billingHistory: [
    { id: "inv-1", date: "2026-12-05", planName: "Pro AutoPay", amount: 499, status: "Paid" },
    { id: "inv-2", date: "2026-11-05", planName: "Pro AutoPay", amount: 499, status: "Paid" },
    { id: "inv-3", date: "2026-10-05", planName: "Basic Tuition", amount: 249, status: "Paid" },
  ],
};

export const INITIAL_ADMIN_TEACHERS = [
  { id: "t-1", name: "Prof. Rajesh Kulkarni", instituteName: "BrightMinds Tuition Academy", city: "Pune", phone: "9820145678", email: "rajesh.kulkarni@brightminds.in", planId: "pro", studentsCount: 18, monthlyCollection: 48400, status: "Active", joinedDate: "2026-04-01" },
  { id: "t-2", name: "Sunita Agarwal", instituteName: "Agarwal Maths Classes", city: "Jaipur", phone: "9829044551", email: "sunita@agarwalmaths.in", planId: "pro", studentsCount: 118, monthlyCollection: 236000, status: "Active", joinedDate: "2026-02-14" },
  { id: "t-3", name: "Mohammed Farhan", instituteName: "Apex Science Point", city: "Hyderabad", phone: "9848022331", email: "farhan@apexscience.in", planId: "basic", studentsCount: 64, monthlyCollection: 128000, status: "Active", joinedDate: "2026-05-19" },
  { id: "t-4", name: "Priya Venkataraman", instituteName: "Lakshya Home Tuitions", city: "Chennai", phone: "9840199882", email: "priya.v@gmail.com", planId: "starter", studentsCount: 22, monthlyCollection: 33000, status: "Trial", joinedDate: "2026-12-08" },
  { id: "t-5", name: "Amitabh Chatterjee", instituteName: "Sankalp Coaching Centre", city: "Kolkata", phone: "9830011229", email: "amitabh@sankalpcoaching.in", planId: "pro", studentsCount: 184, monthlyCollection: 441600, status: "Active", joinedDate: "2026-01-20" },
  { id: "t-6", name: "Rakesh Sharma", instituteName: "Vedic Scholars Hub", city: "Indore", phone: "9826077884", email: "rakesh@vedicscholars.in", planId: "basic", studentsCount: 51, monthlyCollection: 89000, status: "Suspended", joinedDate: "2026-07-11" },
];

export const INITIAL_ADMIN_TRANSACTIONS = [
  { id: "atx-1", teacherName: "Prof. Rajesh Kulkarni", instituteName: "BrightMinds Tuition Academy", type: "Subscription", amount: 499, date: "2026-12-05", status: "Success", reference: "SUB-99812" },
  { id: "atx-2", teacherName: "Sunita Agarwal", instituteName: "Agarwal Maths Classes", type: "Fee AutoPay Settlement", amount: 145000, date: "2026-12-05", status: "Success", reference: "STL-88410" },
  { id: "atx-3", teacherName: "Amitabh Chatterjee", instituteName: "Sankalp Coaching Centre", type: "Fee AutoPay Settlement", amount: 280000, date: "2026-12-06", status: "Success", reference: "STL-88425" },
  { id: "atx-4", teacherName: "Mohammed Farhan", instituteName: "Apex Science Point", type: "Subscription", amount: 249, date: "2026-12-08", status: "Success", reference: "SUB-99844" },
  { id: "atx-5", teacherName: "Rakesh Sharma", instituteName: "Vedic Scholars Hub", type: "Subscription", amount: 249, date: "2026-12-10", status: "Failed", reference: "SUB-99870" },
  { id: "atx-6", teacherName: "Sunita Agarwal", instituteName: "Agarwal Maths Classes", type: "Subscription", amount: 499, date: "2026-12-12", status: "Success", reference: "SUB-99891" },
];

export const INITIAL_ADMIN_SETTINGS = {
  platformName: "ShikshaPay SaaS",
  supportEmail: "support@shikshapay.in",
  supportPhone: "+91 80 4568 2100",
  platformUpiId: "",
  platformUpiNumber: "",
  platformPhonepeQrUrl: "",
  razorpayMandateFeePercent: 1.2,
  whatsappPerMessageCost: 0.14,
  maintenanceMode: false,
  autoApproveNewInstitutes: true,
};
