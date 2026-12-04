/**
 * The main flow, end to end through the real UI, API and database:
 * sign up → build a form → publish → fill it in as a visitor → see the answer.
 */
describe('main flow', () => {
  let email = ''
  const answer = `Ada ${Date.now() % 10_000}`

  // A fresh account per attempt, so a retry doesn't trip over "email already used".
  beforeEach(() => {
    email = `cypress-${Date.now()}@example.com`
  })
  afterEach(() => cy.task('deleteUser', { email }))

  it('builds, publishes, fills in and shows the response', () => {
    // Sign up
    cy.visit('/signup')
    cy.findByLabelText('Name').type('Cypress')
    cy.findByLabelText('Email').type(email)
    cy.findByLabelText('Password').type('correct horse battery')
    cy.findByRole('button', { name: 'Create account' }).click()
    cy.location('pathname').should('eq', '/forms')

    // Build: two questions
    cy.findByRole('button', { name: 'Create a form' }).click()
    cy.findByRole('button', { name: /Blank form/ }).click()
    cy.location('pathname').should('match', /^\/forms\/[0-9a-f-]{36}$/)
    cy.location('pathname').as('builder')
    cy.findByRole('button', { name: /Short text/ }).click()
    cy.findByLabelText('Question').type('What is your name?')
    cy.findByRole('button', { name: /Add question/ }).click()
    cy.findByRole('button', { name: /Yes \/ No/ }).click()
    cy.findByLabelText('Question').type('Would you come again?')
    cy.contains('Saved', { timeout: 10_000 })

    // Publish, then take the public link from the Share tab
    cy.findByRole('button', { name: 'Publish' }).click()
    cy.findByRole('button', { name: /Published/ }).should('be.disabled')
    cy.findByRole('button', { name: /share/i }).click()
    cy.findByLabelText('Link').invoke('val').as('link')

    // Fill it in as a visitor
    cy.get<string>('@link').then((link) => cy.visit(new URL(link).pathname))
    cy.findByRole('heading', { name: /What is your name\?/ })
    cy.findByLabelText(/What is your name\?/).type(`${answer}{enter}`)
    cy.findByRole('heading', { name: /Would you come again\?/ })
    cy.findByText('Yes').click()
    cy.findByRole('button', { name: 'Submit' }).click()
    cy.findByRole('heading', { name: 'Thanks for your answers!' }, { timeout: 30_000 })

    // Back in the builder, the response is there
    cy.get<string>('@builder').then((path) => cy.visit(path))
    cy.findByRole('button', { name: /responses/i }).click()
    cy.contains('p', 'Responses').next().should('have.text', '1')
    cy.findByRole('button', { name: 'All responses' }).click()
    cy.contains(answer)
  })
})
