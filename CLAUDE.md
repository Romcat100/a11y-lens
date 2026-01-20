# A11y Lens

Chrome extension for accessibility scanning. See `AI_REFERENCE.md` for architecture and file locations.

## Code Style

- Tabs for indentation
- Semicolons
- Single quotes for strings
- ES modules (import/export)
- async/await over .then()

## TypeScript

- Strict mode
- Prefer interface over type for objects
- Explicit return types on exports
- Use import type when possible
- No any

## Project

- Preact functional components with hooks
- Tailwind for styling
- @ alias for src/ imports
- Minimize dependencies - ask before adding

## Build

- Always run `npm run build` after making code changes
- Extension loads from dist/ not src/
- Changes won't appear until built and extension reloaded
- When developing, run relevant tests only as needed

## Cross-Platform

- No shell-specific commands
- Use rimraf not rm -rf
- Forward slashes in paths

## Accessibility

- All UI must meet WCAG 2.1 AA
- Never color alone for meaning
- All interactive elements keyboard accessible

## Git

- Conventional commits: feat:, fix:, docs:, refactor:, test:
