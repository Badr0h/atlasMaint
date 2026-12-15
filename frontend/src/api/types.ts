export type Verdict = 'VERT' | 'ORANGE' | 'ROUGE';
export type EquipmentStatus = 'OPERATIONAL' | 'DEGRADED' | 'IN_MAINTENANCE' | 'OUT_OF_SERVICE';
export type WorkOrderType = 'CORRECTIVE' | 'PREVENTIVE';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type WorkOrderStatus = 'CREATED' | 'ASSIGNED' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';

export type Equipment = {
  id: number;
  code: string;
  name: string;
  zoneId: number;
  zoneName: string;
  modelId: number;
  modelLabel: string;
  category: string;
  groupId: number | null;
  groupCode: string | null;
  parentId: number | null;
  status: EquipmentStatus;
  criticality: string;
  serialNumber: string | null;
  commissionedOn: string | null;
};

export type HistoryEntry = {
  workOrderId: number;
  reference: string;
  type: WorkOrderType;
  title: string;
  status: WorkOrderStatus;
  createdAt: string;
  closedAt: string | null;
  failureCode: string | null;
  laborCost: number | null;
  partsCost: number | null;
};

export type EquipmentDetail = {
  equipment: Equipment;
  history: HistoryEntry[];
  totalLaborCost: number;
  totalPartsCost: number;
};

export type GroupMember = { code: string; status: EquipmentStatus; available: boolean };

export type GroupState = {
  id: number;
  code: string;
  name: string;
  mode: string;
  zoneName: string | null;
  requiredCount: number;
  totalCount: number;
  availableCount: number;
  state: Verdict;
  members: GroupMember[];
  note: string;
};

export type GuardEvaluation = {
  equipmentCode: string;
  groupCode: string | null;
  groupName: string | null;
  mode: string | null;
  requiredCount: number;
  totalCount: number;
  availableNow: number;
  availableAfter: number;
  verdict: Verdict;
  outage: boolean;
  overrideGranted: boolean;
  members: GroupMember[];
  message: string;
};

export type WorkOrder = {
  id: number;
  reference: string;
  equipmentId: number;
  equipmentCode: string;
  equipmentName: string;
  groupCode: string | null;
  type: WorkOrderType;
  priority: Priority;
  status: WorkOrderStatus;
  title: string;
  description: string | null;
  requiresOutage: boolean;
  assigneeId: number | null;
  assigneeName: string | null;
  assignedByName: string | null;
  planId: number | null;
  plannedStart: string | null;
  plannedEnd: string | null;
  guardVerdict: Verdict | null;
  createdAt: string;
  startedAt: string | null;
  closedAt: string | null;
};

export type Intervention = {
  technicianName: string | null;
  failureCode: string | null;
  failureLabel: string | null;
  startedAt: string;
  endedAt: string;
  laborHours: number;
  laborCost: number;
  partsCost: number;
  report: string;
  parts: { reference: string; name: string; quantity: number; unitCost: number }[];
};

export type WorkOrderDetail = {
  workOrder: WorkOrder;
  intervention: Intervention | null;
  conflicts: string[];
};

export type FailureCode = { id: number; code: string; label: string; category: string };
export type Technician = { id: number; fullName: string; email: string };

export type SparePart = {
  id: number;
  reference: string;
  name: string;
  modelLabel: string | null;
  modelId: number | null;
  unitCost: number;
  quantityOnHand: number;
  minQuantity: number;
  belowThreshold: boolean;
};

export type StockMovement = {
  id: number;
  partReference: string;
  direction: 'IN' | 'OUT';
  quantity: number;
  unitCost: number;
  workOrderReference: string | null;
  userName: string | null;
  createdAt: string;
};

export type MaintenancePlan = {
  id: number;
  equipmentId: number;
  equipmentCode: string;
  title: string;
  periodicityDays: number;
  nextDueDate: string;
  requiresOutage: boolean;
  active: boolean;
  overdue: boolean;
  dueSoon: boolean;
};

