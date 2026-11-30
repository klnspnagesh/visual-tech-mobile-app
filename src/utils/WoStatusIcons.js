import Colors from './Colors';
import Calendar from '../assets/Images/wo_status_icons/calendar-open.svg';
import Cancelled from '../assets/Images/wo_status_icons/cancelled-x-circle.svg';
import Invoice from '../assets/Images/wo_status_icons/complete-invoice-dollar.svg';
import Completed from '../assets/Images/wo_status_icons/completed-check-circle.svg';
import Delayed from '../assets/Images/wo_status_icons/delayed-traffic-light.svg';
import Dispatched from '../assets/Images/wo_status_icons/dispatched-user.svg';
import DocumentCheck from '../assets/Images/wo_status_icons/document-check.svg';
import Document from '../assets/Images/wo_status_icons/document.svg';
import OnSite from '../assets/Images/wo_status_icons/on-site-home.svg';
import OnTheWay from '../assets/Images/wo_status_icons/on-the-way-arrow.svg';
import Parts from '../assets/Images/wo_status_icons/parts-package-gears.svg';
import Resumed from '../assets/Images/wo_status_icons/resumed-undo.svg';
import Scheduled from '../assets/Images/wo_status_icons/scheduled-calendar-check.svg';
import Started from '../assets/Images/wo_status_icons/started-play.svg';

const BLUE = Colors.woStatusBlue;
const GREEN = Colors.woStatusGreen;
const RED = Colors.woStatusRed;
const ORANGE = Colors.woStatusOrange;

/**
 * Work order / activity status -> SVG icon and colour, matched by status name.
 *
 * The division prefix (CLT-, COL-, RAL-, WIN-, HOS-, ...) is ignored. Exact names are checked
 * first, then the keyword rules top to bottom; the first hit wins, so the order settles overlaps
 * ('Shop Open' before 'open', 'Reopened' before 'open', 'Unscheduled' before 'scheduled',
 * 'Completed' before 'complete'). Anything unmatched gets the generic document icon.
 * Icons are the SF set; statuses it has no icon for share the closest one.
 * The SVGs draw with currentColor, so the colour goes on the `color` prop.
 * Placeholder until the API supplies icons.
 */
const EXACT_MATCHES = {
  completed: { Icon: Completed, color: GREEN },
  done: { Icon: Completed, color: GREEN },
  compl: { Icon: OnTheWay, color: BLUE },
};

const KEYWORD_RULES = [
  { keywords: ['shop complete'], Icon: DocumentCheck, color: BLUE },
  { keywords: ['shop open', 'deliver', 'pickup'], Icon: Document, color: BLUE },
  { keywords: ['parts needed', 'repair'], Icon: Parts, color: BLUE },
  { keywords: ['parts on order', 'parts in', 'backorder', 'order'], Icon: Parts, color: BLUE },
  { keywords: ['complete', 'invoice', 'closed'], Icon: Invoice, color: GREEN },
  { keywords: ['cancel'], Icon: Cancelled, color: RED },
  { keywords: ['resume', 'reopen', 'undo'], Icon: Resumed, color: ORANGE },
  { keywords: ['unscheduled', 'rescheduled', 'open', /\bnew\b/, 'to do'], Icon: Calendar, color: ORANGE },
  { keywords: ['scheduled'], Icon: Scheduled, color: GREEN },
  { keywords: ['estimate'], Icon: Document, color: BLUE },
  { keywords: ['delay', 'quote', 'review', 'awaiting', 'waiting', 'pending'], Icon: Delayed, color: RED },
  { keywords: ['suspend', 'pause', 'hold'], Icon: Delayed, color: RED },
  { keywords: ['dispatch', 'assign'], Icon: Dispatched, color: GREEN },
  { keywords: ['acknowledge'], Icon: Completed, color: GREEN },
  { keywords: ['on the way', 'en route', 'route'], Icon: OnTheWay, color: BLUE },
  { keywords: ['travel', 'driving'], Icon: OnTheWay, color: BLUE },
  { keywords: ['on site', 'onsite', 'arrived'], Icon: OnSite, color: BLUE },
  { keywords: ['start', 'progress', 'working'], Icon: Started, color: BLUE },
  { keywords: ['lunch', 'break', 'meal'], Icon: Delayed, color: ORANGE },
  { keywords: ['depart'], Icon: OnTheWay, color: BLUE },
  { keywords: ['archive'], Icon: DocumentCheck, color: BLUE },
  { keywords: ['notif'], Icon: Document, color: BLUE },
];

const FALLBACK = { Icon: Document, color: BLUE };

// 'CLT-Parts In' -> 'parts in'. Only an upper-case code is a prefix, so 'Re-Open' keeps its 're-'.
const normalizeStatus = status =>
  String(status ?? '')
    .trim()
    .replace(/^[A-Z]{2,4}-(?=\S)/, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');

const matchesKeyword = (name, keyword) =>
  keyword instanceof RegExp ? keyword.test(name) : name.includes(keyword);

/** { Icon, color } for a status name; the generic document icon when nothing matches. */
export const getWoStatusIcon = status => {
  const name = normalizeStatus(status);
  if (EXACT_MATCHES[name]) return EXACT_MATCHES[name];
  return (
    KEYWORD_RULES.find(rule => rule.keywords.some(keyword => matchesKeyword(name, keyword))) ||
    FALLBACK
  );
};
