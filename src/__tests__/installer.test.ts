import * as fs from "fs-extra";
import * as path from "path";
import * as os from "os";

const tmpDir = path.join(os.tmpdir(), `plugin-installer-test-${Date.now()}`);
jest.mock("../config", () => ({
  MARKETPLACE_BASE_URL: "https://example.com/api/v1",
  PLUGINS_DIR: tmpDir,
  REGISTRY_FILE: path.join(tmpDir, "registry.json"),
  REGISTRY_VERSION: "1",
}));

// Mock marketplace to avoid real HTTP calls
jest.mock("../marketplace", () => ({
  parsePluginRef: jest.requireActual("../marketplace").parsePluginRef,
  fetchPluginManifest: jest.fn(),
}));

// Mock axios to avoid real HTTP calls during download
jest.mock("axios");

import { installFromLocal, uninstallPlugin } from "../installer";
import { getInstalledPlugin } from "../registry";
import { PluginManifest } from "../types";

const validManifest: PluginManifest = {
  name: "my-plugin",
  version: "2.0.0",
  description: "A local test plugin",
  author: "Dev",
  main: "index.js",
};

let localPluginDir: string;

beforeEach(async () => {
  await fs.remove(tmpDir);
  await fs.ensureDir(tmpDir);

  // Create a minimal local plugin directory
  localPluginDir = path.join(tmpDir, "source-plugin");
  await fs.ensureDir(localPluginDir);
  await fs.writeJson(path.join(localPluginDir, "plugin.json"), validManifest);
  await fs.writeFile(path.join(localPluginDir, "index.js"), "module.exports = {};");
});

afterAll(async () => {
  await fs.remove(tmpDir);
});

describe("installFromLocal", () => {
  it("installs a plugin from a valid local directory", async () => {
    const installed = await installFromLocal(localPluginDir);
    expect(installed.name).toBe("local/my-plugin");
    expect(installed.version).toBe("2.0.0");
    expect(installed.source).toBe("local");

    const found = await getInstalledPlugin("local/my-plugin");
    expect(found).toBeDefined();
    expect(found?.version).toBe("2.0.0");
  });

  it("throws if the directory does not exist", async () => {
    await expect(
      installFromLocal("/this/path/does/not/exist")
    ).rejects.toThrow("Local path does not exist");
  });

  it("throws if plugin.json is missing", async () => {
    const emptyDir = path.join(tmpDir, "empty-plugin");
    await fs.ensureDir(emptyDir);

    await expect(installFromLocal(emptyDir)).rejects.toThrow(
      "No plugin.json found"
    );
  });

  it("throws if plugin.json is missing required fields", async () => {
    const badDir = path.join(tmpDir, "bad-plugin");
    await fs.ensureDir(badDir);
    await fs.writeJson(path.join(badDir, "plugin.json"), { name: "incomplete" });

    await expect(installFromLocal(badDir)).rejects.toThrow(
      'plugin.json is missing required field: "version"'
    );
  });

  it("throws if plugin name contains invalid characters", async () => {
    const badDir = path.join(tmpDir, "bad-name-plugin");
    await fs.ensureDir(badDir);
    await fs.writeJson(path.join(badDir, "plugin.json"), {
      ...validManifest,
      name: "My Invalid Plugin!",
    });

    await expect(installFromLocal(badDir)).rejects.toThrow(
      'plugin.json "name" must only contain'
    );
  });

  it("throws when already installed without --force", async () => {
    await installFromLocal(localPluginDir);
    await expect(installFromLocal(localPluginDir)).rejects.toThrow(
      "already installed"
    );
  });

  it("reinstalls when --force is used", async () => {
    await installFromLocal(localPluginDir);
    const reinstalled = await installFromLocal(localPluginDir, { force: true });
    expect(reinstalled.name).toBe("local/my-plugin");
  });
});

describe("uninstallPlugin", () => {
  it("removes an installed plugin", async () => {
    await installFromLocal(localPluginDir);
    await uninstallPlugin("local/my-plugin");

    const found = await getInstalledPlugin("local/my-plugin");
    expect(found).toBeUndefined();
  });

  it("throws when trying to uninstall a non-existent plugin", async () => {
    await expect(uninstallPlugin("org/does-not-exist")).rejects.toThrow(
      "is not installed"
    );
  });
});
