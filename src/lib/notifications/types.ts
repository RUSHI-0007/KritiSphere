export type NotificationChannel = 'CONSOLE' | 'EMAIL' | 'WHATSAPP' | 'PUSH';

export type NotificationEventType =
  | 'CLIENT_PAYMENT_UPLOADED'
  | 'CLIENT_DECISION_RECORDED'
  | 'WEEKLY_REPORT_READY'
  | 'PAYMENT_REQUESTED'
  | 'CHANGE_ORDER_SUBMITTED'
  | 'DISPUTE_ESCALATED';

export interface NotificationRecipient {
  userId?: string;
  role: 'CONTRACTOR' | 'SUBCONTRACTOR' | 'CLIENT';
  name: string;
  email?: string;
  phone?: string;
  pushSubscription?: unknown;
}

export interface NotificationPayload {
  event: NotificationEventType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  actionUrl?: string;
}

export interface NotificationResult {
  success: boolean;
  channel: NotificationChannel;
  messageId?: string;
  error?: string;
}

export interface NotificationProvider {
  name: string;
  channel: NotificationChannel;
  send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<NotificationResult>;
}
