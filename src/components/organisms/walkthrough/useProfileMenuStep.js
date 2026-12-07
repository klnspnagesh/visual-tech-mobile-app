import {useMemo} from 'react';
import Strings from '../../../utils/Strings';
import {useRolePermission} from '../../../utils/rolePermissions';
import {useSubscribedPackagesStore} from '../../../store/globalStore';
import {useWalkthroughStore} from '../../../store/walkthroughStore';
import useIsConnected from '../../atoms/useIsConnected';
import {useCanOpenSurveyForms} from '../../../screens/survey/SurveyFormsScreen';
import {SURVEY_FORMS as SURVEY_FORMS_TEXT} from '../../../screens/survey/surveyKioskStrings';
import {PROFILE_MENU_WALKTHROUGH as T, WALKTHROUGH_LABELS} from './walkthroughText';

/**
 * The "Your menu" step (id 'profile', the header's profile picture) lists what
 * the settings drawer (SettingsDrawerContent) shows this user, in its order and
 * with its labels. Keep the two alike when the drawer changes.
 *
 * clock: Clock In / Clock Out shows (the drawer got the clock text from the server).
 * survey: Survey Forms shows (useCanOpenSurveyForms).
 * ai: the Show AI Assistant Button switch shows (online, AI package, aiAssistant.view).
 */
export const profileMenuBody = ({clock = true, survey = false, ai = false} = {}) => {
  const items = [
    // T.CLOCK,
    clock && T.CLOCK,
    Strings.CHANGEPSWD,
    Strings.TIMELOG,
    Strings.TRANSACTIONLOG,
    survey && SURVEY_FORMS_TEXT.TITLE,
    T.THIRD_PARTY_SYNC,
    T.OFFLINE_SYNC,
    Strings.REPORTABUG,
    Strings.TEXT_ICON_SETTING,
    WALKTHROUGH_LABELS.MENU_TITLE,
    ai && Strings.SHOW_AI_BUTTON,
    Strings.PIN_MANAGER_MODAL,
    Strings.LOGOUT,
  ].filter(Boolean);
  const list = `${items.slice(0, -1).join(', ')} ${T.AND} ${items[items.length - 1]}`;
  return T.BODY.replace('{items}', list);
};

/** The profile step's text for this user, from the same checks the drawer makes. */
export const useProfileMenuBody = () => {
  const survey = useCanOpenSurveyForms();
  const isConnected = useIsConnected();
  const hasAI = useSubscribedPackagesStore(state => !!state.subscribedPackages?.hasAI);
  const canViewAi = useRolePermission('aiAssistant.view');
  const ai = !!(isConnected && hasAI && canViewAi);
  // What the drawer last showed; before it has fetched the clock text, only
  // online (the fetch needs a connection).
  const drawerClockShown = useWalkthroughStore(state => state.drawerClockShown);
  const clock = drawerClockShown ?? isConnected;
  // return useMemo(() => profileMenuBody({survey: !!survey, ai}), [survey, ai]);
  return useMemo(() => profileMenuBody({clock: !!clock, survey: !!survey, ai}), [clock, survey, ai]);
};

/** steps with the 'profile' step's text replaced by body. */
export const withProfileMenuBody = (steps, body) =>
  (steps || []).map(step => (step.id === 'profile' ? {...step, body} : step));
