import { Events } from "discord.js";
import { LynxClient } from "../client/client";
import { createLogger, LynxLogger } from "../utils/logger";

export interface IEventOptions {
  name: string;
  type: Events;
  once: boolean;
  enabled: boolean;
  description: string;
  docs: string;
}

export class Event {
  public name: string;
  public type: Events;
  public once: boolean;
  public enabled: boolean;
  public description: string;
  public client: LynxClient;
  public docs: string;
  public logger: LynxLogger;

  constructor(client: LynxClient, options: IEventOptions) {
    this.name = options.name;
    this.type = options.type;
    this.description = options.description;
    this.once = options.once;
    this.enabled = options.enabled;
    this.client = client;
    this.docs = options.docs;
    this.logger = createLogger(this.name);
  }

  public async eventExecute(...args: any): Promise<any> {}
}
