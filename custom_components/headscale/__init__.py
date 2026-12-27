"""The Headscale and Tailscale integration."""

from __future__ import annotations

import asyncio
import logging

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .const import DOMAIN, LOGGER
from .coordinator import HeadscaleConfigEntry, HeadscaleDataUpdateCoordinator
from .frontend import async_setup_frontend
from .pii_migration import async_sanitize_entry_and_registry
from .services import async_setup_services

__all__ = ["DOMAIN", "LOGGER", "async_setup_entry", "async_unload_entry"]

PLATFORMS: list[Platform] = [
    Platform.BINARY_SENSOR,
    Platform.BUTTON,
    Platform.SENSOR,
    Platform.SWITCH,
    Platform.UPDATE,
]


async def async_setup_entry(hass: HomeAssistant, entry: HeadscaleConfigEntry) -> bool:
    """Set up Headscale / Tailscale from a config entry."""
    await async_sanitize_entry_and_registry(
        hass,
        entry,
        "Headscale",
        pii_pattern=r"(?i)\.tailnet\.|\.ts\.net\b|\b100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b",
    )
    coordinator = HeadscaleDataUpdateCoordinator(hass, entry)
    try:
        await asyncio.wait_for(
            coordinator.async_config_entry_first_refresh(), timeout=3.0
        )
    except TimeoutError:
        logging.getLogger(__name__).info(
            "Headscale initial refresh exceeded 3.0s budget; continuing in background"
        )
        entry.async_create_background_task(
            hass,
            coordinator.async_refresh(),
            f"{DOMAIN}_deferred_refresh_{entry.entry_id}",
        )
    except Exception as err:  # noqa: BLE001
        logging.getLogger(__name__).info(
            "Headscale initial refresh failed (%s); continuing in background", err
        )
        entry.async_create_background_task(
            hass,
            coordinator.async_refresh(),
            f"{DOMAIN}_deferred_refresh_{entry.entry_id}",
        )

    entry.runtime_data = coordinator

    from .backup_service import async_register_backup_service

    async_register_backup_service(hass)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await async_setup_services(hass)

    entry.async_on_unload(entry.add_update_listener(update_listener))

    show_sidebar = bool(entry.options.get("show_in_sidebar", False))
    entry.async_on_unload(
        await async_setup_frontend(hass, show_in_sidebar=show_sidebar)
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: HeadscaleConfigEntry) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def update_listener(hass: HomeAssistant, entry: HeadscaleConfigEntry) -> None:
    """Handle options update."""
    await hass.config_entries.async_reload(entry.entry_id)
