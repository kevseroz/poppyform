/**
 * Screenshots for the README and docs/case-study.md, taken from a fresh demo account.
 * Not part of the test run. Regenerate with: npm run screenshots
 */
const shot = (name: string) =>
  cy.screenshot(`out_docs__screenshots__${name}`, {
    capture: 'viewport',
    overwrite: true,
  })

describe('screenshots', () => {
  let userId = ''
  let session = ''

  // One demo account for all shots. Cypress clears cookies between tests, so keep the
  // session cookie and put it back before each one.
  before(() => {
    cy.request('POST', '/api/auth/demo', {}).then((res) => (userId = res.body.id))
    cy.getCookie('fb_session').then((c) => (session = c!.value))
  })
  beforeEach(() => {
    if (session) cy.setCookie('fb_session', session)
  })
  after(() => cy.task('deleteUser', { id: userId }))

  const openForm = (title: string, tab?: string) => {
    cy.request('/api/forms').then((res) => {
      const form = (res.body as { id: string; title: string }[]).find((f) => f.title === title)!
      cy.visit(`/forms/${form.id}`)
    })
    // Tab buttons start with their name ("Logic", then a count of rules to check, if any).
    if (tab)
      cy.findByRole('navigation', { name: 'Builder sections' })
        .findByRole('button', { name: new RegExp(`^${tab}`, 'i') })
        .click()
  }

  it('landing and dashboard', () => {
    cy.clearCookie('fb_session')
    cy.visit('/')
    cy.findByRole('heading', { name: /What should we build next\?/ })
    cy.wait(300)
    shot('landing')
    cy.setCookie('fb_session', session)
    cy.visit('/forms')
    cy.findByText('Customer feedback')
    shot('dashboard')
  })

  it('builder, logic, design and results', () => {
    openForm('Customer feedback')
    cy.findByLabelText('Question')
    shot('builder')

    openForm('Customer feedback', 'logic')
    cy.findByRole('heading', { name: 'Logic' })
    shot('logic')

    openForm('Product research: what next?', 'design')
    cy.findByRole('heading', { name: /How often do you use Notely\?/ })
    cy.wait(500) // fonts
    shot('design')

    openForm('Customer feedback', 'responses')
    cy.contains('Completion rate')
    cy.get('figure').should('exist')
    cy.wait(900) // bars grow in
    shot('results')
  })

  it('fill page, desktop and phone', () => {
    cy.request('/api/forms').then((res) => {
      const form = (res.body as { slug: string; title: string }[]).find(
        (f) => f.title === 'Customer feedback',
      )!
      cy.visit(`/f/${form.slug}`)
    })
    cy.findByRole('button', { name: 'Let’s go' }).click()
    cy.findByRole('heading', { name: /recommend Loop Coffee/ })
    cy.findByText('9').click()
    cy.findByRole('heading', { name: /What do you like most/ })
    cy.findByText('Coffee quality').click()
    cy.findByText('Cosy space').click()
    cy.wait(300)
    shot('fill')
    cy.viewport(390, 844)
    cy.wait(300)
    shot('fill-phone')
  })
})
