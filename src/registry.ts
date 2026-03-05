import * as fs from "fs-extra";
import * as path from "path";
import { InstalledPlugin, PluginRegistry } from "./types";
import { PLUGINS_DIR, REGISTRY_FILE, REGISTRY_VERSION } from "./config";

export async function loadRegistry(): Promise<PluginRegistry> {
  await fs.ensureDir(PLUGINS_DIR);

  if (!(await fs.pathExists(REGISTRY_FILE))) {
    const empty: PluginRegistry = { version: REGISTRY_VERSION, plugins: {} };
    await fs.writeJson(REGISTRY_FILE, empty, { spaces: 2 });
    return empty;
  }

  return fs.readJson(REGISTRY_FILE) as Promise<PluginRegistry>;
}

export async function saveRegistry(registry: PluginRegistry): Promise<void> {
  await fs.ensureDir(PLUGINS_DIR);
  await fs.writeJson(REGISTRY_FILE, registry, { spaces: 2 });
}

export async function registerPlugin(plugin: InstalledPlugin): Promise<void> {
  const registry = await loadRegistry();
  registry.plugins[plugin.name] = plugin;
  await saveRegistry(registry);
}

export async function unregisterPlugin(name: string): Promise<void> {
  const registry = await loadRegistry();
  delete registry.plugins[name];
  await saveRegistry(registry);
}

export async function getInstalledPlugin(
  name: string
): Promise<InstalledPlugin | undefined> {
  const registry = await loadRegistry();
  return registry.plugins[name];
}

export async function listInstalledPlugins(): Promise<InstalledPlugin[]> {
  const registry = await loadRegistry();
  return Object.values(registry.plugins);
}

export function getPluginInstallDir(pluginName: string): string {
  return path.join(PLUGINS_DIR, pluginName);
}
