/**
 * Templates: starting a form from the picker, and from a landing-page link before
 * signing up (the link survives the sign-up and creates the form afterwards).
 */
describe('templates', () => {
  let email = ''

  beforeEach(() => {
    email = `cypress-tpl-${Date.now()}@example.com`
  })
  afterEach(() => cy.task('deleteUser', { email }))

  const signUp = () => {
    cy.findByLabelText('Name').type('Cypress')
    cy.findByLabelText('Email').type(email)
    cy.findByLabelText('Password').type('correct horse battery')
    cy.findByRole('button', { name: 'Create account' }).click()
  }

  it('creates a ready-made form from the picker', () => {
    cy.visit('/signup')
    signUp()
    cy.findByRole('button', { name: 'Create a form' }).click()
    cy.findByRole('dialog', { name: 'Start a new form' }).within(() => {
      cy.findByRole('button', { name: 'Holiday party RSVP' }).click()
    })
    cy.location('pathname').should('match', /^\/forms\/[0-9a-f-]{36}$/)
    cy.findByLabelText('Form title').should('have.value', 'Holiday party RSVP')
    // A real, editable draft: its logic came with it.
    cy.findByRole('navigation', { name: 'Builder sections' })
      .findByRole('button', { name: /^Logic/ })
      .click()
    cy.contains('Can you make it?')
  })

  it('creates the template from a landing-page link after sign-up', () => {
    cy.visit('/')
    cy.findByRole('heading', { name: 'Start from a template' }).scrollIntoView()
    cy.findByRole('link', { name: 'Secret Santa sign-up' }).click()
    cy.location('pathname').should('eq', '/signup')
    signUp()
    cy.location('pathname').should('match', /^\/forms\/[0-9a-f-]{36}$/)
    cy.findByLabelText('Form title').should('have.value', 'Secret Santa sign-up')
  })
})
