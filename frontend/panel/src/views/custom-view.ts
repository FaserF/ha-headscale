import { html, nothing, type TemplateResult } from "lit";
import {
  type AutoOverviewState,
  fmtNumber,
  fmtPercent,
  type HaRepoMeta,
  type OverviewHassApi,
  renderAsyncView,
  renderBarComparison,
  renderBentoKpiCard,
  renderConnectionPulse,
  renderDataTableOrCards,
  renderDonutChartSvg,
  renderHeroCard,
  renderSearchFilterBar,
  renderStatusPill,
} from "@faserf/ha-ui";
import {
  extractHeadscaleSnapshot,
  filterHeadscaleNodes,
  formatNodeLastSeen,
  type HeadscaleNodeRow,
} from "./domain-data";

export interface HeadscaleCustomViewCallbacks {
  query: string;
  activeChip: string;
  busyAction: string;
  actionFeedback: { tone: "ok" | "err"; message: string } | null;
  onQueryChange: (q: string) => void;
  onChipChange: (chip: string) => void;
  onReload: () => void;
  onCallService: (key: string, domain: string, service: string, data?: Record<string, unknown>) => void;
}

/**
 * Headscale Flagship Subpage — live mesh topology KPIs, status analytics,
 * searchable peer table, and direct node management actions.
 */