export type Notification = {
  id: number;
  kind: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type Inbox = { unread: number; items: Notification[] };

export type AuditEntry = {
  id: number;
  at: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: number | null;
  details: string | null;
};

export type AssistSource = {
  index: number;
  title: string;
  fileName: string;
  page: number | null;
  section: string | null;
  excerpt: string;
  similarity: number;
};

export type AssistAnswer = {
  answer: string | null;
  refused: boolean;
  refusalReason: string | null;
  unavailable: boolean;
  sources: AssistSource[];
  confidence: number;
  confidenceLevel: string;
  bestSimilarity: number;
  threshold: number;
  context: string | null;
  latencyMs: number;
  fromCache: boolean;
  cachedQuestion: string | null;
  mode: 'GROUNDED' | 'LIVE_DATA' | 'GENERAL' | 'UNAVAILABLE' | null;
};

export type MessageStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED';
export type AssistStage = 'RETRIEVING' | 'QUEUED' | 'GENERATING';

export type ChatMessage = {
  id: number;
  conversationId: number;
  question: string;
  status: MessageStatus;
  answer: AssistAnswer | null;
  partial: string | null;
  stage: AssistStage | null;
  feedback: 'UP' | 'DOWN' | null;
  createdAt: string;
};

export type Conversation = {
  id: number;
  title: string;
  equipmentId: number | null;
  equipmentCode: string | null;
  workOrderId: number | null;
  updatedAt: string;
  messages: number;
};

export type ConversationDetail = { conversation: Conversation; messages: ChatMessage[] };

export type AssistantEvent = {
  type: 'stage' | 'delta' | 'done';
  messageId: number;
  conversationId: number;
  text: string | null;
  /** Position de `text` dans la réponse partielle (événements delta). */
  offset: number | null;
  stage: AssistStage | null;
  message: ChatMessage | null;
};

export type AssistantStatus = {
  enabled: boolean;
  ollamaReachable: boolean;
  chatModel: string;
  embeddingModel: string;
  similarityThreshold: number;
  documents: number;
  chunks: number;
};

export type CauseSuggestion = {
  failureCode: string;
  label: string;
  occurrences: number;
  share: number;
  lastReport: string | null;
};

export type KnowledgeDocument = {
  id: number;
  title: string;
  docType: string;
  fileName: string;
  equipmentModelId: number | null;
  source: 'CORPUS' | 'UPLOAD' | 'REPORT';
  workOrderId: number | null;
  pageCount: number;
  chunkCount: number;
  createdAt?: string;
};

export type IngestReport = { indexed: number; skipped: number; errors: string[] };

export type EvaluationRow = {
  run_at: string;
  total: number;
  answerable: number;
  answered_correctly: number;
  unanswerable: number;
  refused_correctly: number;
  false_refusals: number;
  answer_accuracy: number;
  refusal_accuracy: number;
  avg_latency_ms: number;
  details: string;
};

export type EvaluationResult = {
  id: string;
  question: string;
  answerable: boolean;
  refused: boolean;
  correct: boolean;
  citedFiles: string[];
  bestSimilarity: number;
  latencyMs: number;
  answer: string;
};

export type AdminUser = {
  id: number;
  email: string;
  fullName: string;
  active: boolean;
  roles: string[];
  createdAt: string;
};

export type RoleOption = { code: string; label: string };

export type KpiSummary = {
  equipmentCount: number;
  failures: number;
  mtbfHours: number | null;
  mttrHours: number | null;
  availabilityPct: number;
  preventiveCount: number;
  correctiveCount: number;
  preventiveRatioPct: number;
  laborCost: number;
  partsCost: number;
  totalCost: number;
  downtimeHours: number;
  degradedHours: number;
  overrideCount: number;
};

export type KpiPeriod = { from: string; to: string; hours: number };

export type KpiReport = {
  period: KpiPeriod;
  summary: KpiSummary;
  previousPeriod: KpiPeriod;
  previous: KpiSummary;
  now: { openWorkOrders: number; inProgress: number; overdueWorkOrders: number };
  monthly: { month: string; preventive: number; corrective: number; failures: number; cost: number; downtimeHours: number }[];
  topFailures: { code: string; label: string; count: number }[];
  costByEquipment: { code: string; name: string; laborCost: number; partsCost: number; total: number }[];
  reliability: {
    code: string;
    name: string;
    category: string;
    failures: number;
    mtbfHours: number | null;
    mttrHours: number | null;
    downtimeHours: number;
    availabilityPct: number;
  }[];
  degradedByGroup: { code: string; name: string; zone: string | null; orangeHours: number; rougeHours: number }[];
  overrides: {
    at: string;
    reference: string;
    equipment: string;
    group: string | null;
    manager: string;
    justification: string;
  }[];
};
