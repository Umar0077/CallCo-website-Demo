import type { Post } from '@/shared/blog'

export const carePosts = [
  {
    slug: 'better-call-handovers',
    title: 'The art of a seamless call handover',
    category: 'Customer care',
    summary: 'A customer should only have to tell their story once. Here’s what to share with the next agent before you transfer a call.',
    intro: 'Imagine spending ten minutes on the phone tracking down the missing legs of a dining table. You’ve emptied the carton, checked the packing list and asked next door. The agent puts you through to dispatch. A friendly voice asks whether you’ve looked inside the box.',
    sections: [
      {
        heading: 'Work out what the next person can do',
        paragraphs: [
          'Before you reach for the transfer button, finish this sentence in your head. “I need someone who can…” The answer tells you where to send the call and gives you a reason you can explain to the customer.',
          'In this case, the packing list mentions two cartons. The tracking page shows a single delivery. Someone with access to the dispatch records can check whether both cartons left the warehouse together.',
          'Tell the customer what you’ve spotted. Ask if you can put them on hold briefly while you bring a colleague up to speed.',
        ],
      },
      {
        heading: 'Give your colleague a useful first question',
        paragraphs: [
          'A note that says “missing parts” leaves several possibilities open. Your colleague might start looking up replacement legs while a second carton is already on its way. Write down the details that would change their next move.',
        ],
        steps: [
          'Lead with the customer’s question. When can they expect the table legs?',
          'Include the strongest clue. The carton they received is marked one of two.',
          'Summarise the checks already made. The customer has searched the packaging and checked with neighbours.',
          'Name the open task. Look for a separate tracking reference for carton two.',
        ],
      },
      {
        heading: 'Let the customer hear the handover',
        paragraphs: [
          'If your phone system lets you speak to a colleague first, check that they can see the order and take the enquiry. Then bring the customer back into the conversation and introduce the person who’s joining.',
          'Give the receiving agent room to speak before you leave. A first sentence that picks up a specific detail lets the caller hear that their account made it across.',
        ],
        example: 'I understand you’ve got the tabletop in carton one. I’ll check where carton two was last scanned.',
      },
      {
        heading: 'Have a plan for a busy line',
        paragraphs: [
          'If dispatch is busy, return to the customer while you still have them on the line. Explain who you tried and offer the options you can actually arrange.',
          'For a follow-up, put the agreed contact method and timing alongside the open question in your note. Read it once from your colleague’s point of view. Could you make that call knowing exactly what to check first?',
        ],
      },
    ],
  },
  {
    slug: 'listening-on-a-call',
    title: 'What did the caller mean by “again”?',
    category: 'Customer care',
    summary: 'Practise picking up one revealing word, reflecting it back and giving the caller space to explain.',
    intro: '“I can’t get into the workshop again.” You’ve just heard a sentence that could send you down two different paths. Perhaps the joining link has failed for the second week running. Perhaps the caller enjoyed yesterday’s session and wants to watch the recording.',
    sections: [
      {
        heading: 'Catch the word that leaves you guessing',
        paragraphs: [
          'On a busy line, it’s tempting to start searching for joining instructions as soon as you hear “can’t get in”. Give the caller time to finish. The smallest word in the last part of a sentence can change the help they need.',
          'Listen for words like “again”, “still” or “only”. Each hints at a story you’ve heard just part of. A caller who says they can “only see the slides” might be expecting a video, a chat window or the speaker’s notes.',
          'Pick the phrase that opens up the most plausible explanations. Keep the caller’s wording fresh in your mind while you decide what to ask.',
        ],
      },
      {
        heading: 'Reflect the phrase and leave a pause',
        paragraphs: [
          'Use a few of the caller’s own words in a short question. Keep your voice curious, especially if they sound frustrated. Repeating “again?” on its own can sound like a judgement.',
          'Once you’ve asked, wait for the answer. Let the caller use the silence to find the words. If you start listing possible answers straight away, they may spend their next turn explaining why each guess misses the point.',
        ],
        example: 'You mentioned getting into the workshop again. What were you hoping to do today?',
      },
      {
        heading: 'Use the answer straight away',
        paragraphs: [
          'Suppose the caller says they’re trying to revisit the part about making a chart. You now have a much narrower question. Ask which session they attended so you can check what materials the organiser has made available.',
          'If they say the link failed last week too, ask what happened when they opened it today. The same opening sentence has led you to a different next step.',
        ],
      },
      {
        heading: 'Try it with a colleague',
        paragraphs: [
          'Take turns playing the caller. Start with “I’m still getting the reminders”. Privately choose a reason, such as a cancelled booking or a change to how often the reminders should arrive.',
          'Ask your partner to reflect one phrase and pause. After the exchange, compare what they first thought you meant with what they learnt by listening. Try the same opening again with a new reason.',
        ],
      },
    ],
  },
  {
    slug: 'closing-a-call',
    title: 'Who will call back, and when?',
    category: 'Customer care',
    summary: 'Close a support call with a named team, a realistic update time and a clear plan if the answer takes longer.',
    intro: 'A choir organiser has a room booking for Thursday. The group has grown, and they need a bigger space. When the call ends, the organiser has one immediate decision to make. Can they send the rehearsal details to the singers tonight?',
    sections: [
      {
        heading: 'Find out when the answer matters',
        paragraphs: [
          'Ask when the organiser needs to contact the choir. You might learn that several singers travel from out of town and will set off early on Thursday. An answer on Thursday afternoon would leave them guessing where to go.',
          'Check what the bookings team can do within that window. If the organiser hopes to send the details tonight and the team can only reply tomorrow, say so while there’s still time to discuss a backup plan.',
        ],
        example: 'When do you need to send everyone the room details?',
      },
      {
        heading: 'Make the next update easy to recognise',
        paragraphs: [
          '“We’ll be in touch” leaves the organiser watching both their inbox and their phone. Tell them which team will contact them, how the message will arrive and when they can expect it.',
          'Check that the team can meet the time you’re about to give. For callers in another time zone, say which local time you mean. Mention the day as well so a late evening conversation leaves no doubt about the deadline.',
          'If the team can commit to an update while room availability is still uncertain, explain what that update will cover.',
        ],
        example: 'The bookings team will email you by noon on Wednesday, even if they’re still waiting for the larger room to be confirmed.',
      },
      {
        heading: 'Check what the customer can safely plan around',
        paragraphs: [
          'Look at the existing reservation. If the original room is still booked, tell the organiser. Check whether requesting a move affects that booking and explain any decision they still need to make.',
          'Give the caller a moment to respond. They might ask whether they should tell the singers to meet at the usual entrance. That question can uncover one last detail worth checking before you finish.',
        ],
      },
      {
        heading: 'Put the promise where the team will see it',
        paragraphs: [
          'Use the team’s usual follow-up system to record the commitment. A colleague opening the request on Wednesday morning should be able to tell what needs doing at a glance.',
        ],
        steps: [
          'Assign the room enquiry to the team that agreed to handle it.',
          'Record the Wednesday deadline and the agreed contact method.',
          'Include the organiser’s reason for needing an early answer.',
          'Set a reminder to send the update even if the room request is still open.',
        ],
      },
    ],
  },
] satisfies Post[]
