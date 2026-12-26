import { describe, expect, it } from "vitest";
import { resolveAsyncViewState, resolveInitialPanelRoute } from "@faserf/ha-ui";
import { extractHeadscaleSnapshot, filterHeadscaleNodes } from "./views/domain-data";

describe("ha-headscale flagship panel", () => {
  it("resolves initial panel route", () => {
    expect(resolveInitialPanelRoute({ startTab: "overview" }, "")).toEqual({
      tab: "overview",
      sysTab: "config",
    });
  });

  it("extracts mesh KPIs and nodes from Home Assistant entities", () => {
    const overview = {
      entities: [
        { entity_id: "sensor.headscale_total_nodes", platform: "sensor" },
        { entity_id: "sensor.headscale_online_nodes", platform: "sensor" },
        { entity_id: "sensor.headscale_total_users", platform: "sensor" },
        { entity_id: "binary_sensor.router_connected_to_control", platform: "binary_sensor", device_id: "dev1" },
        { entity_id: "sensor.router_ip", platform: "sensor", device_id: "dev1" },
        { entity_id: "sensor.router_user", platform: "sensor", device_id: "dev1" },
        { entity_id: "binary_sensor.router_key_expiry_disabled", platform: "binary_sensor", device_id: "dev1" },
      ],
      devices: { dev1: { id: "dev1", name: "Edge Router" } },
      query: "",
      platformFilter: "all",
      expandedEntityIds: {},
    };
    const hass = {
      states: {
        "sensor.headscale_total_nodes": { entity_id: "sensor.headscale_total_nodes", state: "3", attributes: {} },
        "sensor.headscale_online_nodes": { entity_id: "sensor.headscale_online_nodes", state: "2", attributes: {} },
        "sensor.headscale_total_users": { entity_id: "sensor.headscale_total_users", state: "2", attributes: {} },
        "binary_sensor.router_connected_to_control": {
          entity_id: "binary_sensor.router_connected_to_control",
          state: "on",
          attributes: { node_id: "42", tags: ["tag:edge"] },
        },
        "sensor.router_ip": { entity_id: "sensor.router_ip", state: "198.51.100.10", attributes: {} },
        "sensor.router_user": { entity_id: "sensor.router_user", state: "infra", attributes: {} },
        "binary_sensor.router_key_expiry_disabled": {
          entity_id: "binary_sensor.router_key_expiry_disabled",
          state: "on",
          attributes: {},
        },
      },
    };

    const snap = extractHeadscaleSnapshot(hass, overview);
    expect(snap.totalNodes).toBe(3);
    expect(snap.onlineNodes).toBe(2);
    expect(snap.offlineNodes).toBe(1);
    expect(snap.totalUsers).toBe(2);
    expect(snap.keyExpiryProtectedCount).toBe(1);
    expect(snap.nodes).toHaveLength(1);
    expect(snap.nodes[0]?.id).toBe("42");
    expect(snap.nodes[0]?.name).toBe("Edge Router");
    expect(snap.sparklineOnline).toEqual([]);
    expect(filterHeadscaleNodes(snap.nodes, "edge", "protected")).toHaveLength(1);
    expect(filterHeadscaleNodes(snap.nodes, "edge", "offline")).toHaveLength(0);
  });

  it("resolves all 4 async view states", () => {
    expect(resolveAsyncViewState({ loading: true, data: [] }).status).toBe("loading");
    expect(resolveAsyncViewState({ loading: false, error: "Boom", data: [] }).status).toBe("error");
    expect(resolveAsyncViewState({ loading: false, data: [] }).status).toBe("empty");
    expect(resolveAsyncViewState({ loading: false, data: [1] }).status).toBe("data");
  });
});
