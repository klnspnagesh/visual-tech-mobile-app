const T = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'Communication lists your chats and emails. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  PROFILE_TITLE: 'Your menu',
  PROFILE_BODY: 'Tap your picture to open the settings menu.',
  SEARCH_TITLE: 'Search',
  SEARCH_BODY:
    'Type at least 3 letters to find a chat by name or an email by its sender.',
  DAY_TITLE: 'Grouped by day',
  DAY_BODY: 'Conversations are grouped by day: Today, Yesterday, then by date.',
  CONVERSATION_TITLE: 'Conversation',
  CONVERSATION_BODY:
    'Each row shows who it’s with, the subject or last message, and when. Tap a chat to open it.',
};

export const COMMUNICATION_TOUR_ID = 'mobile_communication';

// Each step with `target` is found through
// useWalkthroughTarget(COMMUNICATION_TOUR_ID, id). The profile step lives in
// the shared Header (registered through its walkthroughTourId prop), the day
// and conversation steps in CommunicationList / CommunicationRenderItem and
// match the topmost one on screen. With no conversations those are skipped.
export const COMMUNICATION_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'profile', target: true, title: T.PROFILE_TITLE, body: T.PROFILE_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'day', target: true, title: T.DAY_TITLE, body: T.DAY_BODY},
  {id: 'conversation', target: true, title: T.CONVERSATION_TITLE, body: T.CONVERSATION_BODY},
];
