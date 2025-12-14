import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface WebhookPayload {
  event: string;
  data: any;
  timestamp: string;
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);
  private readonly webhookUrls: Map<string, string[]> = new Map();

  constructor(private readonly configService: ConfigService) {
    // Cargar webhooks configurados desde variables de entorno
    const webhooksConfig = this.configService.get<string>('WEBHOOKS_CONFIG');
    if (webhooksConfig) {
      try {
        const config = JSON.parse(webhooksConfig);
        Object.entries(config).forEach(([event, urls]: [string, any]) => {
          this.webhookUrls.set(event, Array.isArray(urls) ? urls : [urls]);
        });
      } catch (error) {
        this.logger.warn('Failed to parse WEBHOOKS_CONFIG', error);
      }
    }
  }

  async registerWebhook(event: string, url: string): Promise<void> {
    const urls = this.webhookUrls.get(event) || [];
    if (!urls.includes(url)) {
      urls.push(url);
      this.webhookUrls.set(event, urls);
      this.logger.log(`Webhook registered for event ${event}: ${url}`);
    }
  }

  async unregisterWebhook(event: string, url: string): Promise<void> {
    const urls = this.webhookUrls.get(event) || [];
    const filtered = urls.filter((u) => u !== url);
    this.webhookUrls.set(event, filtered);
    this.logger.log(`Webhook unregistered for event ${event}: ${url}`);
  }

  async triggerWebhook(event: string, data: any): Promise<void> {
    const urls = this.webhookUrls.get(event) || [];

    if (urls.length === 0) {
      this.logger.debug(`No webhooks registered for event ${event}`);
      return;
    }

    const payload: WebhookPayload = {
      event,
      data,
      timestamp: new Date().toISOString(),
    };

    // Enviar webhooks en paralelo (fire and forget)
    const promises = urls.map((url) => this.sendWebhook(url, payload));
    
    try {
      await Promise.allSettled(promises);
    } catch (error) {
      this.logger.error(`Error triggering webhooks for event ${event}:`, error);
    }
  }

  private async sendWebhook(url: string, payload: WebhookPayload): Promise<void> {
    try {
      await axios.post(url, payload, {
        timeout: 5000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'QA-Intelligent-Service/1.0',
        },
      });
      this.logger.log(`Webhook sent successfully to ${url}`);
    } catch (error) {
      this.logger.error(`Failed to send webhook to ${url}:`, error);
      // No relanzar el error para que otros webhooks puedan ejecutarse
    }
  }

  getRegisteredWebhooks(): Record<string, string[]> {
    const result: Record<string, string[]> = {};
    this.webhookUrls.forEach((urls, event) => {
      result[event] = urls;
    });
    return result;
  }
}

