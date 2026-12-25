# A11y Lens

A11y Lens (pronounced "Ally Lens") is a professional Chrome extension that scans webpages for accessibility violations and generates exportable HTML or PDF reports.

Built with [axe-core](https://github.com/dequelabs/axe-core), the industry-standard accessibility testing engine, A11y Lens helps developers, designers, and accessibility professionals identify issues, understand fixes, and share results with their teams.

## Features

- **Export to HTML, PDF & JSON**: Generate shareable reports with one click. Includes all violation details, WCAG references, severity classifications, and remediation guidance.
- **Comprehensive WCAG Scanning**: Powered by axe-core, test against WCAG 2.1 AA and WCAG 2.2 AA standards
- **Detailed Violation Reports**: See exactly what's wrong, where it's located, affected code snippets, and step-by-step fix instructions
- **Visual Highlighting**: Hover over any violation to highlight the affected element on the page with severity-coded outlines
- **Severity Grouping**: Violations organized by impact level (Critical, Serious, Moderate, Minor)
- **Side Panel Interface**: Non-intrusive scanning experience using Chrome's side panel API
- **Keyboard Shortcut**: Quick access with `Alt+Shift+A` (customizable)
- **Iframe Support**: Scans accessibility issues within iframes
- **Free Tier**: 10 free scans per month for evaluation
- **Pro Version**: Unlimited scans, custom branded reports with element screenshots ($12/month or $99/year)

## Installation

### For Users

1. Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/a11y-lens/aoenhagnfeldnkmemefecjhfoplihgpe) or [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/a11y-lens/kkmcpgbikdjagjdemebnhgojkfmgnclp)
2. Click the A11y Lens icon in your browser toolbar (or press `Alt+Shift+A`)
3. Click "Scan Page" to analyze the current page

**Tip:** Customize the keyboard shortcut at `chrome://extensions/shortcuts`

### For Development

1. Clone this repository:
   ```bash
   git clone https://github.com/Romcat100/a11y-lens.git
   cd a11y-lens
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load the extension in Chrome:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" in the top right
   - Click "Load unpacked"
   - Select the `dist` folder from this project

## Development

### Available Scripts

- `npm run dev` - Build in development mode with watch for changes
- `npm run build` - Production build (TypeScript compilation + Vite bundling)
- `npm run clean` - Remove the dist folder
- `npm run icons` - Generate extension icons

### Making Changes

After making code changes, you must rebuild the extension:

```bash
npm run build
```

Then reload the extension in Chrome (click the refresh icon on the extension card in `chrome://extensions/`).

## Architecture

A11y Lens is built as a Chrome Manifest V3 extension with the following structure:

### Components

- **Side Panel** (`src/sidepanel/`): The main UI built with Preact
  - Displays scan results
  - Manages license keys and scan limits
  - Provides interactive violation highlighting

- **Content Script** (`src/content/`): Injected into webpages
  - Runs axe-core accessibility scans
  - Creates highlight overlays for violations
  - Communicates scan results back to the side panel

- **Background Service Worker** (`src/background/`): Orchestrates communication
  - Manages side panel lifecycle
  - Handles message passing between content script and side panel
  - Ensures content script injection

### Tech Stack

- **Framework**: [Preact](https://preactjs.com/) (lightweight React alternative)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Language**: TypeScript (strict mode)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) v4
- **Testing Engine**: [axe-core](https://github.com/dequelabs/axe-core) v4.10

### Key Files

- `public/manifest.json` - Chrome extension manifest (MV3)
- `src/sidepanel/App.tsx` - Main application component
- `src/content/content-script.ts` - Page scanning and highlighting logic
- `src/background/service-worker.ts` - Extension background process
- `src/lib/licenseService.ts` - License API client
- `src/lib/checkout.ts` - Checkout links
- `src/lib/licenseValidator.ts` - Legacy license key validation
- `vite.config.ts` - Build configuration
- `api/` - Cloudflare Workers backend for license validation

## License Key System

A11y Lens uses [Polar](https://polar.sh) for payment processing and license management:

- Free users get 10 scans per month
- Pro license keys unlock unlimited scans, custom branded reports, and element screenshots ($12/month or $99/year)
- License keys are validated via server-side API (Cloudflare Workers)
- Each license supports up to 3 device activations
- 24-hour validation cache with 7-day offline grace period

### Backend API

The `api/` folder contains a Cloudflare Workers backend that checks license keys with [Polar](https://polar.sh) first, then with Lemon Squeezy for keys that haven't moved to Polar yet:

- `POST /api/license/activate` - Activate a license on a new device
- `POST /api/license/validate` - Validate an existing activation
- `POST /api/license/deactivate` - Release a device activation
- `GET /buy/monthly` and `GET /buy/annual` - Redirect to the current checkout page

## Limitations

- **Chromium Only**: Works in Chrome and Edge (other Chromium-based browsers may work but are untested)
- **Side Panel API Required**: Requires Chrome/Edge 114+ for side panel support
- **Internet Required for Pro**: License validation requires internet connectivity (7-day grace period for offline use)

## Code Style

This project follows strict TypeScript and code style guidelines:

- Tabs for indentation
- Semicolons required
- Single quotes for strings
- ES modules (import/export)
- async/await over .then()
- Explicit return types on exported functions
- No `any` types
- All UI must meet WCAG 2.1 AA standards

See `CLAUDE.md` for complete style guide and `AI_REFERENCE.md` for architecture context.

## Contributing

Contributions are welcome! Please:

1. Follow the code style guidelines in `CLAUDE.md`
2. Test your changes thoroughly
3. Ensure all UI remains accessible (WCAG 2.1 AA)
4. Use conventional commits (feat:, fix:, docs:, refactor:, test:)

## Browser Support

- Chrome 114+ (required for Side Panel API)
- Edge 114+
- Other Chromium browsers (untested)

## Privacy

A11y Lens:

- Does not collect any user data
- Does not send scan results to external servers
- All reports are generated locally on your machine
- Stores only scan count and license key locally
- Does not track browsing history
- Pro license validation communicates only with our API (no page data sent)

## Credits

- Accessibility testing powered by [axe-core](https://github.com/dequelabs/axe-core) by Deque Systems
- Built with [Preact](https://preactjs.com/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)

## Support

For bugs and feature requests, please [open an issue](https://github.com/romcat100/a11y-lens/issues).

## License

A11y Lens is owned and maintained by Romcat Labs LLC.
