import * as path from "path";
import { InstalledPlugin, SkillDefinition } from "./types";
import { listInstalledPlugins } from "./registry";

export interface LoadedSkill {
  name: string;
  description: string;
  trigger?: string;
  plugin: string;
  execute: (...args: unknown[]) => unknown;
}

export async function loadAllSkills(): Promise<LoadedSkill[]> {
  const plugins = await listInstalledPlugins();
  const skills: LoadedSkill[] = [];

  for (const plugin of plugins) {
    const pluginSkills = await loadPluginSkills(plugin);
    skills.push(...pluginSkills);
  }

  return skills;
}

export async function loadPluginSkills(
  plugin: InstalledPlugin
): Promise<LoadedSkill[]> {
  if (!plugin.manifest.skills || plugin.manifest.skills.length === 0) {
    return [];
  }

  const skills: LoadedSkill[] = [];

  for (const skillDef of plugin.manifest.skills) {
    try {
      const skill = await loadSkill(plugin, skillDef);
      skills.push(skill);
    } catch {
      // Skip skills that fail to load; don't crash the entire plugin system
    }
  }

  return skills;
}

async function loadSkill(
  plugin: InstalledPlugin,
  skillDef: SkillDefinition
): Promise<LoadedSkill> {
  const handlerPath = path.join(plugin.installPath, skillDef.handler);
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const handlerModule = require(handlerPath) as {
    default?: (...args: unknown[]) => unknown;
    execute?: (...args: unknown[]) => unknown;
  };

  const execute =
    handlerModule.default ||
    handlerModule.execute;

  if (typeof execute !== "function") {
    throw new Error(
      `Skill handler at "${handlerPath}" must export a default function or "execute" function`
    );
  }

  return {
    name: skillDef.name,
    description: skillDef.description,
    trigger: skillDef.trigger,
    plugin: plugin.name,
    execute,
  };
}
