# Changelog

All notable changes to A11y Lens will be documented in this file.

## [0.3.1] - 2026-12-24

### Changed
- Pro purchases now go through Polar instead of Lemon Squeezy. Existing license keys keep working

### Fixed
- License activation failing on networks that block `workers.dev`

## [0.3.0] - 2026-01-20

### Added
- **Element screenshots in reports** (Pro) - Capture visual context for each violation with highlight overlays
- **Custom branded reports** (Pro) - Add company name, logo, and custom report titles to exports
- **Severity filters** - Filter violations by Critical, Serious, Moderate, and Minor in the sidebar
- **Bidirectional hover highlighting** - Hover over a highlight on the page to reveal its entry in the side panel, or hover over an affected element in the side panel to highlight it on the page
- Glow effect when focusing on highlighted elements

### Changed
- Replaced Plus Jakarta Sans with Inter font for better readability
- Redesigned report header for better layout and branding flexibility

### Fixed
- Highlights now track correctly when scrolling inside internal containers (e.g., Notion, Google Docs)
- Improved highlight position updates during window resize
- Closing the side panel now clears highlights on all tabs, not just the active one

## [0.2.0] - 2025-12-29

### Added
- **Lemon Squeezy payment integration** - Pro licenses available at $12/month or $99/year
- Pricing cards on marketing website
- License validation via Cloudflare Workers API

### Changed
- Scan counter now uses 30-day rolling period instead of calendar month
- Increased free scan limit from 5 to 10 per month

## [0.1.0] - 2025-12-15

### Added
- Initial release
- WCAG 2.1 AA and 2.2 AA scanning powered by axe-core
- Export to HTML, PDF, and JSON formats
- Visual highlighting with severity-coded outlines
- Chrome Side Panel interface
- Keyboard shortcut (Alt+Shift+A)
- Iframe support for scanning embedded content
