import * as fs from "fs-extra";
import * as path from "path";
import * as tar from "tar";
import axios from "axios";
import { PluginManifest, InstalledPlugin, PluginInstallOptions } from "./types";
import {
  registerPlugin,
  unregisterPlugin,
  getInstalledPlugin,
  getPluginInstallDir,
} from "./registry";
import {
  parsePluginRef,
  fetchPluginManifest,
} from "./marketplace";

export async function installFromMarketplace(
  pluginRef: string,
  options: PluginInstallOptions = {}
): Promise<InstalledPlugin> {
  const { org, name } = parsePluginRef(pluginRef);

  const existing = await getInstalledPlugin(`${org}/${name}`);
  if (existing && !options.force) {
    throw new Error(
      `Plugin "${org}/${name}" is already installed (v${existing.version}). ` +
        `Use --force to reinstall.`
    );
  }

  const { manifest, tarballUrl } = await fetchPluginManifest(
    org,
    name,
    options.version
  );

  const installDir = getPluginInstallDir(`${org}/${name}`);
  await fs.ensureDir(installDir);

  await downloadAndExtract(tarballUrl, installDir);

  const installed: InstalledPlugin = {
    name: `${org}/${name}`,
    version: manifest.version,
    source: "marketplace",
    installPath: installDir,
    installedAt: new Date().toISOString(),
    manifest,
  };

  await registerPlugin(installed);
  return installed;
}

export async function installFromLocal(
  localPath: string,
  options: PluginInstallOptions = {}
): Promise<InstalledPlugin> {
  const resolvedPath = path.resolve(localPath);

  if (!(await fs.pathExists(resolvedPath))) {
    throw new Error(`Local path does not exist: ${resolvedPath}`);
  }

  const manifestPath = path.join(resolvedPath, "plugin.json");
  if (!(await fs.pathExists(manifestPath))) {
    throw new Error(
      `No plugin.json found in ${resolvedPath}. ` +
        `Make sure this is a valid plugin directory.`
    );
  }

  const manifest: PluginManifest = await fs.readJson(manifestPath);
  validateManifest(manifest);

  const pluginId = `local/${manifest.name}`;
  const existing = await getInstalledPlugin(pluginId);
  if (existing && !options.force) {
    throw new Error(
      `Plugin "${manifest.name}" is already installed (v${existing.version}). ` +
        `Use --force to reinstall.`
    );
  }

  const installDir = getPluginInstallDir(pluginId);
  await fs.ensureDir(path.dirname(installDir));
  await fs.copy(resolvedPath, installDir, { overwrite: true });

  const installed: InstalledPlugin = {
    name: pluginId,
    version: manifest.version,
    source: "local",
    installPath: installDir,
    installedAt: new Date().toISOString(),
    manifest,
  };

  await registerPlugin(installed);
  return installed;
}

export async function uninstallPlugin(nameOrRef: string): Promise<void> {
  const plugin = await getInstalledPlugin(nameOrRef);
  if (!plugin) {
    throw new Error(`Plugin "${nameOrRef}" is not installed.`);
  }

  await fs.remove(plugin.installPath);
  await unregisterPlugin(nameOrRef);
}

function validateManifest(manifest: PluginManifest): void {
  const required: (keyof PluginManifest)[] = [
    "name",
    "version",
    "description",
    "author",
    "main",
  ];
  for (const field of required) {
    if (!manifest[field]) {
      throw new Error(`plugin.json is missing required field: "${field}"`);
    }
  }
  if (!/^[a-z0-9-_]+$/.test(manifest.name)) {
    throw new Error(
      `plugin.json "name" must only contain lowercase letters, numbers, hyphens, and underscores`
    );
  }
}

async function downloadAndExtract(
  tarballUrl: string,
  destDir: string
): Promise<void> {
  const response = await axios.get<NodeJS.ReadableStream>(tarballUrl, {
    responseType: "stream",
  });

  await new Promise<void>((resolve, reject) => {
    const extract = tar.extract({ cwd: destDir, strip: 1 });
    response.data.pipe(extract);
    extract.on("finish", resolve);
    extract.on("error", reject);
    response.data.on("error", reject);
  });
}
