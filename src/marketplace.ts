import axios from "axios";
import { MarketplacePlugin, MarketplaceSearchResult, PluginManifest } from "./types";
import { MARKETPLACE_BASE_URL } from "./config";

export function parsePluginRef(ref: string): { org: string; name: string } {
  const parts = ref.split("/");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error(
      `Invalid plugin reference "${ref}". Expected format: org/plugin-name`
    );
  }
  return { org: parts[0], name: parts[1] };
}

export async function fetchPluginManifest(
  org: string,
  name: string,
  version?: string
): Promise<{ manifest: PluginManifest; tarballUrl: string }> {
  const versionSegment = version ? `/${version}` : "/latest";
  const url = `${MARKETPLACE_BASE_URL}/plugins/${org}/${name}${versionSegment}`;

  const response = await axios.get<{ manifest: PluginManifest; tarballUrl: string }>(url);
  return response.data;
}

export async function searchMarketplace(
  query: string,
  limit = 10
): Promise<MarketplaceSearchResult> {
  const url = `${MARKETPLACE_BASE_URL}/search`;
  const response = await axios.get<MarketplaceSearchResult>(url, {
    params: { q: query, limit },
  });
  return response.data;
}

export async function fetchMarketplacePlugin(
  org: string,
  name: string
): Promise<MarketplacePlugin> {
  const url = `${MARKETPLACE_BASE_URL}/plugins/${org}/${name}`;
  const response = await axios.get<MarketplacePlugin>(url);
  return response.data;
}
