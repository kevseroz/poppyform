/** Deleting an account: the password is checked, then the account and its forms are gone. */
describe('delete account', () => {
  let email = ''
  const password = 'correct horse battery'

  beforeEach(() => {
    email = `cypress-del-${Date.now()}@example.com`
  })
  // Only matters if the test fails before the account is deleted.
  afterEach(() => cy.task('deleteUser', { email }))

  it('asks for the password, deletes everything and can no longer log in', () => {
    cy.visit('/signup')
    cy.findByRole('link', { name: 'Privacy policy' }).should('have.attr', 'href', '/privacy')
    cy.findByLabelText('Name').type('Cypress')
    cy.findByLabelText('Email').type(email)
    cy.findByLabelText('Password').type(password)
    cy.findByRole('button', { name: 'Create account' }).click()
    cy.findByRole('button', { name: 'Create a form' }).click()
    cy.findByRole('button', { name: /Blank form/ }).click()
    cy.location('pathname').should('match', /^\/forms\/[0-9a-f-]{36}$/)
    cy.visit('/forms')
    cy.findByText('Untitled form')

    cy.findByRole('button', { name: 'Account: Cypress' }).click()
    cy.findByRole('menuitem', { name: 'Delete account' }).click()
    cy.findByRole('dialog', { name: 'Delete your account?' }).within(() => {
      cy.findByLabelText('Your password').type('not my password')
      cy.findByRole('button', { name: 'Delete account' }).click()
      cy.findByText('That password is wrong.').should('be.visible')
      cy.findByLabelText('Your password').clear().type(password)
      cy.findByRole('button', { name: 'Delete account' }).click()
    })
    cy.location('pathname').should('eq', '/')

    cy.request({ url: '/api/auth/me', failOnStatusCode: false }).its('status').should('eq', 401)
    cy.request({
      method: 'POST',
      url: '/api/auth/login',
      body: { email, password },
      failOnStatusCode: false,
    })
      .its('status')
      .should('eq', 401)
  })

  it('has no Delete account for a demo, which deletes itself', () => {
    cy.request('POST', '/api/auth/demo', {}).then((res) => {
      cy.visit('/forms')
      cy.findByRole('button', { name: /^Account:/ }).click()
      cy.findByRole('menuitem', { name: 'Log out' })
      cy.findByRole('menuitem', { name: 'Delete account' }).should('not.exist')
      cy.task('deleteUser', { id: res.body.id })
    })
  })
})
