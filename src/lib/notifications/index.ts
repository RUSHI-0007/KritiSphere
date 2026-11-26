import {
  NotificationChannel,
  NotificationRecipient,
  NotificationPayload,
  NotificationResult,
  NotificationProvider,
} from './types';
import { showToast } from '../sync';

/**
 * Console & Toast Provider (Default for local development)
 */
export class ConsoleNotificationProvider implements NotificationProvider {
  name = 'Console & In-App Toast';
  channel: NotificationChannel = 'CONSOLE';

  async send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<NotificationResult> {
    const formatted = `[Notification:${payload.event}] To: ${recipient.name} (${recipient.role}) -> "${payload.title}": ${payload.body}`;
    console.info(formatted);

    // Also trigger in-app toast for immediate visibility in UI
    showToast(`🔔 [${recipient.role}] ${payload.title}: ${payload.body}`, 'info');

    return {
      success: true,
      channel: 'CONSOLE',
      messageId: `mock-msg-${Date.now()}-${Math.random().toString(36).substring(7)}`,
    };
  }
}

/**
 * Resend Email Provider Stub
 */
export class ResendEmailProvider implements NotificationProvider {
  name = 'Resend Email';
  channel: NotificationChannel = 'EMAIL';

  private apiKey?: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || (import.meta as any).env?.VITE_RESEND_API_KEY;
  }

  async send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<NotificationResult> {
    if (!this.apiKey) {
      console.warn('[ResendEmailProvider] No API key configured. Falling back to local logging.');
      return {
        success: false,
        channel: 'EMAIL',
        error: 'VITE_RESEND_API_KEY not configured. Mocking email delivery.',
      };
    }

    try {
      // In production, would POST https://api.resend.com/emails
      return {
        success: true,
        channel: 'EMAIL',
        messageId: `resend-${Date.now()}`,
      };
    } catch (err) {
      return {
        success: false,
        channel: 'EMAIL',
        error: String(err),
      };
    }
  }
}

/**
 * WhatsApp Meta / Twilio Provider Stub
 */
export class WhatsAppProvider implements NotificationProvider {
  name = 'WhatsApp Cloud API';
  channel: NotificationChannel = 'WHATSAPP';

  private token?: string;

  constructor(token?: string) {
    this.token = token || (import.meta as any).env?.VITE_WHATSAPP_TOKEN;
  }

  async send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<NotificationResult> {
    if (!this.token) {
      return {
        success: false,
        channel: 'WHATSAPP',
        error: 'WhatsApp credentials not configured. Mocking delivery.',
      };
    }

    return {
      success: true,
      channel: 'WHATSAPP',
      messageId: `wa-${Date.now()}`,
    };
  }
}

/**
 * Browser Web Push Provider Stub
 */
export class WebPushProvider implements NotificationProvider {
  name = 'Web Push API';
  channel: NotificationChannel = 'PUSH';

  async send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<NotificationResult> {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification(payload.title, {
            body: payload.body,
            icon: '/favicon.ico',
          });
          return { success: true, channel: 'PUSH', messageId: `push-${Date.now()}` };
        } catch {
          // fall through
        }
      }
    }
    return { success: false, channel: 'PUSH', error: 'Web Push not enabled' };
  }
}

// Global dispatcher
const providers: NotificationProvider[] = [
  new ConsoleNotificationProvider(),
  new WebPushProvider(),
  new ResendEmailProvider(),
  new WhatsAppProvider(),
];

/**
 * Dispatch notification across providers
 */
export async function dispatchNotification(
  recipient: NotificationRecipient,
  payload: NotificationPayload
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];
  for (const provider of providers) {
    try {
      const res = await provider.send(recipient, payload);
      results.push(res);
      // If primary console/toast succeeds, we know user was alerted locally
    } catch (e) {
      results.push({
        success: false,
        channel: provider.channel,
        error: String(e),
      });
    }
  }
  return results;
}

export * from './types';
