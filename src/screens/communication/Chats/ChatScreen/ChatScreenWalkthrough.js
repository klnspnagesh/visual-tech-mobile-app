const T = {
  WELCOME_TITLE: 'Welcome',
  WELCOME_BODY:
    'This is a chat about a work order. This short tutorial shows you around. Tap Next to move through it, or the X to close it.',
  HEADER_TITLE: 'Chat details',
  HEADER_BODY: 'The work order this chat is about, and your name.',
  SEARCH_TITLE: 'Search messages',
  SEARCH_BODY: 'Type to show only the messages that contain your text.',
  MESSAGES_TITLE: 'Messages',
  MESSAGES_BODY:
    'The conversation, newest at the bottom. Your messages are on the left, everyone else’s on the right. Tap a link in a message to open it.',
  COMPOSE_TITLE: 'Send a message',
  COMPOSE_BODY:
    'Type your message and tap send. Tap the paperclip to send a JPG or PNG photo, a PDF or an MP4 video from your device.',
};

export const CHAT_TOUR_ID = 'mobile_chat';

// Each step with `target` is found through useWalkthroughTarget(CHAT_TOUR_ID, id):
// the header step in ChatScreenHeader, the rest in ChatScreen.
export const CHAT_WALKTHROUGH_STEPS = [
  {id: 'welcome', title: T.WELCOME_TITLE, body: T.WELCOME_BODY},
  {id: 'header', target: true, title: T.HEADER_TITLE, body: T.HEADER_BODY},
  {id: 'search', target: true, title: T.SEARCH_TITLE, body: T.SEARCH_BODY},
  {id: 'messages', target: true, title: T.MESSAGES_TITLE, body: T.MESSAGES_BODY},
  {id: 'compose', target: true, title: T.COMPOSE_TITLE, body: T.COMPOSE_BODY},
];
