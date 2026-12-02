import {
  AutocompleteInteraction,
  ChatInputCommandInteraction,
} from "discord.js";
import { LynxClient } from "../client/client";
import { createLogger, LynxLogger } from "../utils/logger";

export interface ISubCommandOptions {
  name: string;
  enabled: boolean;
  docs: string;
}

export class SubCommand {
  public name: string;
  public enabled: boolean;
  public client: LynxClient;
  public docs: string;
  public logger: LynxLogger;

  constructor(client: LynxClient, options: ISubCommandOptions) {
    this.name = options.name;
    this.enabled = options.enabled;
    this.client = client;
    this.docs = options.docs;
    this.logger = createLogger(this.name);
  }

  public async slashCommandExecute(
    interaction: ChatInputCommandInteraction,
  ): Promise<any> {}

  public async autoComplete(
    interaction: AutocompleteInteraction,
  ): Promise<any> {}
}
