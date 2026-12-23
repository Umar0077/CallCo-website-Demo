// Both editors and the server use the same fields and validation rules.
/** @param {{ choices?: string[], optional?: boolean }} [options] */
const field = (key, label, max = 100, type = 'text', options = {}) => ({
  key,
  label,
  type,
  max,
  ...options,
})
const paragraph = (key, label, max = 1000) => field(key, label, max, 'textarea')
const select = (key, label, choices) => field(key, label, 80, 'select', { choices })
const title = field('title', 'Title', 100)

export const sections = [
  {
    key: 'jobs',
    label: 'Vacancies',
    item: 'vacancy',
    min: 0,
    unique: ['id', 'title'],
    note: 'Only approved vacancies appear on Careers. They stay open through the deadline in Pakistan. Include pay only when confirmed.',
    fields: [
      field('id', 'Reference', 80, 'id'),
      title,
      field('category', 'Category', 50),
      field('location', 'Location'),
      select('arrangement', 'Work arrangement', ['Office based', 'Remote', 'Hybrid']),
      field('shift', 'Shift'),
      field('experience', 'Required experience', 200),
      field('deadline', 'Application deadline', 10, 'date', { optional: true }),
      field('salary', 'Confirmed salary', 100, 'text', { optional: true }),
      field('verified', 'I confirm this vacancy is approved for publication', 0, 'checkbox'),
    ],
  },
  {
    key: 'interests',
    label: 'Career interests',
    item: 'interest',
    min: 1,
    unique: [''],
    note: 'These choices appear in the expression of interest form. Add specific vacancies separately.',
    fields: [field('', 'Area of interest', 150)],
  },
  {
    key: 'services',
    label: 'Services',
    item: 'service',
    min: 1,
    unique: ['title'],
    note: 'Use approved services only. Reordering changes numbered links to the Services page.',
    fields: [
      title,
      select('icon', 'Illustration', ['headphones', 'phone', 'network']),
      paragraph('summary', 'Homepage summary', 220),
      paragraph('details', 'Service details'),
    ],
  },
  {
    key: 'campaigns',
    label: 'Campaigns',
    item: 'campaign',
    min: 1,
    unique: ['title', 'short'],
    note: 'The directory groups campaigns by category. Use the same spelling for matching groups.',
    fields: [
      title,
      field('short', 'Short name', 60),
      field('category', 'Category', 50),
      select('icon', 'Symbol', ['heart', 'shield', 'activity', 'hospital', 'store', 'users']),
      paragraph('text', 'Description', 400),
    ],
  },
  {
    key: 'company',
    label: 'Company',
    note: 'The office address appears in full. Use a concise place name for the map.',
    fields: [
      field('name', 'Company name'),
      field('partner', 'Powered by'),
      field('city', 'City'),
      field('country', 'Country'),
      field('founded', 'Year founded', 4, 'number'),
      field('email', 'Primary email', 254, 'email'),
      paragraph('address', 'Office address', 300),
      field('map', 'Map search', 240),
    ],
  },
  {
    key: 'phones',
    label: 'Phone numbers',
    item: 'number',
    min: 1,
    unique: [''],
    note: 'The first number receives phone and WhatsApp inquiries. Include the country code, for example +92 339 2014408.',
    fields: [field('', 'International number', 30, 'tel')],
  },
  {
    key: 'socials',
    label: 'Social links',
    note: 'Use the direct HTTPS profile address for each platform.',
    fields: ['Facebook', 'LinkedIn', 'Instagram'].map((name) => field(name, name, 250, 'url')),
  },
  {
    key: 'home',
    label: 'Homepage',
    note: 'Keep each headline line short and check it on a phone after changes.',
    fields: [0, 1, 2]
      .map((i) => field('headline.' + i, 'Headline line ' + (i + 1), 34))
      .concat([
        paragraph('description', 'Hero introduction', 350),
        field('about', 'About heading'),
        paragraph('intro', 'Company introduction', 500),
        field('careers', 'Life at CallCo teaser heading'),
        field('closing', 'Closing heading'),
      ]),
  },
  {
    key: 'process',
    label: 'Process',
    item: 'step',
    min: 1,
    unique: ['0'],
    note: 'These steps describe a possible campaign plan.',
    fields: [field('0', 'Step title'), paragraph('1', 'Description', 400)],
  },
  {
    key: 'gallery',
    label: 'Images',
    item: 'image',
    min: 3,
    unique: ['src'],
    note: 'Keep at least three images. The first three also appear on other pages. Describe each photo for visitors using screen readers.',
    fields: [field('src', 'Local image path', 110), title, paragraph('alt', 'Alternative text', 300)],
  },
  {
    key: 'faq',
    label: 'Careers FAQ',
    item: 'question',
    min: 1,
    unique: ['0'],
    note: 'Use the applicant’s perspective for questions and plain language for answers.',
    fields: [field('0', 'Question', 200), paragraph('1', 'Answer', 800)],
  },
]

export function records(data, section) {
  if (section.item) return data[section.key]
  return [section.key === 'company' ? data : data[section.key]]
}

