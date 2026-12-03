/** Editing a question by typing straight into the editor. */
describe('builder editor', () => {
  let email = ''
  beforeEach(() => {
    email = `cypress-preview-${Date.now()}@example.com`
  })
  afterEach(() => cy.task('deleteUser', { email }))

  it('types into the editor and the settings follow, with undo', () => {
    cy.request('POST', '/api/auth/register', {
      name: 'Cypress',
      email,
      password: 'correct horse battery',
    })
    cy.request('POST', '/api/forms', { title: 'Preview test' }).then((res) =>
      cy.visit(`/forms/${res.body.id}`),
    )
    cy.findByRole('button', { name: /Short text/ }).click()

    cy.findByRole('textbox', { name: 'Question in editor' }).type('What is your name?{enter}')
    cy.findByRole('textbox', { name: 'Description in editor' }).type('So we know what to call you.')
    cy.findByLabelText('Question').should('have.value', 'What is your name?')
    cy.findByLabelText('Description').should('have.value', 'So we know what to call you.')
    cy.findByText('Saved', { timeout: 15_000 })

    cy.findByRole('textbox', { name: 'Placeholder in editor' }).type('Your first name')
    cy.findByLabelText('Placeholder').should('have.value', 'Your first name')

    // The type dropdown (opened with the keyboard: Cypress's synthetic mouse press doesn't
    // carry what the dropdown checks for; real clicks are covered by the library).
    cy.findByRole('combobox', { name: 'Type' }).focus().type('{enter}')
    cy.contains('[role=option]', 'Long text').click()
    cy.findByRole('combobox', { name: 'Type' }).should('contain.text', 'Long text')
    cy.get('body').type('{meta}z')
    cy.findByRole('combobox', { name: 'Type' }).should('contain.text', 'Short text')

    // A choice question: option labels are typed in place, and options can be added.
    cy.findByRole('button', { name: /Add question/ }).click()
    cy.findByRole('button', { name: /Single choice/ }).click()
    cy.findByRole('textbox', { name: 'Option 1 in editor' }).clear().type('From a friend')
    // Same text in the editor and in the sidebar's option list.
    cy.findAllByDisplayValue('From a friend').should('have.length', 2)
    cy.findByRole('region', { name: 'Editor' })
      .findByRole('button', { name: '+ Add option' })
      .click()
    cy.findByRole('textbox', { name: 'Option 3 in editor' }).should('have.value', '')
    cy.get('body').type('{meta}z')
    cy.findByLabelText('Description').should('have.value', '')
    cy.findByRole('textbox', { name: 'Description in editor' }).should('have.value', '')
  })
})
