import { getValue, records, sections, setValue, validate } from './content-schema.mjs'

const token = location.hash.slice(1)
history.replaceState(null, '', '/')
const select = (selector) => document.querySelector(selector)
const save = select('#save')
const add = select('#add')
const fields = select('#fields')
const status = select('#status')
const main = select('main')
let revision,
  data,
  current,
  dirty = false

function element(tag, content) {
  const node = document.createElement(tag)
  if (content !== undefined) node.textContent = content
  return node
}

function announce(text, error = false) {
  status.classList.toggle('error', error)
  status.textContent = text
}

function changed() {
  dirty = true
  save.disabled = false
  announce('Unsaved changes')
}

function button(label, action) {
  const node = element('button', label)
  node.type = 'button'
  node.addEventListener('click', action)
  return node
}

function control(rows, index, field) {
  const value = getValue(rows[index], field.key)
  const label = element('label', field.label + (field.optional ? ' (optional)' : ''))
  const input = element(field.choices ? 'select' : field.type === 'textarea' ? 'textarea' : 'input')
  input.name = field.key || 'value'
  if (input.tagName === 'INPUT') input.type = field.type === 'id' ? 'text' : field.type
  if (field.choices) {
    for (const option of field.choices) input.append(new Option(option, option))
  }
  if (field.type === 'checkbox') {
    label.className = 'verify'
    input.checked = value
    label.prepend(input)
  } else {
    if (field.type === 'textarea') label.className = 'wide'
    if (field.type === 'id') input.readOnly = true
    if (field.max && !field.choices) input.maxLength = field.max
    input.value = value ?? ''
    input.required = !field.optional
    label.append(input)
  }
  input.addEventListener('input', () => {
    const next =
      field.type === 'checkbox'
        ? input.checked
        : field.type === 'number'
          ? Number(input.value)
          : input.value
    setValue(rows, index, field.key, next)
    changed()
  })
  return label
}

function focusEntry(index, key) {
  const entry = fields.children[index]
  if (!entry) return
  const inputs = [...entry.querySelectorAll('input,textarea,select')]
  const input = inputs.find((node) => node.name === key) || inputs.find((node) => !node.readOnly)
  input?.focus({ preventScroll: true })
  input?.scrollIntoView({ block: 'center' })
}

function render(section, jump = false) {
  current = section
  for (const item of select('nav').children) {
    if (item.dataset.key === section.key) item.setAttribute('aria-current', 'true')
    else item.removeAttribute('aria-current')
  }
  select('h1').textContent = section.label
  select('#note').textContent = section.note
  fields.replaceChildren()
  const rows = records(data, section)
  if (rows.length === 0)
    fields.append(element('p', 'No vacancies listed. Applicants can still register their interest.'))
  for (const [i] of rows.entries()) {
    const group = element('fieldset')
    const legend = element('legend', section.item ? section.item + ' ' + (i + 1) : section.label)
    group.append(legend)
    const grid = element('div')
    grid.className = 'grid'
    for (const field of section.fields) grid.append(control(rows, i, field))
    group.append(grid)
    if (section.item) {
      const actions = element('div')
      actions.className = 'actions'
      const move = (to) => {
        const [row] = rows.splice(i, 1)
        rows.splice(to, 0, row)
        changed()
        render(section)
        focusEntry(to)
      }
      if (i > 0) actions.append(button('Move up', () => move(i - 1)))
      if (i < rows.length - 1) actions.append(button('Move down', () => move(i + 1)))
      if (rows.length > section.min) {
        const remove = button('Remove', () => {
          if (!confirm('Remove ' + section.item + ' ' + (i + 1) + ' from these edits?')) return
          rows.splice(i, 1)
          changed()
          render(section)
          if (rows.length) focusEntry(Math.min(i, rows.length - 1))
          else add.focus()
        })
        remove.className = 'remove'
        actions.append(remove)
      }
      if (actions.childElementCount) group.append(actions)
    }
    fields.append(group)
  }
  add.hidden = !section.item || rows.length >= 100
  add.textContent = '+ Add ' + section.item
  if (jump) {
    select('h1').focus({ preventScroll: true })
    select('h1').scrollIntoView({ block: 'start' })
  }
}

add.addEventListener('click', () => {
  const rows = records(data, current)
  const first = current.fields[0].key
  rows.push(first === '0' ? [] : first === '' ? '' : {})
  for (const field of current.fields) {
    const value =
      field.type === 'checkbox'
        ? false
        : field.type === 'id'
          ? crypto.randomUUID()
          : (field.choices?.[0] ?? '')
    setValue(rows, rows.length - 1, field.key, value)
  }
  changed()
  render(current)
  focusEntry(rows.length - 1)
})

function showIssue(issue) {
  announce(issue.message, true)
  const section = sections.find((s) => s.key === issue.section)
  if (data && section) {
    render(section)
    focusEntry(issue.index, issue.field)
  }
}

async function request(path, body) {
  main.inert = true
  save.disabled = true
  try {
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
    if (revision) headers['If-Match'] = revision
    const response = await fetch(path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'error',
    })
    const result = await response.json()
    main.inert = false
    if (!response.ok) return showIssue(result)
    data = result.data
    revision = response.headers.get('ETag')
    dirty = false
    main.hidden = false
    render(current ?? sections[0])
    announce(path === '/save' ? 'Saved locally. Rebuild to publish.' : 'Local editor ready')
  } catch {
    announce('Could not reach the editor. Check the terminal, then try again.', true)
  } finally {
    main.inert = false
    save.disabled = !dirty
  }
}

save.addEventListener('click', () => {
  const issue = validate(structuredClone(data))
  if (issue) return showIssue(issue)
  announce('Saving…')
  request('/save', data)
})

for (const section of sections) {
  const item = button(section.label, () => render(section, true))
  item.dataset.key = section.key
  select('nav').append(item)
}
window.addEventListener('beforeunload', (event) => {
  if (!dirty) return
  event.preventDefault()
  event.returnValue = true
})
if (token) request('/load', {})
else announce('Open the private link printed by npm run content.', true)
