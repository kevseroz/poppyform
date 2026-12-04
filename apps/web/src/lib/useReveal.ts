import { useEffect, useRef } from 'react'

/**
 * Elements marked data-reveal inside the returned ref fade up as they scroll into view.
 * Each one is shown once and then left alone. The CSS lives in styles/theme.css.
 * Elements added later (e.g. re-created after a language switch) are watched too, so
 * nothing stays hidden.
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
    const watch = (scope: ParentNode) =>
      scope
        .querySelectorAll('[data-reveal]:not([data-revealed])')
        .forEach((target) => observer.observe(target))
    watch(el)
    const added = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue
          if (node.matches('[data-reveal]:not([data-revealed])')) observer.observe(node)
          watch(node)
        }
      }
    })
    added.observe(el, { childList: true, subtree: true })
    el.classList.add('reveal-ready')
    return () => {
      observer.disconnect()
      added.disconnect()
    }
  }, [])
  return root
}
