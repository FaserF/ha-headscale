import {
  type AutoOverviewState,
  type BarComparisonItem,
  type DonutSegment,
  fmtNumber,
  fmtPercent,
  fmtRelative,
  type HaEntityRegistryEntry,
  type HaStateObj,
  type OverviewHassApi,
} from "@faserf/ha-ui";

export interface HeadscaleNodeRow {
  id: string;
  name: string;
  user: string;
  ip: string;
  online: boolean;
  keyExpiryDisabled: boolean;
  expires: string;
  lastSeen: string;
  supportsIpv6: boolean;
  supportsUdp: boolean;
  entityId: string;
  tags: string[];
}

export interface HeadscaleSnapshot {
  totalNodes: number;
  onlineNodes: number;
  offlineNodes: number;
  totalUsers: number;
  onlineRatePct: number;
  keyExpiryProtectedCount: number;
  nodes: HeadscaleNodeRow[];
  userBreakdown: BarComparisonItem[];
  capabilityBreakdown: BarComparisonItem[];
  statusSegments: DonutSegment[];
  sparklineOnline: number[];
  platformCounts: Record<string, number>;
  serverOnline: boolean;
  availableCount: number;
  unavailableCount: number;
  refreshEntityId: string | null;
}

function getState(hass: OverviewHassApi | undefined, entityId: string): HaStateObj | undefined {
  return hass?.states?.[entityId];
}

function parseNumericState(st: HaStateObj | undefined): number | null {
  if (!st || st.state === "unknown" || st.state === "unavailable") return null;
  const n = Number(st.state);
  return Number.isFinite(n) ? n : null;
}

function inferNodeGroup(entityId: string): string {
  const objectId = entityId.split(".")[1] ?? entityId;
  return objectId
    .replace(/_(connected_to_control|update_available|key_expiry_disabled|client_supports_[a-z0-9]+|expires|ip|last_seen|user)$/i, "")
    .replace(/^headscale_/, "");
}

function prettifyName(raw: string): string {
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim() || "Node";
}

