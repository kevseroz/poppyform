import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LanguageMenu } from './LanguageMenu'

export const CONTACT_EMAIL = 'hello@poppyform.com'
const YEAR = new Date().getFullYear()

const footerLink =
  'rounded-sm font-medium text-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring'

export function SiteFooter() {
  const { t } = useTranslation()
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-text-muted sm:px-6">
        <p>© {YEAR} Poppyform</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <nav aria-label={t('footer.legal')} className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/privacy" className={footerLink}>
              {t('footer.privacy')}
            </Link>
            <Link to="/terms" className={footerLink}>
              {t('footer.terms')}
            </Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className={footerLink}>
              {t('footer.contact')}
            </a>
          </nav>
          <div className="-my-2 -me-3">
            <LanguageMenu up />
          </div>
        </div>
      </div>
    </footer>
  )
}
