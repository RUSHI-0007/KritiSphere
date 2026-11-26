export type UserRole = 'CONTRACTOR' | 'SUBCONTRACTOR' | 'CLIENT';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING';
export type AuthProviderType = 'google' | 'phone' | 'password';

export interface User {
  id: string;
  authProviderUserId?: string;
  name: string;
  fullName?: string;
  role: UserRole;
  phone?: string;
  email?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  avatar?: string;
  profileImageUrl?: string;
  pin: string;
  companyName?: string;
  onboardingCompleted?: boolean;
  accountStatus?: AccountStatus;
  linkedProviders?: AuthProviderType[];
  assignedProjectIds?: string[];
  assignedSiteIds?: string[];
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export type SitePhase =
  | 'Planning'
  | 'Foundation'
  | 'Structure'
  | 'Brickwork'
  | 'Plastering'
  | 'Plumbing'
  | 'Electrical'
  | 'Flooring'
  | 'Painting'
  | 'Finishing'
  | 'Completed';

export interface Site {
  id: string;
  projectId: string;
  name: string;
  address: string;
  contactName: string;
  contactPhone: string;
  supervisorName: string;
  supervisorId: string;
  startDate: string;
  expectedCompletion: string;
  currentProgress: number;
  phase: SitePhase;
  activeLabourCount: number;
  todaysWorkSummary?: string;
  todaysExpenses: number;
  currentIssues: string[];
  pendingRequirements: string[];
}

export interface Client {
  id: string;
  projectId: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  budget: number;
  paidAmount: number;
  specialNotes?: string;
}

export interface ClientRequirementChange {
  id: string;
  projectId: string;
  requestedBy: string;
  date: string;
  description: string;
  estimatedAdditionalCost: number;
  estimatedAdditionalDays: number;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  notes?: string;
}

export type ProjectType = 'Residential' | 'Commercial' | 'Renovation' | 'Interior' | 'Other';
export type ProjectStatus = 'In Progress' | 'Delayed' | 'On Track' | 'Completed' | 'Planning';

export interface Project {
  id: string;
  name: string;
  clientName: string;
  clientContact: string;
  projectType: ProjectType;
  address: string;
  startDate: string;
  expectedCompletion: string;
  actualCompletion?: string;
  contractValue: number;
  budget: number;
  status: ProjectStatus;
  assignedContractorId: string;
  assignedSubcontractorIds: string[];
  overallProgress: number;
  actualCost: number;
  projectedFinalCost: number;
  daysElapsed: number;
  daysRemaining: number;
  delayDays: number;
  siteIds: string[];
}

export type MaterialCategory =
  | 'Cement'
  | 'Steel'
  | 'Sand'
  | 'Aggregate'
  | 'Bricks'
  | 'Blocks'
  | 'Tiles'
  | 'Paint'
  | 'Electrical'
  | 'Plumbing'
  | 'Wood'
  | 'Hardware'
  | 'Glass'
  | 'Flooring'
  | 'Fixtures'
  | 'Other';

export type MaterialUnit =
  | 'bags'
  | 'kg'
  | 'tons'
  | 'cubic feet'
  | 'cubic meter'
  | 'pieces'
  | 'liters'
  | 'boxes'
  | 'sq.ft'
  | 'running feet'
  | 'brass';

export interface RateHistory {
  date: string;
  previousRate: number;
  newRate: number;
  dealerName?: string;
  reason?: string;
}

export interface Material {
  id: string;
  projectId: string;
  siteId: string;
  name: string;
  category: MaterialCategory;
  unit: MaterialUnit;
  quantityPlanned: number;
  quantityOrdered: number;
  quantityReceived: number;
  quantityUsed: number;
  wastageQuantity: number;
  currentRate: number;
  purchaseRate: number;
  dealerId?: string;
  dealerName?: string;
  dealerContact?: string;
  status: 'Sufficient' | 'Low Stock' | 'Critical';
  lastUpdatedDate: string;
  lastUpdatedBy: string;
  rateHistory: RateHistory[];
}

export interface Dealer {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  address: string;
  materialsSupplied: string[];
  lastPurchaseDate: string;
  paymentStatus: 'Paid' | 'Pending' | 'Partial';
  notes?: string;
}

export type MaterialRequestPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type MaterialRequestStatus =
  | 'Draft'
  | 'Submitted'
  | 'Pending Review'
  | 'Requested'
  | 'Approved'
  | 'Modified'
  | 'Modified & Approved'
  | 'Rejected'
  | 'Procurement'
  | 'Ordered'
  | 'Awaiting Delivery Confirmation'
  | 'Delivered'
  | 'Received & Verified';

export interface DeliveryConfirmation {
  expectedQuantity: number;
  receivedQuantity: number;
  shortQuantity: number;
  receivedDate: string;
  verifiedBy?: string;
  dealerName?: string;
  dealer?: string;
  notes?: string;
}

export interface MaterialRequest {
  id: string;
  materialId?: string;
  siteId: string;
  siteName: string;
  projectId: string;
  projectName: string;
  materialName: string;
  category: MaterialCategory;
  unit: MaterialUnit;
  currentStock: number;
  requiredQuantity: number;
  approvedQuantity?: number;
  requiredByDate: string;
  priority: MaterialRequestPriority;
  reason: string;
  requestedBy: string; // Site Supervisor name
  requestedByRole?: string;
  requestedDate: string;
  status: MaterialRequestStatus;
  dealerName?: string;
  contractorNotes?: string;
  modifiedReason?: string;
  deliveryConfirmation?: DeliveryConfirmation;
  notes?: string;
}

export type LabourCategory =
  | 'General Labour'
  | 'Mason'
  | 'Carpenter'
  | 'Plumber'
  | 'Electrician'
  | 'Painter'
  | 'Tile Worker'
  | 'Steel Fixer'
  | 'Welder'
  | 'Flooring Worker'
  | 'Shuttering Worker'
  | 'Excavation Worker'
  | 'Machine Operator'
  | 'Site Supervisor'
  | 'Other';

export interface LabourWorker {
  id: string;
  name: string;
  category: LabourCategory;
  phone: string;
  siteId: string;
  subcontractorId?: string;
  dailyWage: number;
  overtimeRate: number;
  paymentType: 'Daily' | 'Weekly' | 'Contract';
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Half Day' | 'Leave';

export interface AttendanceRecord {
  id: string;
  date: string;
  workerId: string;
  workerName: string;
  category: LabourCategory;
  siteId: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  regularHours: number;
  overtimeHours: number;
  bonus: number;
  notes?: string;
  recordedBy: string;
  workerCount?: number;
  voiceTranscript?: string;
}

export interface DailyExpense {
  id: string;
  siteId: string;
  date: string;
  category: 'Transport' | 'Equipment Rental' | 'Food/Tea' | 'Minor Repair' | 'Safety Gear' | 'Other';
  amount: number;
  description: string;
  loggedBy: string;
}

export interface DailySiteUpdate {
  id: string;
  date: string;
  siteId: string;
  siteName: string;
  projectId: string;
  projectName: string;
  submittedBy: string;
  workersPresent: number;
  workersAbsent: number;
  todaysWork: string;
  tasksCompleted: string[];
  progressPercentage: number;
  materialsReceived?: { materialName: string; qty: number; unit: string }[];
  materialsUsed?: { materialName: string; qty: number; unit: string }[];
  wastageReported?: { materialName: string; qty: number; unit: string }[];
  expenses: number;
  issues: string[];
  safetyNotes?: string;
  materialRequirements?: string;
  tomorrowsPlan?: string;
  checkInTime?: string;
  checkOutTime?: string;
  photoUrl?: string;
  timestamp: string;
  voiceTranscript?: string;
}

export interface ActivityLog {
  id: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
  siteName?: string;
  projectName?: string;
  timestamp: string;
}

export interface EarlyWarningAlert {
  id: string;
  type: 'MATERIAL_SHORTAGE' | 'DELIVERY_DELAY' | 'LABOUR_SHORTAGE' | 'TIMELINE_RISK' | 'COST_OVERRUN' | 'REQUIREMENT_CHANGE';
  severity: 'RED' | 'ORANGE' | 'YELLOW';
  title: string;
  message: string;
  siteId?: string;
  projectId?: string;
  date: string;
}

export type AlertItem = EarlyWarningAlert;

export type ChatMessageType = 'TEXT' | 'PHOTO' | 'PAYMENT_REQUEST' | 'CHANGE_ORDER' | 'CONTRACT_ACK';
export type MessageDeliveryStatus = 'sent' | 'delivered' | 'seen';

export interface ChatMessageMetadata {
  amount?: number;
  upiId?: string;
  qrUrl?: string;
  milestoneId?: string;
  milestoneTitle?: string;
  changeOrderId?: string;
  costDelta?: number;
  timeDeltaDays?: number;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  photoUrl?: string;
  caption?: string;
  contractVersion?: number;
  isDisputeFlagged?: boolean;
  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  projectId: string;
  senderId: string;
  senderRole: UserRole;
  senderName: string;
  messageType: ChatMessageType;
  content: string;
  metadata?: ChatMessageMetadata;
  status: MessageDeliveryStatus;
  createdAt: string;
}

export interface ClientDecision {
  id: string;
  projectId: string;
  changeOrderId?: string;
  category: 'FINISHES' | 'TILES' | 'PAINT' | 'ELECTRICAL' | 'PLUMBING' | 'CHANGE_ORDER' | 'OTHER';
  title: string;
  selectedOption: string;
  status: 'Approved' | 'Rejected' | 'Pending';
  decidedBy: string;
  decidedAt: string;
  notes?: string;
  costImpact?: number;
  timeImpactDays?: number;
}

export interface ClientSafeReport {
  id: string;
  projectId: string;
  projectName: string;
  weekStartDate: string;
  weekEndDate: string;
  weekNumber: number;
  workSummary: string[];
  milestones: { name: string; percentage: number; targetDate: string; isComplete: boolean }[];
  upcomingMilestones: { name: string; targetDate: string }[];
  photos: { url: string; caption: string; date: string }[];
  financialSummary: {
    totalContractValue: number;
    totalPaid: number;
    pendingAmount: number;
    retentionAmount: number;
  };
  decisionsNeeded: string[];
  pdfUrl?: string;
  generatedAt: string;
}