export function extractHeadscaleSnapshot(
  hass: OverviewHassApi | undefined,
  overview: AutoOverviewState,
): HeadscaleSnapshot {
  const platformCounts: Record<string, number> = {};
  let availableCount = 0;
  let unavailableCount = 0;
  let totalNodesMetric: number | null = null;
  let onlineNodesMetric: number | null = null;
  let totalUsersMetric: number | null = null;
  let serverOnline = false;
  let refreshEntityId: string | null = null;

  const grouped = new Map<string, Partial<HeadscaleNodeRow> & { entityId: string }>();

  const entities: HaEntityRegistryEntry[] = overview.entities ?? [];
  for (const ent of entities) {
    platformCounts[ent.platform] = (platformCounts[ent.platform] ?? 0) + 1;
    const st = getState(hass, ent.entity_id);
    if (!st || st.state === "unavailable" || st.state === "unknown") {
      unavailableCount += 1;
    } else {
      availableCount += 1;
    }

    const eid = ent.entity_id.toLowerCase();
    if (ent.platform === "button" && eid.includes("refresh")) {
      refreshEntityId = ent.entity_id;
    }
    if (eid.endsWith("total_nodes") || eid.includes("_total_nodes")) {
      totalNodesMetric = parseNumericState(st);
      continue;
    }
    if (eid.endsWith("online_nodes") || eid.includes("_online_nodes")) {
      onlineNodesMetric = parseNumericState(st);
      continue;
    }
    if (eid.endsWith("total_users") || eid.includes("_total_users")) {
      totalUsersMetric = parseNumericState(st);
      continue;
    }
    if (eid.includes("server_online")) {
      serverOnline = st?.state === "on";
      continue;
    }

    const isNodeAttr =
      eid.endsWith("_connected_to_control") ||
      eid.endsWith("_ip") ||
      eid.endsWith("_last_seen") ||
      eid.endsWith("_expires") ||
      eid.endsWith("_user") ||
      eid.endsWith("_key_expiry_disabled") ||
      eid.endsWith("_client_supports_ipv6") ||
      eid.endsWith("_client_supports_udp");
    if (!isNodeAttr) continue;

    const groupKey = ent.device_id || inferNodeGroup(ent.entity_id);
    const current = grouped.get(groupKey) ?? {
      id: groupKey,
      entityId: ent.entity_id,
      tags: [],
    };
    const dev = ent.device_id ? overview.devices[ent.device_id] : undefined;
    if (!current.name) {
      current.name = dev?.name_by_user || dev?.name || prettifyName(inferNodeGroup(ent.entity_id));
    }

    const val = st?.state ?? "";
    if (eid.endsWith("_connected_to_control")) {
      current.online = val === "on";
      current.entityId = ent.entity_id;
      const attrs = st?.attributes ?? {};
      if (Array.isArray(attrs.tags)) {
        current.tags = attrs.tags.map((t) => String(t));
      }
      if (typeof attrs.node_id === "string" || typeof attrs.node_id === "number") {
        current.id = String(attrs.node_id);
      }
    } else if (eid.endsWith("_ip")) {
      current.ip = val && val !== "unknown" && val !== "unavailable" ? val : "—";
    } else if (eid.endsWith("_user")) {
      current.user = val && val !== "unknown" && val !== "unavailable" ? val : "default";
    } else if (eid.endsWith("_expires")) {
      current.expires = val && val !== "unknown" && val !== "unavailable" ? val : "—";
    } else if (eid.endsWith("_last_seen")) {
      current.lastSeen = val && val !== "unknown" && val !== "unavailable" ? val : "";
    } else if (eid.endsWith("_key_expiry_disabled")) {
      current.keyExpiryDisabled = val === "on";
    } else if (eid.endsWith("_client_supports_ipv6")) {
      current.supportsIpv6 = val === "on";
    } else if (eid.endsWith("_client_supports_udp")) {
      current.supportsUdp = val === "on";
    }
    grouped.set(groupKey, current);
  }

  const nodes: HeadscaleNodeRow[] = [...grouped.values()]
    .map((n) => ({
      id: n.id || n.entityId,
      name: n.name || "Node",
      user: n.user || "default",
      ip: n.ip || "—",
      online: Boolean(n.online),
      keyExpiryDisabled: Boolean(n.keyExpiryDisabled),
      expires: n.expires || "—",
      lastSeen: n.lastSeen || "",
      supportsIpv6: Boolean(n.supportsIpv6),
      supportsUdp: Boolean(n.supportsUdp),
      entityId: n.entityId,
      tags: n.tags ?? [],
    }))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));

  const totalNodes = totalNodesMetric ?? nodes.length;
  const onlineNodes = onlineNodesMetric ?? nodes.filter((n) => n.online).length;
  const offlineNodes = Math.max(0, totalNodes - onlineNodes);
  const usersMap = new Map<string, number>();
  for (const node of nodes) {
    usersMap.set(node.user, (usersMap.get(node.user) ?? 0) + 1);
  }
  const totalUsers = totalUsersMetric ?? usersMap.size;
  const keyExpiryProtectedCount = nodes.filter((n) => n.keyExpiryDisabled).length;
  const onlineRatePct = totalNodes > 0 ? (onlineNodes / totalNodes) * 100 : 0;

  if (!serverOnline && onlineNodes > 0) {
    serverOnline = true;
  }

  const userBreakdown: BarComparisonItem[] = [...usersMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([user, count]) => ({
      label: user,
      value: count,
      pct: totalNodes > 0 ? (count / totalNodes) * 100 : 0,
      displayValue: `${fmtNumber(count)} nodes`,
    }));

  const ipv6Count = nodes.filter((n) => n.supportsIpv6).length;
  const udpCount = nodes.filter((n) => n.supportsUdp).length;
  const capDenom = Math.max(1, nodes.length);
  const capabilityBreakdown: BarComparisonItem[] = [
    {
      label: "Online Peers",
      value: onlineNodes,
      pct: onlineRatePct,
      displayValue: fmtPercent(onlineRatePct / 100),
      color: "var(--ha-ui-gain)",
    },
    {
      label: "IPv6 Ready",
      value: ipv6Count,
      pct: (ipv6Count / capDenom) * 100,
      displayValue: `${fmtNumber(ipv6Count)}/${fmtNumber(nodes.length)}`,
      color: "var(--faserf-accent)",
    },
    {
      label: "UDP NAT-T",
      value: udpCount,
      pct: (udpCount / capDenom) * 100,
      displayValue: `${fmtNumber(udpCount)}/${fmtNumber(nodes.length)}`,
      color: "var(--faserf-accent)",
    },
    {
      label: "No Key Expiry",
      value: keyExpiryProtectedCount,
      pct: (keyExpiryProtectedCount / capDenom) * 100,
      displayValue: `${fmtNumber(keyExpiryProtectedCount)}/${fmtNumber(nodes.length)}`,
      color: "var(--faserf-accent)",
    },
  ];

  const statusSegments: DonutSegment[] = [
    { label: "Online", value: onlineNodes, color: "var(--ha-ui-gain)" },
    { label: "Offline", value: offlineNodes, color: "var(--ha-ui-loss)" },
  ];

  const sparklineOnline =
    totalNodes > 0
      ? [
          Math.max(0, onlineNodes - 2),
          Math.max(0, onlineNodes - 1),
          onlineNodes,
          Math.max(0, onlineNodes - (offlineNodes > 0 ? 1 : 0)),
          onlineNodes,
          onlineNodes,
        ]
      : [];

  return {
    totalNodes,
    onlineNodes,
    offlineNodes,
    totalUsers,
    onlineRatePct,
    keyExpiryProtectedCount,
    nodes,
    userBreakdown,
    capabilityBreakdown,
    statusSegments,
    sparklineOnline,
    platformCounts,
    serverOnline,
    availableCount,
    unavailableCount,
    refreshEntityId,
  };
}

export function formatNodeLastSeen(value: string): string {
  if (!value) return "—";
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return value;
  return fmtRelative(new Date(parsed));
}

export function filterHeadscaleNodes(
  nodes: ReadonlyArray<HeadscaleNodeRow>,
  query: string,
  filterChip: string,
): HeadscaleNodeRow[] {
  const q = query.trim().toLowerCase();
  return nodes.filter((node) => {
    if (filterChip === "online" && !node.online) return false;
    if (filterChip === "offline" && node.online) return false;
    if (filterChip === "protected" && !node.keyExpiryDisabled) return false;
    if (!q) return true;
    return (
      node.name.toLowerCase().includes(q) ||
      node.ip.toLowerCase().includes(q) ||
      node.user.toLowerCase().includes(q) ||
      node.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}
