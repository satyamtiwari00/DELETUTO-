# Interface theme

DOLOOP uses the official [Astryx GitHub skill](https://github.com/meta/astryx/blob/main/plugins/astryx/skills/astryx/SKILL.md) and its [system architecture](https://github.com/meta/astryx/wiki/System-Architecture) as design references. The application keeps its existing React/Tailwind components; no Astryx package or assets are bundled.

The theme separates the charcoal canvas, panels and hover surfaces from action and status roles. Mint marks primary actions, active navigation and keyboard focus. Light blue denotes information, amber denotes caution, rose denotes errors and green denotes success. Status text and icons remain visible; color is not the only indicator.

The CSS variables in `src/index.css` define the theme. The Tailwind aliases are in `tailwind.config.js`. Reuse the existing Button, Card, Badge and Segmented components rather than inventing new visual styles. Keep one primary action per group and preserve text contrast when modifying token values.