export function getValue(record, key) {
  if (!key) return record
  if (key.startsWith('headline.')) return record.headline[key.at(-1)]
  return record[key]
}

export function setValue(rows, index, key, value) {
  if (!key) rows[index] = value
  else if (key.startsWith('headline.')) rows[index].headline[key.at(-1)] = value
  else rows[index][key] = value
}

function exactKeys(obj, permitted) {
  return (
    obj &&
    typeof obj === 'object' &&
    !Array.isArray(obj) &&
    Object.keys(obj).every((key) => permitted.includes(key))
  )
}

function validProfile(value, platform) {
  try {
    const url = new URL(value)
    const domain = platform.toLowerCase() + '.com'
    return (
      url.protocol === 'https:' &&
      [domain, 'www.' + domain].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash &&
      (platform === 'LinkedIn' ? /^\/company\/[a-z0-9_.-]+\/?$/i : /^\/[a-z0-9_.-]+\/?$/i).test(
        url.pathname,
      )
    )
  } catch {
    return false
  }
}

export function isImagePath(value) {
  return (
    typeof value === 'string' &&
    (/^\/images\/[a-z0-9_-]+\.(?:webp|avif|png|jpe?g)$/i.test(value) ||
      /^\/media\/[a-f0-9]{64}\.webp$/.test(value))
  )
}

function problem(value, field) {
  if (field.type === 'checkbox') return typeof value === 'boolean' ? null : 'Choose a verification status.'
  if (field.type === 'number')
    return Number.isInteger(value) && value >= 1800 && value <= new Date().getFullYear()
      ? null
      : 'Enter a valid founding year.'
  if (field.optional && (value === undefined || value === '')) return null
  if (typeof value !== 'string' || !value.trim()) return 'Enter a value.'
  if (value.length > field.max) return 'Use at most ' + field.max + ' characters.'
  if (/[\x00-\x1f\x7f<>]/.test(value)) return 'Use a single paragraph of plain text without angle brackets.'
  if (field.choices && !field.choices.includes(value)) return 'Choose one of the available options.'
  if (field.type === 'id' && !/^[a-z0-9_-]+$/i.test(value))
    return 'Use letters, numbers, underscores or hyphens.'
  if (field.type === 'email' && !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value))
    return 'Enter a valid email address.'
  if (field.type === 'url' && !validProfile(value, field.key))
    return 'Enter a direct HTTPS profile URL without tracking parameters.'
  if (field.type === 'tel' && !/^\+[1-9]\d{6,14}$/.test(value.replaceAll(' ', '')))
    return 'Use + followed by the country code and phone number.'
  if (
    field.type === 'date' &&
    (!/^\d{4}-\d\d-\d\d$/.test(value) ||
      !Number.isFinite(Date.parse(value)) ||
      new Date(value).toISOString().slice(0, 10) !== value)
  )
    return 'Choose a valid date.'
  if (field.key === 'src' && !isImagePath(value))
    return 'Choose an uploaded image or a local image such as /images/agent.webp.'
  if (field.key === 'category' && /^(all|saved)$/i.test(value)) return 'Choose a specific category.'
}

// Validate the complete replacement, including fields hidden by the current view.
export function validate(data) {
  const rootKeys = sections.flatMap((section) =>
    section.key === 'company' ? section.fields.map((f) => f.key) : [section.key],
  )
  if (!exactKeys(data, rootKeys)) return { message: 'Unexpected content structure.' }
  for (const section of sections) {
    const rows = records(data, section)
    const fail = (message, index, field) => ({ section: section.key, message, index, field })
    if (!Array.isArray(rows) || rows.length < section.min || rows.length > 100)
      return fail('Check the number of entries.')
    const seen = new Set()
    for (const [index, row] of rows.entries()) {
      const firstKey = section.fields[0].key
      if (firstKey === '0') {
        if (!Array.isArray(row) || row.length !== 2) return fail('Each entry needs two parts.', index)
      } else if (firstKey && section.key !== 'company') {
        if (
          !exactKeys(
            row,
            section.fields.map((f) => f.key.split('.')[0]),
          )
        )
          return fail('Unexpected fields.', index)
        if (section.key === 'home' && (!Array.isArray(row.headline) || row.headline.length !== 3))
          return fail('Provide three headline lines.', index)
      }
      for (const field of section.fields) {
        const raw = getValue(row, field.key)
        const value = typeof raw === 'string' ? raw.trim() : raw
        const message = problem(value, field)
        if (message) return fail(field.label + ' • ' + message, index, field.key)
        if (
          (section.key === 'interests' || (section.key === 'jobs' && field.key === 'title')) &&
          /^general interest$/i.test(value)
        ) {
          return fail('General interest is already available. Choose a specific role.', index, field.key)
        }
        if (section.unique?.includes(field.key)) {
          const id =
            field.key + '/' + (field.type === 'tel' ? value.replaceAll(' ', '') : value.toLowerCase())
          if (seen.has(id)) return fail(field.label + ' must be unique.', index, field.key)
          seen.add(id)
        }
        if (field.optional && !value) delete row[field.key]
        else setValue(rows, index, field.key, value)
      }
    }
  }
}
