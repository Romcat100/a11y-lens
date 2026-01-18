# A11y Lens - AI Reference Guide

> This document provides comprehensive context for AI assistants working on this project. Read this before implementing features, fixing bugs, or making architectural decisions.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Directory Structure](#directory-structure)
4. [Key Files Reference](#key-files-reference)
5. [Tech Stack](#tech-stack)
6. [Message Protocol](#message-protocol)
7. [Component Hierarchy](#component-hierarchy)
8. [State Management](#state-management)
9. [License System](#license-system)
10. [Export System](#export-system)
11. [Styling System](#styling-system)
12. [Build Process](#build-process)
13. [Testing](#testing)
14. [Code Style Requirements](#code-style-requirements)
15. [Common Implementation Tasks](#common-implementation-tasks)
16. [Important Patterns](#important-patterns)
17. [Gotchas and Pitfalls](#gotchas-and-pitfalls)
18. [Website Pages](#website-pages)

---

## Project Overview

**A11y Lens** (pronounced "Ally Lens") is a Chrome extension that scans web pages for accessibility violations using axe-core and generates exportable reports.

### Business Model
- **Free tier**: 10 scans per month (30-day rolling window)
- **Pro tier**: $12/month or $99/year for unlimited scans and exports
- Payment processing via Lemon Squeezy
- License keys validated via server-side API (Cloudflare Workers)
- 3 device activations per license

### Core Features
- WCAG 2.1 AA and WCAG 2.2 AA scanning
- Visual highlighting of violations on the page (color-coded by severity)
- Severity filters to toggle visibility of Critical/Serious/Moderate/Minor issues
- Export to HTML, PDF, and JSON (respects active filters)
- Side panel interface (Chrome 114+ required)
- Keyboard shortcut: `Alt+Shift+A` (customizable at `chrome://extensions/shortcuts`)
- Iframe scanning support
- Click-to-highlight affected elements

### Target Users
Developers, designers, QA teams, and accessibility professionals

---

## Architecture

A11y Lens follows Chrome Manifest V3 architecture with three isolated components that communicate via message passing:

```
┌─────────────────────────────────────────────────────────────────┐
│                        CHROME BROWSER                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐    messages    ┌──────────────────────────┐  │
│  │  Side Panel  │ ◄────────────► │  Background Service      │  │
│  │  (Preact UI) │                │  Worker                  │  │
│  └──────────────┘                └──────────────────────────┘  │
│        │                                    │                   │
│        │ scan results                       │ forwards messages │
│        │ highlight requests                 │ injects scripts   │
│        │                                    │                   │
│        └───────────────┐    ┌───────────────┘                  │
│                        │    │                                   │
│                        ▼    ▼                                   │
│              ┌──────────────────────────┐                      │
│              │     Content Script       │                      │
│              │   (injected into page)   │                      │
│              │                          │                      │
│              │  - Runs axe-core scans   │                      │
│              │  - Creates highlights    │                      │
│              │  - Scrolls to elements   │                      │
│              └──────────────────────────┘                      │
│                           │                                     │
│                           ▼                                     │
│              ┌──────────────────────────┐                      │
│              │      Web Page DOM        │                      │
│              └──────────────────────────┘                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Location | Responsibilities |
|-----------|----------|------------------|
| **Side Panel** | `src/sidepanel/` | UI, state management, user interaction, export generation |
| **Service Worker** | `src/background/` | Message routing, content script injection, tab tracking |
| **Content Script** | `src/content/` | axe-core execution, DOM highlighting, element scrolling |

### Data Flow Example: Scanning a Page

1. User clicks "Scan Page" button in side panel
2. Side panel sends `SCAN_REQUEST` message with WCAG level
3. Service worker receives message, ensures content script is injected
4. Service worker forwards message to content script
5. Content script runs axe-core with specified configuration
6. Content script sends `SCAN_SUCCESS` (or `SCAN_ERROR`) back
7. Service worker forwards response to side panel
8. Side panel updates UI with results
9. Side panel sends `HIGHLIGHT_ALL` request with results
10. Content script creates visual overlays on affected elements (with `data-severity` attribute)

### Data Flow Example: Toggling Severity Filter

1. User clicks a severity chip in SeverityFilter component
2. `handleToggleSeverity` updates `enabledSeverities` state (add/remove from Set)
3. Side panel sends `UPDATE_HIGHLIGHT_VISIBILITY` with enabled severities array
4. Service worker forwards message to content script
5. Content script toggles `display: none` on overlays based on their `data-severity`
6. Side panel filters displayed SeverityGroup components
7. Exports only include violations matching enabled severities

---

## Directory Structure

```
a11y-lens/
├── api/                       # Cloudflare Workers backend for license validation
│   ├── src/
│   │   ├── index.ts           # Main worker entry with CORS and routing
│   │   ├── types.ts           # TypeScript types
│   │   ├── lib/
│   │   │   ├── lemonsqueezy.ts    # Lemon Squeezy API client
│   │   │   └── signature.ts       # Webhook signature verification
│   │   └── routes/
│   │       ├── activate.ts    # POST /api/license/activate
│   │       ├── validate.ts    # POST /api/license/validate
│   │       ├── deactivate.ts  # POST /api/license/deactivate
│   │       └── webhook.ts     # POST /webhooks/lemonsqueezy
│   ├── wrangler.toml          # Cloudflare Workers config
│   └── package.json
├── dist/                      # Built extension (load this in Chrome)
├── node_modules/
├── public/
│   ├── icons/                 # Generated PNG icons (16, 32, 48, 128)
│   ├── favicon.svg
│   ├── index.html             # Website landing page
│   ├── privacy-policy.html    # Website privacy policy
│   ├── terms-and-conditions.html  # Website T&C
│   └── manifest.json          # Chrome extension manifest
├── src/
│   ├── assets/
│   │   └── fonts/
│   │       └── PlusJakartaSans-Variable.woff2
│   ├── background/
│   │   └── service-worker.ts  # Background service worker
│   ├── content/
│   │   └── content-script.ts  # Content script (axe + highlights)
│   ├── lib/
│   │   ├── export/
│   │   │   ├── exportToHTML.ts
│   │   │   ├── exportToJSON.ts
│   │   │   ├── exportToPDF.ts
│   │   │   └── exportUtils.ts
│   │   ├── licenseService.ts  # API client for Lemon Squeezy license operations
│   │   ├── licenseValidator.ts # Legacy license validation (client-side)
│   │   ├── messages.ts        # Type-safe message definitions
│   │   └── types.ts           # Shared types (Severity, SEVERITY_CONFIG)
│   ├── sidepanel/
│   │   ├── components/
│   │   │   ├── __tests__/     # Component tests
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ExportButton.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── IssueCard.tsx
│   │   │   ├── ResultsPanel.tsx
│   │   │   ├── ScanButton.tsx
│   │   │   ├── SettingsPanel.tsx
│   │   │   ├── SeverityFilter.tsx # Toggle chips for filtering by severity
│   │   │   ├── SeverityGroup.tsx
│   │   │   ├── SuccessState.tsx
│   │   │   ├── UpgradeBanner.tsx
│   │   │   └── WcagToggle.tsx
│   │   ├── hooks/
│   │   │   ├── useScanner.ts  # Scan lifecycle state
│   │   │   └── useStorage.ts  # Chrome storage + license
│   │   ├── __tests__/
│   │   │   └── App.test.tsx
│   │   ├── App.tsx            # Main application component
│   │   └── index.tsx          # Entry point
│   ├── styles/
│   │   └── index.css          # Tailwind + design tokens
│   └── test/
│       ├── setup.ts           # Vitest setup (mocks)
│       └── utils/
│           └── testUtils.tsx  # Testing utilities
├── .gitignore
├── AI_REFERENCE.md            # This file
├── CLAUDE.md                  # Code style instructions
├── generate-license-key.js    # Dev tool for test license keys
├── package.json
├── README.md
├── tsconfig.build.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## Key Files Reference

### Must-Read Files for Any Task

| File | Purpose | When to Read |
|------|---------|--------------|
| `CLAUDE.md` | Code style requirements | Always - before writing any code |
| `src/lib/messages.ts` | Message type definitions | When working with component communication |
| `src/lib/types.ts` | Shared types (Severity, colors) | When working with severity levels |
| `src/sidepanel/App.tsx` | Main UI component | When modifying UI flow |
| `src/content/content-script.ts` | Scanning and highlighting | When modifying scan behavior |
| `src/background/service-worker.ts` | Message routing | When debugging communication issues |
| `src/styles/index.css` | Design tokens | When adding new UI elements |

### Configuration Files

| File | Purpose |
|------|---------|
| `public/manifest.json` | Chrome extension manifest (permissions, entry points) |
| `vite.config.ts` | Build configuration (multi-entry, path fixes) |
| `tsconfig.json` | TypeScript strict settings |
| `vitest.config.ts` | Test configuration (coverage thresholds) |

### Feature Implementation Files

| Feature | Files to Modify |
|---------|-----------------|
| Add new UI component | `src/sidepanel/components/`, `src/sidepanel/App.tsx` |
| Add new message type | `src/lib/messages.ts`, both sender and receiver |
| Modify scan behavior | `src/content/content-script.ts` |
| Change highlight appearance | `src/content/content-script.ts` (createHighlightOverlay) |
| Modify severity filters | `src/sidepanel/components/SeverityFilter.tsx`, `src/lib/types.ts` |
| Add export format | `src/lib/export/`, `src/sidepanel/components/ExportButton.tsx` |
| Modify storage | `src/sidepanel/hooks/useStorage.ts` |
| Change license validation | `src/lib/licenseService.ts` (API), `api/src/` (backend) |
| Change keyboard shortcut | `public/manifest.json` (commands section) |

---

## Tech Stack

### Runtime Dependencies (Only 2!)

| Package | Version | Purpose |
|---------|---------|---------|
| `axe-core` | ^4.10.2 | Accessibility testing engine |
| `preact` | ^10.25.4 | UI framework (lightweight React) |

### Build & Development

| Tool | Purpose |
|------|---------|
| **Vite** | Build tool with custom Chrome extension plugin |
| **TypeScript** | Strict mode, no `any` types |
| **Tailwind CSS v4** | Styling with `@theme` design tokens |
| **Vitest** | Testing with 85% coverage requirement |
| **happy-dom** | Browser simulation for tests |

### Why These Choices

- **Preact over React**: Smaller bundle size (~3KB vs ~40KB)
- **Tailwind v4**: Modern `@theme` directive, OKLCH colors
- **Minimal deps**: Project guideline - ask before adding dependencies
- **No icon library**: Inline SVGs for smallest bundle

---

## Message Protocol

All extension communication uses typed messages defined in `src/lib/messages.ts`.

### Side Panel → Service Worker → Content Script

```typescript
// Trigger accessibility scan
interface ScanRequest {
  type: 'SCAN_REQUEST';
  wcagLevel: 'wcag21aa' | 'wcag22aa';
}

// Create highlight overlays for all violations
interface HighlightAllRequest {
  type: 'HIGHLIGHT_ALL';
  results: AxeResults;
}

// Scroll to and highlight specific element
interface ScrollToElementRequest {
  type: 'SCROLL_TO_ELEMENT';
  selector: string;
}

// Remove all highlight overlays
interface ClearHighlightRequest {
  type: 'CLEAR_HIGHLIGHT';
}

// Toggle visibility of highlights by severity
interface UpdateHighlightVisibilityRequest {
  type: 'UPDATE_HIGHLIGHT_VISIBILITY';
  enabledSeverities: Severity[];  // from src/lib/types.ts
}
```

### Content Script → Service Worker → Side Panel

```typescript
// Successful scan with results
interface ScanSuccess {
  type: 'SCAN_SUCCESS';
  results: AxeResults;
}

// Scan failed
interface ScanError {
  type: 'SCAN_ERROR';
  error: string;
}

// Highlight operation succeeded
interface HighlightSuccess {
  type: 'HIGHLIGHT_SUCCESS';
}

// Highlight operation failed
interface HighlightError {
  type: 'HIGHLIGHT_ERROR';
  error: string;
}

// Content script loaded and ready
interface ContentScriptReady {
  type: 'CONTENT_SCRIPT_READY';
}
```

### Adding a New Message Type

1. Define interface in `src/lib/messages.ts`
2. Add to union type (`SidePanelMessage` or `ContentScriptMessage`)
3. Add handler in receiver (service worker or content script)
4. Add type guard if needed (see `isScanSuccess` pattern)

### Severity Types (`src/lib/types.ts`)

Shared severity types used across components:

```typescript
// Severity levels (maps to axe-core impact levels)
export type Severity = 'critical' | 'serious' | 'moderate' | 'minor';

// Display order (most severe first)
export const SEVERITY_ORDER: Severity[] = ['critical', 'serious', 'moderate', 'minor'];

// UI configuration for each severity
export const SEVERITY_CONFIG: Record<Severity, {
  label: string;      // Display name
  colorClass: string; // Tailwind text color class
  bgClass: string;    // Tailwind background class
}> = {
  critical: { label: 'Critical', colorClass: 'text-critical', bgClass: 'bg-critical' },
  serious:  { label: 'Serious',  colorClass: 'text-serious',  bgClass: 'bg-serious' },
  moderate: { label: 'Moderate', colorClass: 'text-moderate', bgClass: 'bg-moderate' },
  minor:    { label: 'Minor',    colorClass: 'text-minor',    bgClass: 'bg-minor' },
};
```

---

## Component Hierarchy

```
App.tsx
├── Header
│   └── Settings button → toggles SettingsPanel
├── SettingsPanel (conditional)
│   └── License key input
├── UpgradeBanner (conditional, when !isPro)
├── WcagToggle
│   └── Radio buttons: 2.1 AA / 2.2 AA
├── ScanButton
├── EmptyState (when status === 'idle')
├── Error display (when status === 'error')
├── SuccessState (when results && no violations)
├── ResultsPanel (when results && has violations)
│   ├── SeverityFilter (toggle chips for each severity)
│   ├── ExportButton (dropdown: HTML/PDF/JSON)
│   └── SeverityGroup × n (filtered by enabled severities)
│       └── IssueCard × n
│           ├── Violation summary (collapsible)
│           ├── Fix instructions
│           ├── Affected elements (clickable)
│           └── Copy / Learn more actions
└── Footer
```

### Component Responsibilities

| Component | State | Key Props |
|-----------|-------|-----------|
| `App` | Coordinates all state via hooks, `enabledSeverities` | None |
| `Header` | None | `scansRemaining`, `isPro`, `onSettingsClick` |
| `WcagToggle` | None | `value`, `onChange`, `disabled` |
| `ScanButton` | None | `onClick`, `isScanning`, `disabled` |
| `ResultsPanel` | None | `results`, `onHighlight`, `wcagLevel`, `enabledSeverities`, `onToggleSeverity` |
| `SeverityFilter` | None | `enabledSeverities`, `onToggle`, `violationCounts` |
| `SeverityGroup` | `isExpanded` | `severity`, `violations`, `onHighlight` |
| `IssueCard` | `isExpanded`, `copied` | `violation`, `onHighlight` |
| `ExportButton` | `isOpen` | `results`, `wcagLevel` |
| `SettingsPanel` | None | `licenseKey`, `onLicenseKeyChange`, `onClose`, `isPro` |

---

## State Management

State is managed through two custom hooks in `src/sidepanel/hooks/` plus local state in `App.tsx`:

### App.tsx Local State

```typescript
// Severity filter state (session-only, resets on panel close)
const [enabledSeverities, setEnabledSeverities] = useState<Set<Severity>>(
  () => new Set(SEVERITY_ORDER)  // All enabled by default
);

// Toggle handler sends UPDATE_HIGHLIGHT_VISIBILITY to content script
const handleToggleSeverity = useCallback(async (severity: Severity) => {
  const newEnabled = new Set(enabledSeverities);
  if (newEnabled.has(severity)) {
    newEnabled.delete(severity);
  } else {
    newEnabled.add(severity);
  }
  setEnabledSeverities(newEnabled);
  await chrome.runtime.sendMessage({
    type: 'UPDATE_HIGHLIGHT_VISIBILITY',
    enabledSeverities: Array.from(newEnabled),
  });
}, [enabledSeverities]);
```


### useScanner

Manages scan lifecycle and results.

```typescript
interface ScannerState {
  status: 'idle' | 'scanning' | 'success' | 'error';
  results: AxeResults | null;
  error: string | null;
  scannedWcagLevel: WcagLevel | null;
}

// Returns
{
  state: ScannerState;
  scan: (wcagLevel: WcagLevel) => Promise<void>;
  highlightElement: (selector: string) => Promise<void>;
  clearHighlight: () => Promise<void>;
  clearResults: () => void;
}
```

### useStorage

Manages Chrome storage for persistence and license validation.

```typescript
// Chrome storage keys (obfuscated)
const SCAN_COUNT_KEY = '_meta_c';       // Scan count for current period
const SCAN_DATE_KEY = '_meta_d';        // Period start date (YYYY-MM-DD)
const LICENSE_KEY = 'license_key';      // User's license key
const INSTANCE_ID_KEY = 'instance_id';  // Lemon Squeezy activation instance
const VALIDATED_AT_KEY = 'validated_at'; // Last validation timestamp
const VALIDATION_STATUS_KEY = 'validation_status'; // 'active' | 'expired' | 'cancelled'
const ACTIVATION_LIMIT_KEY = 'activation_limit';   // Max activations allowed
const ACTIVATION_USAGE_KEY = 'activation_usage';   // Current activation count

// Validation constants
const VALIDATION_TTL_MS = 24 * 60 * 60 * 1000;     // 24 hours
const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;  // 7 days

// Returns
{
  scansRemaining: number;    // 10 - count (or Infinity if Pro)
  licenseKey: string;
  instanceId: string;        // Lemon Squeezy instance ID
  isPro: boolean;            // Valid license with active status
  canScan: boolean;          // isPro || scansRemaining > 0
  isValidating: boolean;     // Async validation in progress
  activationLimit: number;   // Max devices allowed
  activationUsage: number;   // Current device count
  incrementScanCount: () => Promise<void>;
  setLicenseKey: (key: string) => Promise<{ success: boolean; error?: string }>;
  removeLicenseKey: () => Promise<void>;
  isLoading: boolean;
}
```

### Storage Reset Logic

- Scan count stored with period start date (e.g., "2025-01-15")
- When 30+ days have passed since period start, count resets to 0
- New period starts from current date when reset occurs
- Pro users bypass count entirely

### License Validation Flow

```
Extension starts
    │
    ├─► No license key → Free tier
    │
    ├─► Legacy key (XXXX-XXXX-XXXX-XXXX format)
    │       └─► Local validation via licenseValidator.ts
    │
    └─► New key (UUID format from Lemon Squeezy)
            │
            ├─► < 24 hours since validation → Use cached status
            │
            ├─► >= 24 hours → Revalidate via API
            │       ├─► Success → Update cache, Pro access
            │       └─► Failure → Check grace period
            │               ├─► < 7 days → Grace period (Pro access)
            │               └─► >= 7 days → Fall back to free tier
            │
            └─► No prior validation → Activate via API
```

---

## License System

A11y Lens uses Lemon Squeezy for payment processing and license key management.

### Architecture

```
┌──────────────────┐      ┌────────────────────────────┐      ┌───────────────────┐
│  Chrome          │      │  Cloudflare Workers        │      │  Lemon Squeezy    │
│  Extension       │ ───► │  (api.a11ylens.com)        │ ───► │  License API      │
│                  │      │                            │      │                   │
│  licenseService  │      │  /api/license/activate     │      │  /v1/licenses/    │
│                  │      │  /api/license/validate     │      │  activate         │
│                  │      │  /api/license/deactivate   │      │  validate         │
└──────────────────┘      └────────────────────────────┘      └───────────────────┘
```

### Key Formats

Two formats are supported for backwards compatibility:

| Format | Pattern | Source |
|--------|---------|--------|
| Legacy | `XXXX-XXXX-XXXX-XXXX` | Client-side validation |
| Lemon Squeezy | `XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX` (UUID) | Server-side validation |

### API Endpoints (Cloudflare Workers)

**Base URL**: `https://a11y-lens-api.romneyben.workers.dev`

#### `POST /api/license/activate`

Activates a license key on a new device.

```typescript
// Request
{ license_key: string; instance_name: string }

// Response
{
  valid: boolean;
  instance_id?: string;      // Store this for deactivation
  status?: 'active' | 'expired' | 'cancelled';
  expires_at?: string | null;
  activation_limit?: number;
  activation_usage?: number;
  error?: string;
}
```

#### `POST /api/license/validate`

Validates an existing license activation.

```typescript
// Request
{ license_key: string; instance_id?: string }

// Response
{
  valid: boolean;
  status?: 'active' | 'expired' | 'cancelled';
  expires_at?: string | null;
  activation_limit?: number;
  activation_usage?: number;
  error?: string;
}
```

#### `POST /api/license/deactivate`

Releases a license activation (frees up a device slot).

```typescript
// Request
{ license_key: string; instance_id: string }

// Response
{ valid: boolean }
```

### Client-Side Service (`src/lib/licenseService.ts`)

```typescript
import { activateLicense, validateLicense, deactivateLicense } from '@/lib/licenseService';

// Activate new license
const result = await activateLicense('80e15db5-c796-436b-850c-8f9c98a48abe');
if (result.valid) {
  // Store result.instanceId for future validation/deactivation
}

// Validate existing license
const validation = await validateLicense(licenseKey, instanceId);

// Deactivate (when user removes license)
await deactivateLicense(licenseKey, instanceId);
```

### Legacy Key Detection

```typescript
// From src/lib/licenseValidator.ts
export function isLegacyKey(key: string): boolean {
  const legacyPattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i;
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidPattern.test(key)) return false;
  return legacyPattern.test(key);
}
```

### Activation Limits

- **Limit**: 3 devices per license
- **Displayed in UI**: "2/3 devices" when activated
- **Deactivation**: When user removes license key, device slot is freed

### Offline Grace Period

- **TTL**: 24 hours between validations
- **Grace period**: 7 days after failed validation
- **Behavior**: If API unreachable for >7 days, falls back to free tier

### Backend Environment Variables

The Cloudflare Worker requires these secrets:

```
LEMONSQUEEZY_API_KEY      # Lemon Squeezy API key
LEMONSQUEEZY_STORE_ID     # Store ID (264317)
LEMONSQUEEZY_PRODUCT_ID   # Product ID (773918)
LEMONSQUEEZY_WEBHOOK_SECRET # Webhook signing secret
```

### Generating Legacy Test Keys

Legacy keys (for backwards compatibility testing):

```bash
node generate-license-key.js 2025 12 31      # Single key
node generate-license-key.js 2025 12 31 5    # 5 keys
```

### Webhooks

The backend listens for Lemon Squeezy webhooks at `/webhooks/lemonsqueezy`:

- `order_created` - New purchase
- `subscription_updated` - Status change
- `subscription_cancelled` - Cancellation
- `subscription_expired` - Expiration
- `license_key_created` - New key issued

Webhook signature verified using HMAC-SHA256.

---

## Export System

All export functionality lives in `src/lib/export/`.

### Shared Utilities (`exportUtils.ts`)

```typescript
// Build metadata from axe results
buildMetadata(results: AxeResults, wcagLevel: WcagLevel): ReportMetadata

// Group violations by severity level
groupViolationsBySeverity(violations: Result[]): GroupedViolations

// Generate filename: a11y-report-{domain}-{date}.{ext}
generateFilename(url: string, extension: string): string

// Trigger browser download
downloadFile(content: string, filename: string, mimeType: string): void

// Format date for display
formatDate(date: Date): string

// Get hex color for severity (for exports)
getSeverityColor(severity: string): string
```

### HTML Export (`exportToHTML.ts`)

- Generates standalone HTML file with embedded CSS
- Includes all violation details, WCAG references, severity
- Uses same OKLCH colors as extension UI
- Responsive design with print optimization
- "Learn more" links to Deque documentation

### PDF Export (`exportToPDF.ts`)

- Opens new window with print-optimized HTML
- Triggers browser's native print dialog
- User saves as PDF from print dialog
- Optimizations: A4 margins, page-break-inside:avoid, smaller fonts
- Auto-closes window after print

### JSON Export (`exportToJSON.ts`)

- Machine-readable format for integration
- Structure: `{ metadata, summary, results }`
- Full axe-core violations array preserved

### Adding a New Export Format

1. Create `exportTo{Format}.ts` in `src/lib/export/`
2. Use `exportUtils.ts` helpers for consistency
3. Add button option in `ExportButton.tsx`
4. Handle format in dropdown click handler

---

## Styling System

### Tailwind CSS v4 with Design Tokens

Design tokens defined in `src/styles/index.css` using `@theme` directive:

```css
@theme {
  /* Primary blue palette */
  --color-primary-50: oklch(0.97 0.005 240);
  --color-primary-600: oklch(0.50 0.13 240);  /* Main brand color */

  /* Severity colors */
  --color-critical: oklch(0.52 0.20 20);   /* Red */
  --color-serious: oklch(0.60 0.18 60);    /* Orange */
  --color-moderate: oklch(0.55 0.14 80);   /* Amber */
  --color-minor: oklch(0.52 0.01 250);     /* Gray */

  /* Surfaces */
  --color-surface: oklch(0.99 0 0);        /* Main background */
  --color-surface-raised: oklch(0.975 0.002 250);  /* Cards */
  --color-surface-sunken: oklch(0.96 0.005 250);   /* Inset areas */

  /* Text hierarchy */
  --color-text: oklch(0.18 0.01 250);           /* Primary text */
  --color-text-secondary: oklch(0.42 0.01 250); /* Secondary text */
  --color-text-tertiary: oklch(0.54 0.005 250); /* Muted text */

  /* Borders */
  --color-border: oklch(0.88 0.005 250);
  --color-border-strong: oklch(0.78 0.01 250);
}
```

### Using Design Tokens

```tsx
// In Tailwind classes
<div class="bg-surface text-text border-border">
<span class="text-critical">Critical</span>
<button class="bg-primary-600 hover:bg-primary-700">
```

### Font

- **Plus Jakarta Sans** (variable weight 200-800)
- WOFF2 format in `src/assets/fonts/`
- Loaded with `font-display: swap`

### Accessibility Features

- `:focus-visible` outlines (2px primary-600)
- `:focus:not(:focus-visible)` removes outline for mouse users
- `prefers-reduced-motion` media query respected
- High contrast text colors (WCAG AA compliant)

### Animations

```css
/* Slide down for panels */
@keyframes slideDown { ... }
.animate-fadeIn { animation: slideDown 200ms ease-out; }
```

---

## Build Process

### Commands

```bash
npm run dev      # Watch mode with sourcemaps
npm run build    # TypeScript check + Vite production build
npm run clean    # Remove dist folder
npm run icons    # Regenerate PNG icons
npm test         # Run tests with coverage
```

### Vite Configuration

Multi-entry build with custom Chrome extension handling:

```typescript
// vite.config.ts
build: {
  rollupOptions: {
    input: {
      sidepanel: 'src/sidepanel/index.html',
      background: 'src/background/service-worker.ts',
      content: 'src/content/content-script.ts',
    },
    output: {
      entryFileNames: (chunk) => {
        // background/service-worker.js
        // content/content-script.js
        // sidepanel/index.js (chunks)
      }
    }
  }
}
```

### Custom Vite Plugin

The `chromeExtensionPlugin` handles:
1. Moving `dist/src/sidepanel/index.html` to `dist/sidepanel/index.html`
2. Fixing absolute paths (`"/"` → `"../"`) in HTML
3. Cleaning up nested `dist/src` directory

### Build Output Structure

```
dist/
├── assets/
│   ├── index-[hash].css
│   └── PlusJakartaSans-Variable-[hash].woff2
├── background/
│   └── service-worker.js
├── content/
│   └── content-script.js
├── icons/
│   └── icon-{16,32,48,128}.png
├── sidepanel/
│   ├── index.html
│   └── index-[hash].js
├── favicon.svg
├── index.html
├── manifest.json
├── privacy-policy.html
└── terms-and-conditions.html
```

---

## Testing

### Configuration

```typescript
// vitest.config.ts
{
  environment: 'happy-dom',
  coverage: {
    provider: 'v8',
    thresholds: {
      statements: 85,
      branches: 85,
      functions: 85,
      lines: 85,
    }
  }
}
```

### Running Tests

```bash
npm test              # Run all tests
npm run test:run      # Run once (CI mode)
npm run test:coverage # Run with coverage report
```

### Test Setup (`src/test/setup.ts`)

Mocks for Chrome extension APIs and browser globals:

```typescript
// Chrome APIs
global.chrome = {
  storage: { local: { get, set } },
  tabs: { query, sendMessage },
  runtime: { sendMessage, onMessage },
  sidePanel: { open },
  scripting: { executeScript }
};

// Browser globals
global.ResizeObserver = MockResizeObserver;
window.matchMedia = mockMatchMedia;
URL.createObjectURL = mockCreateObjectURL;
```

### Test Utilities (`src/test/utils/testUtils.tsx`)

```typescript
// Render with Preact
function renderWithPreact(ui: ComponentChild): RenderResult

// Custom queries, user events, etc.
```

### Writing Tests

```typescript
// Component test example
import { render, screen } from '@testing-library/preact';
import { ScanButton } from '../ScanButton';

test('shows loading state when scanning', () => {
  render(<ScanButton onClick={() => {}} isScanning={true} disabled={false} />);
  expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
});
```

### Coverage Requirements

All metrics must be >= 85%:
- Statements
- Branches
- Functions
- Lines

---

## Code Style Requirements

**Always read `CLAUDE.md` before writing code.**

### Formatting

| Rule | Example |
|------|---------|
| Tabs for indentation | `\t` not spaces |
| Semicolons required | `const x = 1;` |
| Single quotes | `'string'` not `"string"` |
| ES modules | `import/export` not `require` |

### TypeScript

| Rule | Example |
|------|---------|
| Strict mode | Enabled in tsconfig |
| No `any` | Use proper types or `unknown` |
| `interface` over `type` for objects | `interface Props { }` |
| `import type` when possible | `import type { Result } from 'axe-core'` |
| Explicit return types on exports | `function scan(): Promise<void>` |

### Async Code

```typescript
// Good
const result = await doThing();

// Bad
doThing().then(result => { ... });
```

### Accessibility

- All UI must meet WCAG 2.1 AA
- Never color alone for meaning (use icons/text too)
- All interactive elements keyboard accessible
- Proper ARIA labels and roles

### Git Commits

Use conventional commits:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation
- `refactor:` Code restructure
- `test:` Tests
- `chore:` Maintenance

---

## Common Implementation Tasks

### Adding a New UI Component

1. Create `src/sidepanel/components/NewComponent.tsx`
2. Follow existing component patterns (interface for props, explicit types)
3. Add to parent component's imports and JSX
4. Create `src/sidepanel/components/__tests__/NewComponent.test.tsx`
5. Run `npm test` to verify coverage

### Adding a New Setting

1. Add storage key constant in `useStorage.ts`
2. Add state and setter to hook return value
3. Add Chrome storage get/set calls
4. Update `SettingsPanel.tsx` UI
5. Add tests for new storage behavior

### Modifying Scan Behavior

1. Update `src/content/content-script.ts`
2. If new message needed, update `src/lib/messages.ts`
3. Update service worker if routing changes
4. Update side panel hooks if response changes

### Adding WCAG Level Option

1. Add to `WcagLevel` type in `messages.ts`
2. Add radio button in `WcagToggle.tsx`
3. Add axe-core tag configuration in content script
4. Update exports to show new level name

### Changing Highlight Colors/Behavior

Edit `createHighlightOverlay` function in `content-script.ts`:
- `SEVERITY_COLORS` object for colors
- Overlay styling for appearance
- Animation keyframes for effects

---

## Important Patterns

### Type-Safe Message Handling

```typescript
// Define message type
interface MyMessage {
  type: 'MY_MESSAGE';
  data: string;
}

// Type guard
function isMyMessage(msg: unknown): msg is MyMessage {
  return (msg as MyMessage)?.type === 'MY_MESSAGE';
}

// Usage
chrome.runtime.onMessage.addListener((message) => {
  if (isMyMessage(message)) {
    // TypeScript knows message.data is string
  }
});
```

### Chrome Storage Pattern

```typescript
// Get with defaults
const { key = defaultValue } = await chrome.storage.local.get('key');

// Set
await chrome.storage.local.set({ key: value });
```

### Async Message Response

```typescript
// In message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleAsync().then(sendResponse);
  return true; // Keep channel open for async response
});
```

### Component State Pattern

```typescript
// Use explicit state type
type Status = 'idle' | 'loading' | 'success' | 'error';
const [status, setStatus] = useState<Status>('idle');

// Discriminated union for complex state
type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: Data }
  | { status: 'error'; error: string };
```

---

## Gotchas and Pitfalls

### Build Issues

| Problem | Solution |
|---------|----------|
| Changes not appearing | Run `npm run build`, reload extension in Chrome |
| Path errors in built HTML | Check Vite plugin is fixing paths |
| Missing icons | Run `npm run icons` |

### Content Script Issues

| Problem | Solution |
|---------|----------|
| Content script not responding | Check injection in service worker, verify tab tracking |
| axe-core errors | Check page has loaded, handle dynamic content |
| Highlights not visible | Check z-index, verify element exists |

### Message Passing Issues

| Problem | Solution |
|---------|----------|
| Response never arrives | Return `true` from listener for async |
| Wrong recipient | Check message routing in service worker |
| Type errors | Update `messages.ts` types |

### Storage Issues

| Problem | Solution |
|---------|----------|
| Data not persisting | Check key names, verify `chrome.storage.local` |
| Scan count not resetting | Check 30-day period logic in useStorage |
| License not validating | Check key format, expiration encoding |

### Testing Issues

| Problem | Solution |
|---------|----------|
| Chrome API errors | Check mocks in `setup.ts` |
| Coverage below 85% | Add tests for uncovered branches |
| Async test failures | Use `waitFor`, handle promises |

### Common Mistakes

1. **Forgetting to build**: Extension loads from `dist/`, not `src/`
2. **Using `rm -rf`**: Use `rimraf` for cross-platform
3. **Adding dependencies**: Ask before adding - minimal deps is a goal
4. **Inline scripts**: CSP blocks them - use separate files
5. **Color-only meaning**: Always add icon or text for accessibility
6. **Missing aria labels**: All interactive elements need labels

---

## Website Pages

The `public/` directory contains static HTML pages for the marketing website (hosted separately at a11ylens.com):

### Landing Page (`public/index.html`)

- Hero section with value proposition
- Feature grid (6 cards)
- Technical specs section
- FAQ section
- CTA buttons: "Add to Chrome", "Get Pro"
- Links to privacy policy and terms

### Privacy Policy (`public/privacy-policy.html`)

- Last updated: December 27, 2025
- Key points: No data collection, local-only operation
- Email collection for licensing only
- Payment processing via Lemon Squeezy (third-party)
- License validation via Cloudflare Workers API
- Contact: hello@a11ylens.com

### Terms and Conditions (`public/terms-and-conditions.html`)

- Last updated: December 27, 2025
- Free tier: Personal, non-commercial use
- Pro tier: $12/month or $99/year, non-transferable, non-refundable
- 3 device activations per license
- Liability limitations
- "AS IS" warranty disclaimer
- Contact: hello@a11ylens.com

### Styling Consistency

All website pages use the same OKLCH design tokens as the extension:
- Primary blue: `oklch(0.50 0.13 240)`
- Severity colors for badges
- Same surface/text color scheme
- System font stack (no custom font on website)

### Updating Website Content

1. Edit HTML directly in `public/*.html`
2. Run `npm run build` to copy to `dist/`
3. Deploy `dist/` or serve `public/` for website

---

## Quick Reference

### File Locations Cheatsheet

```
UI Components     → src/sidepanel/components/
Hooks             → src/sidepanel/hooks/
Message Types     → src/lib/messages.ts
Severity Types    → src/lib/types.ts
License API       → src/lib/licenseService.ts
Legacy License    → src/lib/licenseValidator.ts
Export Logic      → src/lib/export/
Content Script    → src/content/content-script.ts
Service Worker    → src/background/service-worker.ts
Design Tokens     → src/styles/index.css
Extension Config  → public/manifest.json
Build Config      → vite.config.ts
Test Setup        → src/test/setup.ts
Backend API       → api/src/
```

### Commands Cheatsheet

```bash
# Extension
npm run build        # Build extension
npm run dev          # Watch mode
npm test             # Run tests
npm run icons        # Generate icons
node generate-license-key.js 2025 12 31  # Legacy test license

# Backend API (from api/ directory)
npm run dev          # Local development
npm run deploy       # Deploy to Cloudflare Workers
wrangler secret put LEMONSQUEEZY_API_KEY  # Set secrets
```

### Chrome Extension Cheatsheet

```
Load extension:  chrome://extensions → Load unpacked → select dist/
Reload:          Click refresh icon on extension card
Debug popup:     Right-click extension icon → Inspect
Debug content:   Page DevTools → Sources → Content scripts
Debug worker:    chrome://extensions → Service worker link
```

---

*Last updated: January 2026*
