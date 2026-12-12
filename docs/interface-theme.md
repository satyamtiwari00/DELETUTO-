# Interface theme

DOLOOP uses the official [Astryx GitHub skill](https://github.com/meta/astryx/blob/main/plugins/astryx/skills/astryx/SKILL.md) and its [system architecture](https://github.com/meta/astryx/wiki/System-Architecture) as design references. The application keeps its existing React/Tailwind components; no Astryx package or assets are bundled.

The theme separates the charcoal canvas, panels and hover surfaces from action and status roles. Mint marks primary actions, active navigation and keyboard focus. Light blue denotes information, amber denotes caution, rose denotes errors and green denotes success. Status text and icons remain visible; color is not the only indicator.

The CSS variables in `src/index.css` define the theme. The Tailwind aliases are in `tailwind.config.js`. Reuse the existing Button, Card, Badge and Segmented components rather than inventing new visual styles. Keep one primary action per group and preserve text contrast when modifying token values.

## Workspace navigation and settings

DOLOOP takes interaction cues from [ChatGPT's sidebar search](https://help.openai.com/en/articles/10056348-finding-your-chats-projects-and-files-in-chatgpt) without using OpenAI branding. Search opens from the sidebar, phone header, or Ctrl/Command + K. It indexes challenge titles, skills and navigation against local catalog data; recent project links use saved progress in this browser. It neither searches mentor messages nor sends queries to a service.

The desktop sidebar can collapse to a labelled icon rail. The mobile drawer and search use native modal focus management. Settings separate appearance, profile, mentor preferences and local data. Dark remains the default for existing learners; Light and System are optional. Theme and sidebar preferences are local interface settings, separate from exported or deleted practice data.
