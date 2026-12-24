import { html, nothing, type TemplateResult } from "lit";
import {
  type AutoOverviewCallbacks,
  type AutoOverviewState,
  fmtNumber,
  fmtPercent,
  type HaRepoMeta,
  type OverviewHassApi,
  renderBentoKpiCard,
  renderConnectionPulse,
} from "@faserf/ha-ui";
import { extractHeadscaleSnapshot } from "./domain-data";

/**
 * Headscale Flagship Overview slot — rendered by HaPanelBase above
 * the automatic device & entity explorer (do not call renderAutoOverview here).
 */
export function renderHomeView(
  hass: OverviewHassApi | undefined,
  meta: HaRepoMeta,
  state: AutoOverviewState,
  _callbacks: AutoOverviewCallbacks,
): TemplateResult | typeof nothing {
  if (state.entities.length === 0) return nothing;
  const snap = extractHeadscaleSnapshot(hass, state);
  return html`
    <section class="fp-root fp-overview-slot" aria-label="Headscale mesh summary">
      <div class="fp-surface-card">
        <div class="fp-card-header">
          <div>
            <h2 class="fp-section-title">Mesh Control Plane</h2>
            <p class="fp-muted fp-subtitle">
              Live node connectivity, users, and key-expiry protection across ${meta.name}.
            </p>
          </div>
          ${renderConnectionPulse(
            snap.serverOnline,
            snap.serverOnline ? "Control Online" : "Control Offline",
          )}
        </div>
        <div class="fp-kpi-grid">
          ${renderBentoKpiCard({
            label: "Total Nodes",
            value: fmtNumber(snap.totalNodes),
            sub: `${fmtNumber(snap.totalUsers)} users`,
            sparkline: snap.sparklineOnline,
          })}
          ${renderBentoKpiCard({
            label: "Online Peers",
            value: fmtNumber(snap.onlineNodes),
            delta: fmtPercent(snap.onlineRatePct / 100),
            deltaTone: snap.onlineRatePct >= 80 ? "pos" : snap.onlineRatePct >= 50 ? "warn" : "neg",
            sub: `${fmtNumber(snap.offlineNodes)} offline`,
          })}
          ${renderBentoKpiCard({
            label: "Key Protected",
            value: fmtNumber(snap.keyExpiryProtectedCount),
            sub: "expiry disabled",
            deltaTone: "accent",
          })}
          ${renderBentoKpiCard({
            label: "Entities Healthy",
            value: fmtNumber(snap.availableCount),
            sub: `${fmtNumber(snap.unavailableCount)} unavailable`,
            deltaTone: snap.unavailableCount === 0 ? "pos" : "warn",
          })}
        </div>
      </div>
    </section>
  `;
}
