<!-- readme:header-start -->
<!-- ha-marketplace:exclude-start -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=03a9f4&height=200&section=header&text=Headscale&fontSize=44&fontColor=ffffff&fontAlignY=40&desc=Home%20Assistant%20integration%20for%20Headscale%20and%20Tailscale%20mesh%20VPN%20control%20planes.&descAlignY=68&descSize=18" alt="Headscale Banner" width="100%">
</p>
<!-- ha-marketplace:exclude-end -->

# Headscale

<!-- ha-marketplace:exclude-start -->
[![CI](https://github.com/FaserF/ha-headscale/actions/workflows/ci.yml/badge.svg)](https://github.com/FaserF/ha-headscale/actions/workflows/ci.yml)
[![Downloads (Current release)](https://img.shields.io/github/downloads/FaserF/ha-headscale/latest/headscale.zip?label=Downloads%20(Current%20release)&style=flat-square)](https://github.com/FaserF/ha-headscale/releases)
[![GitHub Release](https://img.shields.io/github/v/release/FaserF/ha-headscale?style=flat-square)](https://github.com/FaserF/ha-headscale/releases)
[![License](https://img.shields.io/github/license/FaserF/ha-headscale.svg?style=flat-square)](LICENSE)
[![Home Assistant Marketplace (fka HACS)](https://img.shields.io/badge/HA-Marketplace-blue.svg?style=flat-square)](https://my.home-assistant.io/redirect/marketplace_repository/?repository=FaserF/ha-headscale&category=integration)
[![Add to Home Assistant](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=headscale)
[![Documentation](https://img.shields.io/badge/docs-Astro_Starlight-blue.svg?style=flat-square)](https://faserf.github.io/ha-headscale/)
<!-- ha-marketplace:exclude-end -->

Home Assistant integration for Headscale and Tailscale mesh VPN control planes.

## 🧭 Quick Links

| | | | |
| :--- | :--- | :--- | :--- |
| [📖 Docs](https://faserf.github.io/ha-headscale/) | [✨ Features](#-features) | [📦 Installation](#-installation) | [🐛 Issues](https://github.com/FaserF/ha-headscale/issues) |
| [🏠 All HA Projects](https://fabiseitz.de/ha) | [🤝 Contributing](#-contributing) | [❤️ Support](#-support-this-project) | [📄 License](#-license) |
<!-- readme:header-end -->

<!-- readme:docs-start -->
## 📖 Website, Live Demo & Documentation

> Explore the website & interactive documentation at **[https://faserf.github.io/ha-headscale/](https://faserf.github.io/ha-headscale/)** — featuring full-text search, dark/light mode, configuration guides, and FAQ.

[🛡️ Security](https://faserf.github.io/ha-headscale/security/)
<!-- readme:docs-end -->

<!-- readme:auto-start -->

## 🏗️ Architecture Overview

Home Assistant integration for Headscale and Tailscale mesh VPN control planes. (`v0.1.1-dev0`)

- **Type:** `ha-integration`
- **Repository:** `https://github.com/FaserF/ha-headscale`
- **HA Domain:** `headscale` (`cloud_polling`)
- **Detected CLI Flags:** 3 option(s)

## 📋 Prerequisites

- Home Assistant `2025.1.0+`
- HACS / Home Assistant Marketplace (recommended) or manual copy

## 🚀 Quickstart

1. Install via **Home Assistant Marketplace (fka HACS)** or copy `custom_components/headscale` into your HA `/config/custom_components/`.
2. Restart Home Assistant.
3. Go to **Settings → Devices & Services → Add Integration** and select **Headscale**.

## ⚙️ Configuration

| Key | Scope | Type | Description |
| :--- | :--- | :--- | :--- |
| `url` | `config:headscale` | `string/auto` | Server URL |
| `api_key` | `config:headscale` | `string/auto` | API Key |
| `verify_ssl` | `config:headscale, options:init` | `string/auto` | Verify SSL Certificate |
| `tailnet` | `config:tailscale` | `string/auto` | Tailnet (e.g. example.com) |
| `oauth_client_id` | `config:tailscale` | `string/auto` | OAuth Client ID |
| `oauth_client_secret` | `config:tailscale` | `string/auto` | OAuth Client Secret |
| `privacy_accepted` | `config:privacy` | `string/auto` | I understand and accept this data processing |
| `sentinel_issues_opt_in` | `config:privacy` | `string/auto` | Optional: Share redacted error & diagnostic reports via HA Sentinel |
| `sentinel_analytics_opt_in` | `config:privacy` | `string/auto` | Optional: Share anonymous usage counters via HA Sentinel |

## 🔌 Services & Endpoints

**Home Assistant Services:** `headscale.create_preauthkey`, `headscale.create_user`, `headscale.delete_node`, `headscale.expire_node`, `headscale.expire_preauthkey`, `headscale.rename_node`, `headscale.rename_user`, `headscale.set_approved_routes`, `headscale.set_node_tags`

## 🔗 Automatic FaserF Ecosystem Connectors

| Connector | Protocol | Integration |
| :--- | :--- | :--- |
| **Home Assistant Supervisor / Core** | `native` | Standardized `faserf-ha-templates` / `faserf-addon-sdk` lifecycle & repairs |

## 🛠️ Troubleshooting

- `cannot_connect`: Failed to connect to server.
- `invalid_auth`: Invalid authentication credentials.
- `invalid_url`: Invalid URL format.
- `no_results`: No matching results found. Please adjust your search.
- `privacy_required`: Please confirm the data processing notice to continue.
- `timeout`: Connection timed out. Please try again.
- `unknown`: Unexpected error occurred.

<!-- readme:auto-end -->

<!-- readme:install-start -->
<!-- ha-marketplace:exclude-start -->
## 📦 Installation

### Home Assistant Marketplace (fka HACS) (Recommended)

1. Open **Home Assistant Marketplace** (or **HACS**) in Home Assistant.
2. Search for **ha-headscale** (or add `https://github.com/FaserF/ha-headscale` as a custom repository).
3. Download the integration and restart Home Assistant.
4. Add the integration via **Settings → Devices & Services → Add Integration** (`headscale`).

> 💡 **Browse all FaserF Home Assistant integrations & add-ons:** [https://fabiseitz.de/ha](https://fabiseitz.de/ha)

<!-- ha-marketplace:exclude-end -->
<!-- readme:install-end -->

<!-- readme:support-start -->
## ❤️ Support This Project

> I maintain this project in my **free time** — bug hunting, new features, and testing on real hardware. Every donation helps keep open-source projects independent and 100% free.

<div align="center">

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor%20on-GitHub-%23EA4AAA?style=for-the-badge&logo=github-sponsors&logoColor=white)](https://github.com/sponsors/FaserF)&nbsp;&nbsp;
[![PayPal](https://img.shields.io/badge/Donate%20via-PayPal-%2300457C?style=for-the-badge&logo=paypal&logoColor=white)](https://paypal.me/FaserF)

</div>

More sponsorship options: [https://github.com/sponsors/FaserF](https://github.com/sponsors/FaserF)
<!-- readme:support-end -->

<!-- readme:footer-start -->
## 🤖 Autonomous Agent Commands

Interact with `faserf-hermes-agent[bot]` in issues and pull requests:

- `@faserf-hermes-agent review` — Request an on-demand automated code review.
- `@faserf-hermes-agent resolve` — Request autonomous investigation and bugfix PR generation.
- `@faserf-hermes-agent help` — Display supported commands and capabilities.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome via the [issues page](https://github.com/FaserF/ha-headscale/issues).

## 📄 License

Distributed under the [MIT License](LICENSE).
<!-- readme:footer-end -->
