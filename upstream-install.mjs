import { appearanceSetup as baseSetup } from './desktop-appearance.mjs';
import { findUpstreamTheme } from './upstream-themes.mjs';
import { upstreamPayloads } from './upstream-payloads.mjs';

// Only pinned, bundled payloads are executable input; profile files carry an ID.
export function appearanceSetup(desktop, appearance, prefix = '', customization) {
  const id = customization?.upstreamTheme;
  let installation = '';
  if (id) {
    const theme = findUpstreamTheme(id);
    if (!theme || theme.desktop !== desktop) throw Error('Το έτοιμο θέμα χρειάζεται το συμβατό desktop.');
    installation = `mkdir -p '${prefix || '/'}'\nprintf '%s' '${upstreamPayloads[id]}' | base64 -d | tar -xz -C '${prefix || '/'}'\n`;
  }
  return installation + baseSetup(desktop, appearance, prefix, customization);
}
