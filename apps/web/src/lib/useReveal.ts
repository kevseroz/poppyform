import { useEffect, useRef } from 'react'

/**
 * Elements marked data-reveal inside the returned ref fade up as they scroll into view.
 * Each one is shown once and then left alone. The CSS lives in styles/theme.css.
 */
export function useReveal<T extends HTMLElement>() {
  const root = useRef<T>(null)
  useEffect(() => {
    const el = root.current
    if (!el || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute('data-revealed', '')
          observer.unobserve(entry.target)
        }
      },
      // Start a little before the element is fully in view, so it's moving as it arrives.
      { rootMargin: '0px 0px -10% 0px', threshold: 0.15 },
    )
    el.querySelectorAll('[data-reveal]').forEach((target) => observer.observe(target))
    el.classList.add('reveal-ready')
    return () => observer.disconnect()
  }, [])
  return root
}
