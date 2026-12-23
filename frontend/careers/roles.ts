type RoleGuide = { summary: string; tip: string }

// Use the existing interest names as keys. Editors can reorder or retire an
// interest in the CMS without moving its instructions to a different role.
export const guides = new Map<string, RoleGuide>([
  ['Call Center Agent', {
    summary: 'Introduce the reason for a call, give the other person room to respond and agree on what should happen next.',
    tip: 'Tell us about a time you explained something clearly to someone who was in a hurry.',
  }],
  ['Customer Service Representative', {
    summary: 'Listen for the issue behind a question, check what has already happened and help the caller find an answer or the right colleague.',
    tip: 'Describe how you handled a repeated request or a frustrated customer.',
  }],
  ['ACA Agent', {
    summary: 'An ACA agent may be the first person a caller speaks with. This first-contact role is sometimes called a fronter. It involves introducing the purpose of the call, listening carefully and passing relevant questions to the appropriate team.',
    tip: 'Mention any previous ACA work, how long you did it and whether you handled introductions, transfers or callbacks. Some campaigns require prior experience.',
  }],
  ['Sales Representative', {
    summary: 'Learn why a prospect is interested, explain the approved offer and keep a record of the conversation so the next contact is relevant.',
    tip: 'Describe one enquiry you followed from the first call to a decision. Include any customer management software you used.',
  }],
  ['Human Resources', {
    summary: 'Help applicants move from an initial enquiry to the next stage. Tasks can include reviewing CVs, arranging interviews and keeping candidates informed when a schedule changes.',
    tip: 'Tell us how you keep track of several candidates or appointments at once.',
  }],
  ['Amazon Virtual Assistant', {
    summary: 'Support a seller with recurring online tasks. The work can involve checking product details, keeping records organised and bringing unclear instructions back to the seller.',
    tip: 'Share an example of a spreadsheet, product list or task tracker you maintained. Describe the work without including a client’s private information.',
  }],
])
