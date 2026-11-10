import Colors from './Colors';
import Acknowledge from '../assets/Images/wo_status_icons/wo_status_acknowledge.svg';
import Archived from '../assets/Images/wo_status_icons/wo_status_archived.svg';
import Calendar from '../assets/Images/wo_status_icons/wo_status_calendar.svg';
import Cancelled from '../assets/Images/wo_status_icons/wo_status_cancelled.svg';
import Completed from '../assets/Images/wo_status_icons/wo_status_completed.svg';
import Delayed from '../assets/Images/wo_status_icons/wo_status_delayed.svg';
import Departed from '../assets/Images/wo_status_icons/wo_status_departed.svg';
import Dispatched from '../assets/Images/wo_status_icons/wo_status_dispatched.svg';
import Document from '../assets/Images/wo_status_icons/wo_status_document.svg';
import DocumentCheck from '../assets/Images/wo_status_icons/wo_status_document_check.svg';
import Estimate from '../assets/Images/wo_status_icons/wo_status_estimate.svg';
import Invoice from '../assets/Images/wo_status_icons/wo_status_invoice.svg';
import Lunch from '../assets/Images/wo_status_icons/wo_status_lunch.svg';
import Notify from '../assets/Images/wo_status_icons/wo_status_notify.svg';
import OnSite from '../assets/Images/wo_status_icons/wo_status_on_site.svg';
import OnTheWay from '../assets/Images/wo_status_icons/wo_status_on_the_way.svg';
import PartsBox from '../assets/Images/wo_status_icons/wo_status_parts_box.svg';
import PartsNeeded from '../assets/Images/wo_status_icons/wo_status_parts_needed.svg';
import Resumed from '../assets/Images/wo_status_icons/wo_status_resumed.svg';
import Scheduled from '../assets/Images/wo_status_icons/wo_status_scheduled.svg';
import Started from '../assets/Images/wo_status_icons/wo_status_started.svg';
import StatusFlag from '../assets/Images/wo_status_icons/wo_status_status.svg';
import Suspend from '../assets/Images/wo_status_icons/wo_status_suspend.svg';
import Travel from '../assets/Images/wo_status_icons/wo_status_travel.svg';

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
 * 'Completed' before 'complete'). Anything unmatched gets the generic status flag.
 * The SVGs draw with currentColor, so the colour goes on the `color` prop.
 * Placeholder until the API supplies icons.
 */
const EXACT_MATCHES = {
  completed: { Icon: Completed, color: GREEN },
  done: { Icon: Completed, color: GREEN },
  compl: { Icon: Departed, color: BLUE },
};

const KEYWORD_RULES = [
  { keywords: ['shop complete'], Icon: DocumentCheck, color: BLUE },
  { keywords: ['shop open', 'deliver', 'pickup'], Icon: Document, color: BLUE },
  { keywords: ['parts needed', 'repair'], Icon: PartsNeeded, color: BLUE },
  { keywords: ['parts on order', 'parts in', 'backorder', 'order'], Icon: PartsBox, color: BLUE },
  { keywords: ['complete', 'invoice', 'closed'], Icon: Invoice, color: GREEN },
  { keywords: ['cancel'], Icon: Cancelled, color: RED },
  { keywords: ['resume', 'reopen', 'undo'], Icon: Resumed, color: ORANGE },
  { keywords: ['unscheduled', 'rescheduled', 'open', /\bnew\b/, 'to do'], Icon: Calendar, color: ORANGE },
  { keywords: ['scheduled'], Icon: Scheduled, color: GREEN },
  { keywords: ['estimate'], Icon: Estimate, color: BLUE },
  { keywords: ['delay', 'quote', 'review', 'awaiting', 'waiting', 'pending'], Icon: Delayed, color: RED },
  { keywords: ['suspend', 'pause', 'hold'], Icon: Suspend, color: RED },
  { keywords: ['dispatch', 'assign'], Icon: Dispatched, color: GREEN },
  { keywords: ['acknowledge'], Icon: Acknowledge, color: GREEN },
  { keywords: ['on the way', 'en route', 'route'], Icon: OnTheWay, color: BLUE },
  { keywords: ['travel', 'driving'], Icon: Travel, color: BLUE },
  { keywords: ['on site', 'onsite', 'arrived'], Icon: OnSite, color: BLUE },
  { keywords: ['start', 'progress', 'working'], Icon: Started, color: BLUE },
  { keywords: ['lunch', 'break', 'meal'], Icon: Lunch, color: ORANGE },
  { keywords: ['depart'], Icon: Departed, color: BLUE },
  { keywords: ['archive'], Icon: Archived, color: BLUE },
  { keywords: ['notif'], Icon: Notify, color: BLUE },
];

const FALLBACK = { Icon: StatusFlag, color: BLUE };

// 'CLT-Parts In' -> 'parts in'. Only an upper-case code is a prefix, so 'Re-Open' keeps its 're-'.
const normalizeStatus = status =>
  String(status ?? '')
    .trim()
    .replace(/^[A-Z]{2,4}-(?=\S)/, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');

const matchesKeyword = (name, keyword) =>
  keyword instanceof RegExp ? keyword.test(name) : name.includes(keyword);

/** { Icon, color } for a status name; the generic status flag when nothing matches. */
export const getWoStatusIcon = status => {
  const name = normalizeStatus(status);
  if (EXACT_MATCHES[name]) return EXACT_MATCHES[name];
  return (
    KEYWORD_RULES.find(rule => rule.keywords.some(keyword => matchesKeyword(name, keyword))) ||
    FALLBACK
  );
};
