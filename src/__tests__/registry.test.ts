import * as fs from "fs-extra";
import * as path from "path";
import * as os from "os";

// We override config before importing registry so the registry uses a temp dir
const tmpDir = path.join(os.tmpdir(), `plugin-registry-test-${Date.now()}`);
jest.mock("../config", () => ({
  MARKETPLACE_BASE_URL: "https://example.com/api/v1",
  PLUGINS_DIR: tmpDir,
  REGISTRY_FILE: path.join(tmpDir, "registry.json"),
  REGISTRY_VERSION: "1",
}));

import {
  loadRegistry,
  saveRegistry,
  registerPlugin,
  unregisterPlugin,
  getInstalledPlugin,
  listInstalledPlugins,
  getPluginInstallDir,
} from "../registry";
import { InstalledPlugin, PluginManifest } from "../types";

const sampleManifest: PluginManifest = {
  name: "test-plugin",
  version: "1.0.0",
  description: "A test plugin",
  author: "Tester",
  main: "index.js",
};

const samplePlugin: InstalledPlugin = {
  name: "anthropics/test-plugin",
  version: "1.0.0",
  source: "marketplace",
  installPath: "/tmp/plugins/anthropics/test-plugin",
  installedAt: "2024-01-01T00:00:00.000Z",
  manifest: sampleManifest,
};

beforeEach(async () => {
  await fs.remove(tmpDir);
  await fs.ensureDir(tmpDir);
});

afterAll(async () => {
  await fs.remove(tmpDir);
});

describe("loadRegistry", () => {
  it("creates an empty registry if none exists", async () => {
    const registry = await loadRegistry();
    expect(registry.version).toBe("1");
    expect(registry.plugins).toEqual({});
  });

  it("loads an existing registry", async () => {
    const data = { version: "1", plugins: { "foo/bar": samplePlugin } };
    await fs.writeJson(path.join(tmpDir, "registry.json"), data);

    const registry = await loadRegistry();
    expect(registry.plugins["foo/bar"]).toBeDefined();
  });
});

describe("registerPlugin / getInstalledPlugin", () => {
  it("registers a plugin and retrieves it by name", async () => {
    await registerPlugin(samplePlugin);
    const found = await getInstalledPlugin("anthropics/test-plugin");
    expect(found).toMatchObject({ name: "anthropics/test-plugin", version: "1.0.0" });
  });

  it("returns undefined for a plugin that is not installed", async () => {
    const found = await getInstalledPlugin("does/not-exist");
    expect(found).toBeUndefined();
  });
});

describe("unregisterPlugin", () => {
  it("removes a plugin from the registry", async () => {
    await registerPlugin(samplePlugin);
    await unregisterPlugin("anthropics/test-plugin");
    const found = await getInstalledPlugin("anthropics/test-plugin");
    expect(found).toBeUndefined();
  });
});

describe("listInstalledPlugins", () => {
  it("returns all registered plugins", async () => {
    await registerPlugin(samplePlugin);
    const second: InstalledPlugin = { ...samplePlugin, name: "org/second" };
    await registerPlugin(second);

    const list = await listInstalledPlugins();
    expect(list).toHaveLength(2);
    expect(list.map((p) => p.name)).toContain("anthropics/test-plugin");
    expect(list.map((p) => p.name)).toContain("org/second");
  });

  it("returns empty array when no plugins are installed", async () => {
    const list = await listInstalledPlugins();
    expect(list).toHaveLength(0);
  });
});

describe("getPluginInstallDir", () => {
  it("returns a path inside the plugins directory", () => {
    const dir = getPluginInstallDir("anthropics/skills");
    expect(dir).toContain("anthropics/skills");
    expect(dir).toContain(tmpDir);
  });
});
