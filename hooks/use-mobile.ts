import { useSyncExternalStore } from "react"

const CELULAR = "(max-width: 767px)"

const ouvir = (mudou: () => void) => {
  const mql = window.matchMedia(CELULAR)
  mql.addEventListener("change", mudou)
  return () => mql.removeEventListener("change", mudou)
}

export const useIsMobile = () =>
  useSyncExternalStore(ouvir, () => window.matchMedia(CELULAR).matches, () => false)
