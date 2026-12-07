import { apiFetch } from './client';
import type {
  AdminUser,
  AssistantStatus,
  AuditEntry,
  CauseSuggestion,
  ChatMessage,
  Conversation,
  ConversationDetail,
  Equipment,
  EquipmentDetail,
  EquipmentStatus,
  EvaluationRow,
  FailureCode,
  GroupState,
  GuardEvaluation,
  Inbox,
  IngestReport,
  KnowledgeDocument,
  KpiReport,
  MaintenancePlan,
  Priority,
  RoleOption,
  SparePart,
  StockMovement,
  Technician,
  WorkOrder,
  WorkOrderDetail,
  WorkOrderType,
} from './types';

export type CreateWorkOrder = {
  equipmentId: number;
  type: WorkOrderType;
  priority: Priority;
  title: string;
  description?: string;
  requiresOutage: boolean;
  assigneeId?: number | null;
  plannedStart?: string | null;
  plannedEnd?: string | null;
};

export type CloseWorkOrder = {
  failureCodeId: number | null;
  report: string;
  parts: { partId: number; quantity: number }[];
};

/** Endpoints REST liés au jeton de l'utilisateur connecté (cf. useApi). */
export function createApi(token: string | null) {
  const get = <T>(path: string) => apiFetch<T>(path, { method: 'GET' }, token);
  const send = <T>(method: string, path: string, body?: unknown) =>
    apiFetch<T>(
      path,
      {
        method,
        body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
      },
      token,
    );

  return {
    assets: {
      equipments: () => get<Equipment[]>('/api/assets/equipments'),
      equipment: (id: number) => get<EquipmentDetail>(`/api/assets/equipments/${id}`),
      models: () =>
        get<{ id: number; manufacturer: string; reference: string; category: string; label: string }[]>(
          '/api/assets/models',
        ),
      setStatus: (id: number, status: EquipmentStatus, reason?: string) =>
        send<Equipment>('PATCH', `/api/assets/equipments/${id}/status`, { status, reason }),
    },
    redundancy: {
      groups: () => get<GroupState[]>('/api/redundancy/groups'),
    },
    workOrders: {
      list: (mine = false) => get<WorkOrder[]>(`/api/work-orders${mine ? '?mine=true' : ''}`),
      detail: (id: number) => get<WorkOrderDetail>(`/api/work-orders/${id}`),
      create: (req: CreateWorkOrder) => send<WorkOrder>('POST', '/api/work-orders', req),
      assign: (id: number, assigneeId: number) =>
        send<WorkOrder>('POST', `/api/work-orders/${id}/assign`, { assigneeId }),
      guard: (id: number) => get<GuardEvaluation>(`/api/work-orders/${id}/guard`),
      start: (id: number, confirmWarning = false) =>
        send<WorkOrder>('POST', `/api/work-orders/${id}/start`, { confirmWarning }),
      override: (id: number, justification: string) =>
        send<WorkOrder>('POST', `/api/work-orders/${id}/override`, { justification }),
      close: (id: number, req: CloseWorkOrder) => send<WorkOrderDetail>('POST', `/api/work-orders/${id}/close`, req),
      cancel: (id: number, reason?: string) =>
        send<WorkOrder>(
          'POST',
          `/api/work-orders/${id}/cancel${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`,
        ),
      failureCodes: () => get<FailureCode[]>('/api/failure-codes'),
      technicians: () => get<Technician[]>('/api/technicians'),
    },
    preventive: {
      plans: () => get<MaintenancePlan[]>('/api/preventive/plans'),
      create: (req: {
        equipmentId: number;
        title: string;
        periodicityDays: number;
        nextDueDate: string;
        requiresOutage: boolean;
      }) => send<MaintenancePlan>('POST', '/api/preventive/plans', req),
      setActive: (id: number, active: boolean) =>
        send<MaintenancePlan>('PATCH', `/api/preventive/plans/${id}?active=${active}`),
      run: () => send<string[]>('POST', '/api/preventive/run'),
    },
    stock: {
      parts: () => get<SparePart[]>('/api/stock/parts'),
      movements: () => get<StockMovement[]>('/api/stock/movements'),
      restock: (id: number, quantity: number) =>
        send<SparePart>('POST', `/api/stock/parts/${id}/restock`, { quantity }),
    },
    assistant: {
      status: () => get<AssistantStatus>('/api/assistant/status'),
      suggestions: () => get<string[]>('/api/assistant/suggestions'),
      ask: (req: { question: string; equipmentId?: number | null; workOrderId?: number | null; conversationId?: number | null }) =>
        send<ChatMessage>('POST', '/api/assistant/ask', req),
      conversations: () => get<Conversation[]>('/api/assistant/conversations'),
      conversation: (id: number) => get<ConversationDetail>(`/api/assistant/conversations/${id}`),
      deleteConversation: (id: number) => send<void>('DELETE', `/api/assistant/conversations/${id}`),
      message: (id: number) => get<ChatMessage>(`/api/assistant/messages/${id}`),
      feedback: (messageId: number, value: 'UP' | 'DOWN') =>
        send<ChatMessage>('POST', `/api/assistant/messages/${messageId}/feedback`, { value }),
      suggestCauses: (equipmentId: number) =>
        get<CauseSuggestion[]>(`/api/assistant/suggest-causes?equipmentId=${equipmentId}`),
    },
    kpis: {
      report: (from: string, to: string) => {
        return get<KpiReport>(`/api/kpis?${new URLSearchParams({ from, to })}`);
      },
    },
    notifications: {
      inbox: () => get<Inbox>('/api/notifications'),
      read: (id: number) => send<void>('POST', `/api/notifications/${id}/read`),
      readAll: () => send<{ updated: number }>('POST', '/api/notifications/read-all'),
    },
    audit: {
      latest: () => get<AuditEntry[]>('/api/audit'),
    },
    admin: {
      users: () => get<AdminUser[]>('/api/admin/users'),
      roles: () => get<RoleOption[]>('/api/admin/users/roles'),
      createUser: (req: { email: string; fullName: string; password: string; roles: string[] }) =>
        send<AdminUser>('POST', '/api/admin/users', req),
      updateUser: (id: number, req: { fullName?: string; password?: string }) =>
        send<AdminUser>('PUT', `/api/admin/users/${id}`, req),
      setRoles: (id: number, roles: string[]) => send<AdminUser>('PUT', `/api/admin/users/${id}/roles`, { roles }),
      setActive: (id: number, active: boolean) =>
        send<AdminUser>('PATCH', `/api/admin/users/${id}?active=${active}`),
      documents: () => get<KnowledgeDocument[]>('/api/admin/knowledge/documents'),
      upload: (form: FormData) => send<KnowledgeDocument>('POST', '/api/admin/knowledge/documents', form),
      deleteDocument: (id: number) => send<void>('DELETE', `/api/admin/knowledge/documents/${id}`),
      ingestCorpus: () => send<IngestReport>('POST', '/api/admin/knowledge/ingest-corpus'),
      runEvaluation: () => send<{ started: boolean }>('POST', '/api/admin/knowledge/evaluations'),
      latestEvaluation: () =>
        get<{ running: boolean; latest: EvaluationRow | null }>('/api/admin/knowledge/evaluations/latest'),
    },
  };
}

export type Api = ReturnType<typeof createApi>;