export function renderCustomView(
  meta: HaRepoMeta,
  hass: OverviewHassApi | undefined,
  overview: AutoOverviewState,
  cb: HeadscaleCustomViewCallbacks,
): TemplateResult {
  const snap = extractHeadscaleSnapshot(hass, overview);
  const filteredNodes = filterHeadscaleNodes(snap.nodes, cb.query, cb.activeChip);

  const heroActions = html`
    <div class="fp-actions-row">
      ${renderConnectionPulse(snap.serverOnline, snap.serverOnline ? "Connected" : "Offline")}
      <button
        type="button"
        class="fp-btn fp-btn-primary fp-btn-sm"
        ?disabled=${cb.busyAction === "refresh"}
        aria-busy=${cb.busyAction === "refresh" ? "true" : "false"}
        @click=${() => {
          if (snap.refreshEntityId) {
            cb.onCallService("refresh", "button", "press", { entity_id: snap.refreshEntityId });
          } else {
            cb.onReload();
          }
        }}
      >
        ${cb.busyAction === "refresh" ? "Syncing…" : "Sync Mesh"}
      </button>
    </div>
  `;

  return html`
    <div class="ha-tab-enter fp-root">
      ${renderHeroCard({
        eyebrow: `${meta.domain} mesh`,
        value: `${fmtNumber(snap.onlineNodes)} / ${fmtNumber(snap.totalNodes)} Online`,
        subtitle: `Headscale coordination plane • ${fmtNumber(snap.totalUsers)} users • ${fmtPercent(snap.onlineRatePct / 100)} reachable`,
        badge: renderStatusPill(`v${meta.version}`, "accent"),
        actions: heroActions,
      })}

      ${cb.actionFeedback
        ? html`
            <div
              class="fp-banner ${cb.actionFeedback.tone === "ok" ? "fp-banner-ok" : "fp-banner-err"}"
              role=${cb.actionFeedback.tone === "err" ? "alert" : "status"}
              aria-live=${cb.actionFeedback.tone === "err" ? "assertive" : "polite"}
            >
              <span>${cb.actionFeedback.message}</span>
            </div>
          `
        : nothing}

      ${renderAsyncView(
        {
          loading: overview.loading && overview.entities.length === 0,
          error: overview.error,
          data: overview.entities,
          emptyHeading: "No Headscale nodes discovered yet",
          emptyDescription: "Verify the Headscale integration connection and press Sync Mesh to load peers.",
          emptyActionLabel: "Retry",
        },
        {
          skeletonCount: 4,
          skeletonHeight: "3.25rem",
          onRetry: cb.onReload,
          onEmptyAction: cb.onReload,
          renderData: () => html`
            <div class="fp-kpi-grid">
              ${renderBentoKpiCard({
                label: "Mesh Nodes",
                value: fmtNumber(snap.totalNodes),
                sub: `${fmtNumber(snap.onlineNodes)} active`,
                sparkline: snap.sparklineOnline,
              })}
              ${renderBentoKpiCard({
                label: "Availability",
                value: fmtPercent(snap.onlineRatePct / 100),
                delta: snap.offlineNodes > 0 ? `${fmtNumber(snap.offlineNodes)} down` : "All up",
                deltaTone: snap.offlineNodes === 0 ? "pos" : "warn",
              })}
              ${renderBentoKpiCard({
                label: "Users",
                value: fmtNumber(snap.totalUsers),
                sub: "registered namespaces",
              })}
              ${renderBentoKpiCard({
                label: "Expiry Disabled",
                value: fmtNumber(snap.keyExpiryProtectedCount),
                sub: "persistent keys",
              })}
            </div>

            <div class="fp-analytics-grid">
              <div class="fp-surface-card">
                <h3 class="fp-section-title">Node Reachability</h3>
                ${renderDonutChartSvg(snap.statusSegments, {
                  centerLabel: "Online",
                  centerValue: fmtPercent(snap.onlineRatePct / 100),
                  size: 168,
                  formatValue: (v) => fmtNumber(v),
                  emptyHeading: "No node status data",
                })}
              </div>
              <div class="fp-surface-card">
                <h3 class="fp-section-title">Mesh Capabilities &amp; Coverage</h3>
                ${renderBarComparison(snap.capabilityBreakdown, {
                  emptyHeading: "No capability telemetry yet",
                })}
              </div>
            </div>

            ${snap.userBreakdown.length > 0
              ? html`
                  <div class="fp-surface-card">
                    <h3 class="fp-section-title">Nodes by User</h3>
                    ${renderBarComparison(snap.userBreakdown, {
                      maxItems: 6,
                      emptyHeading: "No user distribution available",
                    })}
                  </div>
                `
              : nothing}

            <div class="fp-surface-card">
              <div class="fp-card-header">
                <h3 class="fp-section-title">Peer Directory</h3>
                <span class="fp-muted fp-num">${fmtNumber(filteredNodes.length)} of ${fmtNumber(snap.nodes.length)} shown</span>
              </div>
              ${renderSearchFilterBar({
                query: cb.query,
                placeholder: "Filter by node, IP, user, or tag…",
                onQueryChange: cb.onQueryChange,
                activeChip: cb.activeChip,
                onChipChange: cb.onChipChange,
                chips: [
                  { id: "all", label: "All", count: snap.nodes.length },
                  { id: "online", label: "Online", count: snap.onlineNodes },
                  { id: "offline", label: "Offline", count: snap.offlineNodes },
                  { id: "protected", label: "No Expiry", count: snap.keyExpiryProtectedCount },
                ],
              })}

              ${filteredNodes.length === 0
                ? html`<faserf-empty-state heading="No matching nodes" description="Try clearing the search query or switching filter chips."></faserf-empty-state>`
                : renderDataTableOrCards<HeadscaleNodeRow>(
                    filteredNodes,
                    [
                      {
                        key: "name",
                        label: "Node",
                        render: (row) => html`
                          <div>
                            <strong>${row.name}</strong>
                            <div class="fp-muted fp-mono">${row.ip}</div>
                          </div>
                        `,
                      },
                      {
                        key: "user",
                        label: "User",
                        render: (row) => html`<span>${row.user}</span>`,
                      },
                      {
                        key: "status",
                        label: "Status",
                        render: (row) => renderStatusPill(row.online ? "Online" : "Offline", row.online ? "pos" : "neg"),
                      },
                      {
                        key: "lastSeen",
                        label: "Last Seen",
                        render: (row) => html`<span class="fp-num">${formatNodeLastSeen(row.lastSeen)}</span>`,
                      },
                      {
                        key: "action",
                        label: "Action",
                        render: (row) => html`
                          <button
                            type="button"
                            class="fp-btn fp-btn-danger fp-btn-sm"
                            aria-label=${`Expire key for ${row.name}`}
                            aria-busy=${cb.busyAction === `expire:${row.id}` ? "true" : "false"}
                            ?disabled=${cb.busyAction === `expire:${row.id}`}
                            @click=${() =>
                              cb.onCallService(`expire:${row.id}`, "headscale", "expire_node", {
                                node_id: row.id,
                              })}
                          >
                            ${cb.busyAction === `expire:${row.id}` ? "Expiring…" : "Expire"}
                          </button>
                        `,
                      },
                    ],
                    (row) => html`
                      <div class="fp-mobile-card">
                        <div class="fp-mobile-row">
                          <strong>${row.name}</strong>
                          ${renderStatusPill(row.online ? "Online" : "Offline", row.online ? "pos" : "neg")}
                        </div>
                        <div class="fp-mobile-row fp-muted">
                          <span class="fp-mono">${row.ip}</span>
                          <span>${row.user}</span>
                        </div>
                        <div class="fp-mobile-row">
                          <span class="fp-muted fp-num">${formatNodeLastSeen(row.lastSeen)}</span>
                          <button
                            type="button"
                            class="fp-btn fp-btn-danger fp-btn-sm"
                            aria-label=${`Expire key for ${row.name}`}
                            aria-busy=${cb.busyAction === `expire:${row.id}` ? "true" : "false"}
                            ?disabled=${cb.busyAction === `expire:${row.id}`}
                            @click=${() =>
                              cb.onCallService(`expire:${row.id}`, "headscale", "expire_node", {
                                node_id: row.id,
                              })}
                          >
                            ${cb.busyAction === `expire:${row.id}` ? "Expiring…" : "Expire"}
                          </button>
                        </div>
                      </div>
                    `,
                  )}
            </div>

            <div class="fp-surface-card">
              <h3 class="fp-section-title">Entity Diagnostics</h3>
              <div class="fp-kv-grid">
                <div class="fp-kv-item">
                  <span class="fp-kv-label">Registered Entities</span>
                  <span class="fp-kv-value">${fmtNumber(overview.entities.length)}</span>
                </div>
                <div class="fp-kv-item">
                  <span class="fp-kv-label">Healthy</span>
                  <span class="fp-kv-value">${fmtNumber(snap.availableCount)}</span>
                </div>
                <div class="fp-kv-item">
                  <span class="fp-kv-label">Unavailable</span>
                  <span class="fp-kv-value">${fmtNumber(snap.unavailableCount)}</span>
                </div>
                <div class="fp-kv-item">
                  <span class="fp-kv-label">Platforms</span>
                  <span class="fp-kv-value">${fmtNumber(Object.keys(snap.platformCounts).length)}</span>
                </div>
              </div>
            </div>
          `,
        },
      )}
    </div>
  `;
}
