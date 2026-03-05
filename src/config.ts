import * as path from "path";
import * as os from "os";

export const MARKETPLACE_BASE_URL =
  process.env.PLUGIN_MARKETPLACE_URL ||
  "https://marketplace.open-thing.dev/api/v1";

export const PLUGINS_DIR =
  process.env.PLUGINS_DIR || path.join(os.homedir(), ".open-thing", "plugins");

export const REGISTRY_FILE = path.join(PLUGINS_DIR, "registry.json");

export const REGISTRY_VERSION = "1";
