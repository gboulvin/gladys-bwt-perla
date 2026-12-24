# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-01

### Added

- First version of the BWT Perla integration, created from the Gladys JavaScript template.
- Local reading of a BWT Perla softener (REST API on the home network): status, salt level and remaining days, flow rate, treated water (day, month, year), hardness in/out and regeneration count.
- Scene triggers `regeneration_done`, `salt_low` and `status_changed`, scene action `refresh_data`, and the `softener_status` dashboard widget.
- `test_connection` action in the Configuration screen; documentation and manifest texts in English, French, German and Spanish; cover image.

### Removed

- The template demo devices, weather example, `identify` action and cloud/local transport badge.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-bwt-perla/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-bwt-perla/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-bwt-perla/releases/tag/v1.1.0
