/** Editing a question by typing straight into the preview. */
describe('builder preview', () => {
  let email = ''
  beforeEach(() => {
    email = `cypress-preview-${Date.now()}@example.com`
  })
  afterEach(() => cy.task('deleteUser', { email }))

  it('types into the preview and the settings follow, with undo', () => {
    cy.request('POST', '/api/auth/register', {
      name: 'Cypress',
      email,
      password: 'correct horse battery',
    })
    cy.request('POST', '/api/forms', { title: 'Preview test' }).then((res) =>
      cy.visit(`/forms/${res.body.id}`),
    )
    cy.findByRole('button', { name: /Short text/ }).click()

    cy.findByRole('textbox', { name: 'Question in preview' }).type('What is your name?{enter}')
    cy.findByRole('textbox', { name: 'Description in preview' }).type(
      'So we know what to call you.',
    )
    cy.findByLabelText('Question').should('have.value', 'What is your name?')
    cy.findByLabelText('Description').should('have.value', 'So we know what to call you.')
    cy.findByText('Saved')

    cy.get('body').type('{meta}z')
    cy.findByLabelText('Description').should('have.value', '')
    cy.findByRole('textbox', { name: 'Description in preview' }).should('have.value', '')
  })
})
