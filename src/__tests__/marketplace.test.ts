import { parsePluginRef } from "../marketplace";

describe("parsePluginRef", () => {
  it("parses a valid org/name reference", () => {
    const result = parsePluginRef("anthropics/skills");
    expect(result).toEqual({ org: "anthropics", name: "skills" });
  });

  it("parses references with hyphens", () => {
    const result = parsePluginRef("my-org/my-plugin-name");
    expect(result).toEqual({ org: "my-org", name: "my-plugin-name" });
  });

  it("throws for a reference with no slash", () => {
    expect(() => parsePluginRef("justname")).toThrow(
      'Invalid plugin reference "justname". Expected format: org/plugin-name'
    );
  });

  it("throws for a reference with empty org", () => {
    expect(() => parsePluginRef("/name")).toThrow(
      'Invalid plugin reference "/name". Expected format: org/plugin-name'
    );
  });

  it("throws for a reference with empty name", () => {
    expect(() => parsePluginRef("org/")).toThrow(
      'Invalid plugin reference "org/". Expected format: org/plugin-name'
    );
  });

  it("throws for a reference with too many slashes", () => {
    expect(() => parsePluginRef("org/sub/name")).toThrow(
      'Invalid plugin reference "org/sub/name". Expected format: org/plugin-name'
    );
  });
});
