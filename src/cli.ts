#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import {
  installFromMarketplace,
  installFromLocal,
  uninstallPlugin,
} from "./installer";
import { listInstalledPlugins } from "./registry";
import { searchMarketplace } from "./marketplace";

const program = new Command();

program
  .name("plugin")
  .description("Plugin marketplace for Open Thing")
  .version("1.0.0");

// ─── marketplace sub-command ───────────────────────────────────────────────

const marketplace = program.command("marketplace").description(
  "Interact with the plugin marketplace"
);

marketplace
  .command("add <plugin-ref>")
  .description(
    "Install a plugin from the marketplace (format: org/plugin-name)"
  )
  .option("-f, --force", "Reinstall even if already installed")
  .option("-v, --plugin-version <version>", "Specific version to install")
  .action(async (pluginRef: string, opts: { force?: boolean; pluginVersion?: string }) => {
    const spinner = ora(`Installing ${chalk.cyan(pluginRef)} from marketplace…`).start();
    try {
      const installed = await installFromMarketplace(pluginRef, {
        force: opts.force,
        version: opts.pluginVersion,
      });
      spinner.succeed(
        `Installed ${chalk.green(installed.name)} v${installed.version}`
      );
    } catch (err) {
      spinner.fail(
        `Failed to install ${chalk.red(pluginRef)}: ${(err as Error).message}`
      );
      process.exit(1);
    }
  });

marketplace
  .command("search <query>")
  .description("Search the plugin marketplace")
  .option("-l, --limit <n>", "Maximum results to return", "10")
  .action(async (query: string, opts: { limit: string }) => {
    const spinner = ora(`Searching for "${query}"…`).start();
    try {
      const results = await searchMarketplace(query, parseInt(opts.limit, 10));
      spinner.stop();

      if (results.total === 0) {
        console.log(chalk.yellow(`No plugins found for "${query}".`));
        return;
      }

      console.log(
        chalk.bold(`\nFound ${results.total} plugin(s) for "${query}":\n`)
      );
      for (const p of results.plugins) {
        console.log(
          `  ${chalk.cyan(`${p.org}/${p.name}`)} ${chalk.gray(`v${p.version}`)}`
        );
        console.log(`    ${p.description}`);
        console.log(
          `    ${chalk.gray(`★ ${p.stars}  ↓ ${p.downloads}`)}\n`
        );
      }
    } catch (err) {
      spinner.fail(`Search failed: ${(err as Error).message}`);
      process.exit(1);
    }
  });

// ─── add (local) command ───────────────────────────────────────────────────

program
  .command("add <path>")
  .description("Install a plugin from a local directory")
  .option("-f, --force", "Reinstall even if already installed")
  .action(async (localPath: string, opts: { force?: boolean }) => {
    const spinner = ora(
      `Installing plugin from ${chalk.cyan(localPath)}…`
    ).start();
    try {
      const installed = await installFromLocal(localPath, { force: opts.force });
      spinner.succeed(
        `Installed ${chalk.green(installed.name)} v${installed.version} from local path`
      );
    } catch (err) {
      spinner.fail(
        `Failed to install from "${localPath}": ${(err as Error).message}`
      );
      process.exit(1);
    }
  });

// ─── remove command ────────────────────────────────────────────────────────

program
  .command("remove <plugin-name>")
  .alias("uninstall")
  .description("Uninstall a plugin")
  .action(async (pluginName: string) => {
    const spinner = ora(`Removing ${chalk.cyan(pluginName)}…`).start();
    try {
      await uninstallPlugin(pluginName);
      spinner.succeed(`Removed ${chalk.green(pluginName)}`);
    } catch (err) {
      spinner.fail(
        `Failed to remove "${pluginName}": ${(err as Error).message}`
      );
      process.exit(1);
    }
  });

// ─── list command ──────────────────────────────────────────────────────────

program
  .command("list")
  .alias("ls")
  .description("List installed plugins")
  .action(async () => {
    try {
      const plugins = await listInstalledPlugins();

      if (plugins.length === 0) {
        console.log(chalk.yellow("No plugins installed."));
        return;
      }

      console.log(chalk.bold(`\nInstalled plugins (${plugins.length}):\n`));
      for (const p of plugins) {
        const sourceLabel =
          p.source === "marketplace"
            ? chalk.blue("[marketplace]")
            : chalk.magenta("[local]");
        console.log(
          `  ${chalk.cyan(p.name)} ${chalk.gray(`v${p.version}`)} ${sourceLabel}`
        );
        console.log(`    ${p.manifest.description}`);
        if (p.manifest.skills && p.manifest.skills.length > 0) {
          const skillNames = p.manifest.skills.map((s) => s.name).join(", ");
          console.log(`    ${chalk.gray("Skills:")} ${skillNames}`);
        }
        console.log();
      }
    } catch (err) {
      console.error(chalk.red(`Error listing plugins: ${(err as Error).message}`));
      process.exit(1);
    }
  });

program.parse(process.argv);
