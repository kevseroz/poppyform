import { Link } from 'react-router'

export const CONTACT_EMAIL = 'hello@poppyform.com'
const YEAR = new Date().getFullYear()

const footerLink =
  'rounded-sm font-medium text-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring'

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-text-muted sm:px-6">
        <p>© {YEAR} Poppyform</p>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link to="/privacy" className={footerLink}>
            Privacy
          </Link>
          <Link to="/terms" className={footerLink}>
            Terms
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className={footerLink}>
            Contact
          </a>
        </nav>
      </div>
    </footer>
  )
}
