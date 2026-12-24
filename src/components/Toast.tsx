import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2 } from 'lucide-react'

const ToastCtx = createContext<(msg: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; msg: string }[]>([])
  const push = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setItems((cur) => [...cur.slice(-2), { id, msg }])
    window.setTimeout(() => setItems((cur) => cur.filter((t) => t.id !== id)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="toast-layer no-print pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {items.map((t) => (
          <div key={t.id} className="pointer-events-auto flex animate-rise items-center gap-2 rounded-control border border-ink-lineStrong bg-ink-raised px-3 py-2 text-sm">
            <CheckCircle2 size={16} className="text-ok" aria-hidden /> {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
