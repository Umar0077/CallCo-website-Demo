import type { Post } from '@/shared/blog'

export const fieldPosts = [
  {
    slug: 'campaign-brief',
    title: 'A callback brief on one page',
    category: 'Campaigns',
    summary: 'Give callers a one-page guide to who expects a call, what they can offer and where each request goes next.',
    intro:
      'Imagine you run a furniture showroom. Someone has asked for a call about a sofa, and the colleague who spoke to them has gone home. What would you want the evening team to know before they pick up the phone? Those details belong on the first page of your campaign brief.',
    sections: [
      {
        heading: 'Start with the promise',
        paragraphs: [
          'Look at the words beside the callback button on your website. If the button says “Arrange a viewing”, the customer has a good reason to expect help choosing a time. Put that promise at the top of the page so the opening question follows naturally.',
          'Underneath, describe who enters the call list. For this example, include people who asked for a callback about a viewing. Skip anyone who has already booked a slot online. Say where the caller can check the latest booking status.',
        ],
        example: 'Help each customer who requested a callback find a time to see their chosen sofa in the showroom.',
      },
      {
        heading: 'Give the caller room to decide',
        paragraphs: [
          'Use the middle of the page for decisions a caller can make during the conversation. Walk through a typical request with someone who manages the diary. Ask what happens when the customer wants to see a particular fabric or needs a time outside the usual opening hours.',
        ],
        steps: [
          'Name the booking diary and the time zone it uses.',
          'List the appointments the caller can confirm straight away.',
          'Identify who can check whether a particular model is on display.',
          'Explain when to try again after a missed call and when to stop.',
        ],
      },
      {
        heading: 'Write the last note first',
        paragraphs: [
          'Reserve a strip at the bottom for call outcomes. Give each one a next action and a person or team responsible for it. A confirmed viewing might trigger a booking confirmation. A question about fabric needs a reply from the showroom.',
          'Try writing the handover note yourself. Could a colleague reading “Customer interested in blue” tell whether to book a visit, check stock or send a sample? Add the missing decision to your template.',
        ],
        example: 'Showroom team to check whether the navy sofa is on display before offering a viewing.',
      },
      {
        heading: 'Pass the page across the desk',
        paragraphs: [
          'Give the brief to a colleague and play the customer. Ask for a Saturday viewing, then mention you’ve already booked online. Notice where your colleague looks for the answer. If they need to ask you what to do, you’ve found the next edit.',
        ],
      },
    ],
  },
  {
    slug: 'first-mock-call',
    title: 'Your first mock call at home',
    category: 'Careers',
    summary: 'Practise a bookshop enquiry with a friend and learn how to recover when the caller changes the plan.',
    intro:
      'You’ve practised the greeting all morning. Then your friend picks up the phone, skips straight to “Can I collect it today?” and suddenly you’re looking for the next line. That little surprise makes a mock call worth doing. You get to practise listening while you’re still deciding what to say.',
    sections: [
      {
        heading: 'Set up a tiny bookshop',
        paragraphs: [
          'Ask a friend to sit in another room and ring you. You’ll play the person behind the counter. Your friend wants a copy of a travel guide for a trip and has seen two editions on the shop’s website.',
          'Write a few facts on a slip of paper. Keep it beside you so you can glance down while speaking. Give your friend the reason for the call and let them choose the words.',
        ],
        steps: [
          'The latest edition arrives tomorrow afternoon.',
          'The previous edition is on the shelf today.',
          'You can put a copy aside until the shop closes at six.',
        ],
      },
      {
        heading: 'Find out what “it” means',
        paragraphs: [
          'Start with a short welcome and give your friend a moment to speak. If they open with the collection question, ask which book they mean. Once you know the title, listen for a clue about why today matters.',
          'Your friend might need the newest maps, or they might be leaving town in the morning. Ask one question and wait for the answer. A quiet pause can feel surprisingly long when you’re holding a phone. Let it happen.',
        ],
        example: 'When do you need the guide for your trip?',
      },
      {
        heading: 'Change the plan halfway through',
        paragraphs: [
          'Start again. This time ask your friend to interrupt just as you offer to reserve a copy. Perhaps they’ve remembered they can only get to the shop after six. Take a breath, repeat the detail that changed and check your slip of paper.',
          'If the answer is missing, say what you’d need to check. Practise that sentence out loud. Then agree what you’ll do next and finish with a quick recap.',
        ],
        example: 'We close at six. I can ask the team whether someone else can collect it for you. Would that help?',
      },
      {
        heading: 'Ask what your friend heard',
        paragraphs: [
          'Put your notes face down. Ask your friend which edition they expect to collect and whether a copy is on hold. Compare that with what you meant. If the answers differ, practise just the closing sentence again until you both picture the same thing.',
        ],
      },
    ],
  },
  {
    slug: 'pilot-review',
    title: 'Which line tripped up the pilot?',
    category: 'Campaigns',
    summary: 'Use the replies after a confusing question to pick one script change and test it in the next round of calls.',
    intro:
      '“Very helpful, thanks.” It’s a lovely answer to hear on a call. It’s also a puzzle if you were hoping the customer would tell you how they first heard about a workshop. Before you add another prompt to the script, take a look at the question that got you there.',
    sections: [
      {
        heading: 'Read the line with its reply',
        paragraphs: [
          'Imagine a pilot for a series of evening workshops. The organiser wants to learn which local listings bring people in. Near the end of each enquiry, the caller asks “How did you find us?”',
          'Read that line aloud. It could invite feedback about the conversation. It could also be a question about directions. A person who says they followed the signs from the station has given a perfectly reasonable answer.',
          'Take a handful of anonymised examples from the pilot review. Keep the question, the reply and the next thing the caller said together. That last part is where an improvised explanation often appears.',
        ],
      },
      {
        heading: 'Choose one thing to listen for',
        paragraphs: [
          'Agree what a useful answer sounds like before rewriting anything. In this case, you want to hear where the customer first came across the workshop. “A friend told me” is useful too. Leave room for a source the organiser hadn’t thought of.',
          'Give the reviewers a short set of questions so they can compare notes on the same part of each conversation.',
        ],
        steps: [
          'Did the first reply name a source?',
          'Did the caller need to explain the question?',
          'Did the customer understand the question but struggle to remember?',
        ],
      },
      {
        heading: 'Try a more precise question',
        paragraphs: [
          'Borrow the words a caller used to clear up the confusion. Keep the new line in the same place in the script. Leave the greeting and the questions around it alone so you can follow what changes after the edit.',
        ],
        example: 'Where did you first hear about the evening workshop?',
      },
      {
        heading: 'Decide what earns a place in the script',
        paragraphs: [
          'Use the same review questions on a comparable set of workshop enquiries. Pay particular attention to the calls where the new wording still needed an explanation. What did the customer think you were asking?',
          'If customers now name a source comfortably, keep the line and write down why. If they understand it and simply can’t remember, give callers a way to record that answer and move on. Save the revised wording beside the original so the next reviewer can see exactly what changed.',
        ],
      },
    ],
  },
  {
    slug: 'customer-service-interview',
    title: 'Find your first customer service story',
    category: 'Careers',
    summary: 'Turn a real moment from college, volunteering or a family business into a clear answer about helping someone.',
    intro:
      '“Tell me about a time you helped someone who was frustrated.” If you’re preparing for your first customer service interview, you might be trying to picture yourself behind a help desk. Try picturing the last time somebody came to you because they were stuck. Where were you? What did they ask?',
    sections: [
      {
        heading: 'Look for a small turning point',
        paragraphs: [
          'Think back to a group project, a shift at a family shop or an event you helped organise. Pick a moment when something you heard changed what you did. That turn gives your answer a natural shape and shows how you listen.',
          'For a practice example, imagine you volunteered at a college exhibition. A visitor has walked across the campus twice and still can’t find the photography display. You’re about to point towards the main hall when they say they’ve just come from there.',
        ],
      },
      {
        heading: 'Slow down at the decision',
        paragraphs: [
          'You could sum up the whole episode by saying you gave directions. The interesting bit is how you found out why the first set of directions had failed. Use a sentence or two to let the interviewer follow your thinking.',
          'Here’s how that part of the exhibition example might sound. Use it to practise the structure, then choose an incident you actually remember from your own life.',
        ],
        example: 'I asked what they’d seen at the entrance. When they mentioned the stage, I realised they’d reached the other end of the hall.',
      },
      {
        heading: 'Finish where you saw the result',
        paragraphs: [
          'In the exhibition story, you might walk the visitor to the side entrance and see them join the photography tour. That’s a clear ending. If you handed them over to another volunteer, explain what you told that person and where your part ended.',
          'A modest outcome is fine. You can also mention something you’d change next time, such as marking both entrances on the map before the doors open.',
        ],
      },
      {
        heading: 'Practise with three prompts',
        paragraphs: [
          'Write these questions on a card and tell your own story to a friend. Put the card away for the second attempt. Let your friend interrupt with a follow-up question so you get used to picking up the thread again.',
        ],
        steps: [
          'What was the person trying to do?',
          'Which detail changed my mind about how to help?',
          'What happened after I acted?',
        ],
      },
    ],
  },
] satisfies Post[]
