"""Regression tests for translation parity, diagnostics redaction, and config flow."""

from __future__ import annotations

import json
import types
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

INTEGRATION_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "headscale"


def _leaf_keys(data: object, prefix: str = "") -> set[str]:
    out: set[str] = set()
    if isinstance(data, dict):
        for key, value in data.items():
            out |= _leaf_keys(value, f"{prefix}.{key}" if prefix else key)
    else:
        out.add(prefix)
    return out


def test_translation_and_data_description_parity() -> None:
    """Ensure strings.json, en.json, and de.json have 100% key and data_description parity."""
    strings = json.loads((INTEGRATION_DIR / "strings.json").read_text(encoding="utf-8"))
    en = json.loads(
        (INTEGRATION_DIR / "translations" / "en.json").read_text(encoding="utf-8")
    )
    de = json.loads(
        (INTEGRATION_DIR / "translations" / "de.json").read_text(encoding="utf-8")
    )

    assert strings == en
    assert _leaf_keys(strings) == _leaf_keys(de)

    for section in ("config", "options"):
        for step_name, step_val in strings.get(section, {}).get("step", {}).items():
            data_keys = set(step_val.get("data", {}).keys())
            en_desc = set(step_val.get("data_description", {}).keys())
            de_step = de.get(section, {}).get("step", {}).get(step_name, {})
            de_desc = set(de_step.get("data_description", {}).keys())
            assert data_keys <= en_desc, f"Missing EN data_description in {section}.{step_name}"
            assert data_keys <= de_desc, f"Missing DE data_description in {section}.{step_name}"


async def test_diagnostics_handles_none_data_and_redacts_secrets() -> None:
    """Ensure diagnostics succeeds when coordinator.data is None and redacts sensitive fields."""
    from custom_components.headscale.diagnostics import (
        TO_REDACT,
        async_get_config_entry_diagnostics,
    )

    for key in (
        "api_key",
        "oauth_client_id",
        "oauth_client_secret",
        "github_token",
        "token",
        "secret",
        "password",
        "authorization",
        "machine_key",
        "node_key",
        "disco_key",
    ):
        assert key in TO_REDACT

    entry = MagicMock()
    entry.runtime_data.mode = "headscale"
    entry.runtime_data.data = None
    entry.as_dict.return_value = {
        "data": {
            "url": "https://vpn.example.com",
            "api_key": "super-secret-key",
            "oauth_client_secret": "super-secret-oauth",
        }
    }

    result = await async_get_config_entry_diagnostics(MagicMock(), entry)
    assert result["nodes"] == {}
    assert result["users"] == []
    assert result["entry"]["data"]["api_key"] == "**REDACTED**"
    assert result["entry"]["data"]["oauth_client_secret"] == "**REDACTED**"


def test_config_flow_has_reconfigure_and_url_validation() -> None:
    """Verify HeadscaleConfigFlow exposes async_step_reconfigure and URL validation."""
    from custom_components.headscale.config_flow import (
        HeadscaleConfigFlow,
        _is_valid_http_url,
    )

    assert hasattr(HeadscaleConfigFlow, "async_step_reconfigure")
    assert _is_valid_http_url("https://headscale.example.com") is True
    assert _is_valid_http_url("http://192.0.2.1:8080") is True
    assert _is_valid_http_url("ftp://headscale.example.com") is False
    assert _is_valid_http_url("not-a-url") is False


async def test_services_translate_headscale_errors() -> None:
    """Ensure service handlers convert HeadscaleError into HomeAssistantError."""
    from homeassistant.exceptions import HomeAssistantError

    from custom_components.headscale.client import HeadscaleConnectionError
    from custom_components.headscale.const import (
        ATTR_NODE_ID,
        DOMAIN,
        SERVICE_EXPIRE_NODE,
    )
    from custom_components.headscale.services import async_setup_services

    handlers: dict[tuple[str, str], object] = {}

    def _register(domain: str, service: str, handler: object, **kwargs: object) -> None:
        handlers[(domain, service)] = handler

    coord = MagicMock()
    coord.headscale_client.expire_node = AsyncMock(
        side_effect=HeadscaleConnectionError("boom")
    )
    entry = MagicMock()
    entry.runtime_data = coord

    hass = MagicMock()
    hass.services.async_register = _register
    hass.config_entries.async_entries.return_value = [entry]

    await async_setup_services(hass)
    call = types.SimpleNamespace(data={ATTR_NODE_ID: "1"})
    handler = handlers[(DOMAIN, SERVICE_EXPIRE_NODE)]
    with pytest.raises(HomeAssistantError, match="Failed to expire node 1"):
        await handler(call)  # type: ignore[operator]


def test_coordinator_reads_verify_ssl_from_options() -> None:
    """Ensure coordinator prefers options[verify_ssl] over data[verify_ssl]."""
    from custom_components.headscale.const import (
        CONF_API_KEY,
        CONF_MODE,
        CONF_URL,
        CONF_VERIFY_SSL,
        MODE_HEADSCALE,
    )
    from custom_components.headscale.coordinator import HeadscaleDataUpdateCoordinator

    entry = MagicMock()
    entry.data = {
        CONF_MODE: MODE_HEADSCALE,
        CONF_URL: "https://vpn.example.com",
        CONF_API_KEY: "test-key",
        CONF_VERIFY_SSL: True,
    }
    entry.options = {CONF_VERIFY_SSL: False}
    hass = MagicMock()
    hass.data = {}
    with patch(
        "custom_components.headscale.coordinator.async_get_clientsession",
        return_value=MagicMock(),
    ):
        coord = HeadscaleDataUpdateCoordinator(hass, entry)
    assert coord.headscale_client is not None
    assert coord.headscale_client.verify_ssl is False
