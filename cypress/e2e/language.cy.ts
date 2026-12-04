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
