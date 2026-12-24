# 21st.dev motion components
The existing Vite React TypeScript app uses Tailwind and semantic theme tokens.
New reusable reference components live in `src/components/ui/`, beside the
legacy `src/components/ui.tsx` module. Keeping them in their own folder avoids
breaking existing imports and creates a shadcn-compatible component organization.
No destructive shadcn initialization or project rewrite is needed.
Relative imports use the existing `src/lib/utils.ts` class helper; the project
does not need an alias merely to use the references.

- Interactive Hover Button by Dillion Verma:
  https://21st.dev/@dillionverma/components/interactive-hover-button
  Applied to real landing CTAs through a native React Router link variant.
- Dock by Ibelick: https://21st.dev/@ibelick/components/dock
  Applied to the public landing navigation (Home, How it works, Skills, Example).
  Use fixed hit areas and pointer springs so magnification cannot reflow the header.
  Labels remain visible on touch-sized screens, with keyboard-accessible real links.
- Existing Lucide icons, Inter font and semantic light/dark tokens. No photos needed.
- No authentication, challenge or database changes.

## Bottom glass redesign
The dock follows the reference's 44px → 80px spring magnification, with a
fixed bottom panel, circular tiles and labels above the dock. The public
dock contains page anchors and theme control. The learner dock provides
Overview, Learning Paths, Challenges, AI Mentor and Settings directly on
phones; the More dialog preserves Evidence, Progress, My learning path,
New Practice, search, theme, profile and help. Wider screens show all
eight navigation routes plus search and More. Existing native links,
route permissions, account state, keyboard shortcut and dialog focus
behavior remain intact. The bottom reserved space prevents blocking
footer/actions; touch and reduced-motion devices use fixed-size tiles.
Frosted glass is limited to page chrome and readable cards; input fields,
code editors, and live preview remain opaque.
