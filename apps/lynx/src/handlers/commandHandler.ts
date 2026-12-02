import { LynxClient } from "../client/client";
import path from "path";
import { Command } from "../structures/Command";
import { SubCommand } from "../structures/SubCommand";
import { pathToFileURL } from "url";
import { Handler } from "../structures/Handler";

export class CommandHandler extends Handler {
  constructor(client: LynxClient) {
    super(client, "Command Handler");
  }

  public async loadCommands() {
    const glob = new Bun.Glob("src/commands/**/*.{js,ts}");
    const files = Array.from(glob.scanSync({ cwd: process.cwd() })).map(
      (filepath) => path.resolve(filepath),
    );

    await Promise.all(
      files.map(async (file: string) => {
        const { default: CommandClass } = await import(pathToFileURL(file).href);
        const isSubCommand = path.basename(file).split(".")[2] !== undefined;

        if (isSubCommand) {
          const command: SubCommand = new CommandClass();
          if (!command.name) {
            this.logger.error(
              `Subcommand: ${path.basename(file)} does not have a name`,
            );
            return;
          }

          this.client.subCommands.set(command.name, command as SubCommand);
          this.logger.log(`Loaded subcommand: ${command.name}`);
          return;
        }

        const command: Command = new CommandClass();

        if (!command.name) {
          this.logger.error(
            `Command: ${path.basename(file)} does not have a name`,
          );
          return;
        }
        // push owner and dev server just to be sure
        command.cooldownFilteredUsers.push(process.env.LYNX_OWNER!);

        this.client.commands.set(command.name, command as Command);
        this.logger.log(`Loaded command: ${command.name}`);
      }),
    );
    this.logger.log("All commands loaded");
    this.client.areCommandsLoaded = true;
  }
}
