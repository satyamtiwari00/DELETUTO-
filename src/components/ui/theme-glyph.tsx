import { Moon, Sun } from 'lucide-react'

/** The document theme supplies the visual state, including the prerendered page. */
export function ThemeGlyph() {
  return <span className="theme-glyph" aria-hidden="true"><Moon className="theme-moon" size={18}/><Sun className="theme-sun" size={18}/></span>
}
