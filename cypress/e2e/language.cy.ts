/** Switching to Turkish: the app, the API's messages and the account all follow. */
describe('language', () => {
  let email = ''
  const password = 'correct horse battery'

  beforeEach(() => {
    email = `cypress-lang-${Date.now()}@example.com`
  })
  afterEach(() => cy.task('deleteUser', { email }))

  it('switches to Turkish, remembers it and saves it on the account', () => {
    cy.visit('/')
    cy.findByRole('heading', { level: 1, name: 'Forms people enjoy filling in.' })
    cy.get('header').findByRole('button', { name: 'Language: English' }).click()
    cy.findByRole('menuitemradio', { name: 'Türkçe' }).click()

    cy.findByRole('heading', { level: 1, name: 'İnsanların doldurmaktan keyif aldığı formlar.' })
    cy.get('html').should('have.attr', 'lang', 'tr')
    cy.reload()
    cy.findByRole('heading', { level: 1, name: 'İnsanların doldurmaktan keyif aldığı formlar.' })

    // Field checks come from the shared package, in Turkish.
    cy.visit('/signup')
    cy.findByRole('button', { name: 'Hesap oluştur' }).click()
    cy.findByText('Adını yaz.').should('be.visible')
    cy.findByText('En az 8 karakter kullan.').should('be.visible')

    cy.findByLabelText('Ad').type('Cypress')
    cy.findByLabelText('E-posta').type(email)
    cy.findByLabelText('Şifre').type(password)
    cy.findByRole('button', { name: 'Hesap oluştur' }).click()
    cy.findByRole('heading', { level: 1, name: 'Formların' })
    cy.request('/api/auth/me').its('body.locale').should('eq', 'tr')

    // The builder, with Turkish defaults for new questions.
    cy.findByRole('button', { name: 'Form oluştur' }).click()
    cy.findByRole('button', { name: /Boş form/ }).click()
    cy.findByRole('button', { name: /Tek seçim/ }).click()
    cy.findByLabelText('Seçenek 1').should('have.value', 'Seçenek 1')
    cy.findByRole('button', { name: 'Yayınla' }).click()
    cy.findByText('1. sorunun başlığı yok.').should('be.visible')

    // Back to English from the menu: saved on the account too.
    cy.intercept('PATCH', '/api/auth/me').as('saveLocale')
    cy.visit('/forms')
    cy.get('header').findByRole('button', { name: 'Dil: Türkçe' }).click()
    cy.findByRole('menuitemradio', { name: 'English' }).click()
    cy.findByRole('heading', { level: 1, name: 'Your forms' })
    cy.wait('@saveLocale').its('response.body.locale').should('eq', 'en')
  })

  it('opens in the account’s language on a new device', () => {
    cy.request('POST', '/api/auth/register', { name: 'Cypress', email, password, locale: 'tr' })
    cy.clearLocalStorage()
    cy.visit('/forms')
    cy.findByRole('heading', { level: 1, name: 'Formların' })
  })

  it('shows a form in its own language, whatever the visitor’s app language', () => {
    cy.request('POST', '/api/auth/register', { name: 'Cypress', email, password })
    // A Turkish template, created while the app is in English.
    cy.request('POST', '/api/forms', { templateId: 'contact-form', locale: 'tr' }).then((res) => {
      expect(res.body.title).to.eq('İletişim formu')
      cy.request('POST', `/api/forms/${res.body.id}/publish`)
      cy.visit(`/f/${res.body.slug}`, {
        onBeforeLoad: (w) => w.localStorage.setItem('locale', 'en'),
      })
    })
    cy.get('[lang="tr"]').should('exist')
    cy.findByRole('heading', { name: /^Adın ne\?/ })
    cy.findByRole('button', { name: 'Tamam' }).click()
    cy.findByText('Bu soru cevap bekliyor.').should('be.visible')
    cy.findByLabelText('Adın ne?').type('Ada{enter}')
    cy.findByRole('heading', { name: /^E-postan/ })
  })

  it('changes a form’s language in the Design tab, starter text included', () => {
    cy.request('POST', '/api/auth/register', { name: 'Cypress', email, password })
    cy.request('POST', '/api/forms', { locale: 'en' }).then((res) => {
      expect(res.body.title).to.eq('Untitled form')
      cy.visit(`/forms/${res.body.id}`, {
        onBeforeLoad: (w) => w.localStorage.setItem('locale', 'en'),
      })
      cy.findByRole('navigation', { name: 'Builder sections' })
        .findByRole('button', { name: /^Design/ })
        .click()
      cy.findByRole('button', { name: 'OK' })
      cy.findByRole('combobox', { name: 'Form language' }).click()
      cy.findByRole('option', { name: 'Türkçe' }).click()
      cy.findByRole('button', { name: 'Tamam' })
      cy.findByText('Saved')
      cy.request(`/api/forms/${res.body.id}`)
        .its('body.draftContent')
        .should((content) => {
          expect(content.locale).to.eq('tr')
          expect(content.screens.thankYou.title).to.eq('Cevapların için teşekkürler!')
        })
    })
  })

  it('creates templates in the app’s language', () => {
    cy.request('POST', '/api/auth/register', { name: 'Cypress', email, password, locale: 'tr' })
    cy.visit('/forms', { onBeforeLoad: (w) => w.localStorage.setItem('locale', 'tr') })
    cy.findByRole('button', { name: 'Form oluştur' }).click()
    cy.findByRole('dialog', { name: 'Yeni bir form başlat' }).within(() => {
      cy.findByRole('button', { name: /Yılbaşı partisi LCV/ }).click()
    })
    cy.findByLabelText('Form başlığı').should('have.value', 'Yılbaşı partisi LCV')
    cy.findByRole('navigation', { name: 'Düzenleyici bölümleri' })
      .findByRole('button', { name: /^Mantık/ })
      .click()
    cy.contains('Gelebiliyor musun?')
  })

  it('speaks Spanish too: the app, a template and its fill page', () => {
    cy.visit('/', { onBeforeLoad: (w) => w.localStorage.setItem('locale', 'en') })
    cy.get('header').findByRole('button', { name: 'Language: English' }).click()
    cy.findByRole('menuitemradio', { name: 'Español' }).click()
    cy.findByRole('heading', { level: 1, name: 'Formularios que la gente disfruta rellenar.' })
    cy.get('html').should('have.attr', 'lang', 'es')

    cy.request('POST', '/api/auth/register', { name: 'Cypress', email, password, locale: 'es' })
    cy.request('POST', '/api/forms', { templateId: 'contact-form', locale: 'es' }).then((res) => {
      expect(res.body.title).to.eq('Formulario de contacto')
      cy.request('POST', `/api/forms/${res.body.id}/publish`)
      cy.visit(`/f/${res.body.slug}`)
    })
    cy.findByRole('heading', { name: /^¿Cómo te llamas\?/ })
    cy.findByRole('button', { name: 'Aceptar' }).click()
    cy.findByText('Esta pregunta necesita una respuesta.').should('be.visible')
  })

  it('turns right to left in Arabic, and shows an Arabic form right to left anywhere', () => {
    cy.visit('/', { onBeforeLoad: (w) => w.localStorage.setItem('locale', 'en') })
    cy.get('header').findByRole('button', { name: 'Language: English' }).click()
    cy.findByRole('menuitemradio', { name: 'العربية' }).click()
    cy.findByRole('heading', { level: 1, name: 'نماذج يستمتع الناس بتعبئتها.' })
    cy.get('html').should('have.attr', 'dir', 'rtl').and('have.attr', 'lang', 'ar')

    cy.request('POST', '/api/auth/register', { name: 'Cypress', email, password, locale: 'ar' })
    cy.request('POST', '/api/forms', { templateId: 'contact-form', locale: 'ar' }).then((res) => {
      expect(res.body.title).to.eq('نموذج تواصل')
      cy.request('POST', `/api/forms/${res.body.id}/publish`)
      // An English visitor: the page stays left to right, the form itself is right to left.
      cy.visit(`/f/${res.body.slug}`, {
        onBeforeLoad: (w) => w.localStorage.setItem('locale', 'en'),
      })
    })
    cy.get('html').should('have.attr', 'dir', 'ltr')
    cy.get('[lang="ar"][dir="rtl"]').should('exist')
    cy.findByRole('heading', { name: /^ما اسمك؟/ })
    cy.findByRole('button', { name: 'موافق' }).click()
    cy.findByText('هذا السؤال يحتاج إلى إجابة.').should('be.visible')
  })

  it('shows the Privacy and Terms pages in the app’s language', () => {
    cy.visit('/privacy', { onBeforeLoad: (w) => w.localStorage.setItem('locale', 'tr') })
    cy.findByRole('heading', { level: 1, name: 'Gizlilik' })
    cy.contains('İngilizce aslının çevirisidir')
    cy.findByRole('heading', { name: 'Ne topluyoruz' })
    cy.findAllByRole('link', { name: 'hello@poppyform.com' }).should('have.length.at.least', 1)

    cy.visit('/terms', { onBeforeLoad: (w) => w.localStorage.setItem('locale', 'ar') })
    cy.findByRole('heading', { level: 1, name: 'الشروط' })
    cy.get('html').should('have.attr', 'dir', 'rtl')

    cy.visit('/terms', { onBeforeLoad: (w) => w.localStorage.setItem('locale', 'en') })
    cy.findByRole('heading', { level: 1, name: 'Terms' })
    cy.contains('original in English').should('not.exist')
  })

  it('answers API errors in the language asked for', () => {
    cy.request({
      method: 'POST',
      url: '/api/auth/login',
      headers: { 'accept-language': 'tr-TR,tr;q=0.9' },
      body: { email, password },
      failOnStatusCode: false,
    })
      .its('body.error')
      .should('eq', 'E-posta ya da şifre yanlış.')
  })
})
