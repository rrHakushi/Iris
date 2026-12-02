import { LynxClient } from "../client/client";
import { client } from "../index";
import { createLogger, LynxLogger } from "../utils/logger";

export interface ICronOptions {
  name: string;
  description: string;
  enabled: boolean;
  repeatTime: number;
  excludeRunOnStart: boolean;
  docs: string;
}

export class Cron {
  public name: string;
  public description: string;
  public enabled: boolean;
  public repeatTime: number; // in milliseconds
  public client: LynxClient = client;
  public excludeRunOnStart: boolean;
  public docs: string;
  public logger: LynxLogger;

  constructor(options: ICronOptions) {
    this.name = options.name;
    this.description = options.description;
    this.enabled = options.enabled;
    this.repeatTime = options.repeatTime;
    this.excludeRunOnStart = options.excludeRunOnStart;
    this.docs = options.docs;
    this.logger = createLogger(this.name);
  }

  public async cronExecute() {}
}
