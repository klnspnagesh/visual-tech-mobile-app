// The work order header menu's "Customer survey" item. Shown only when the
// user has BOTH the Visual Tech Survey package (login packageAccess.hasSurvey)
// and the role permission; otherwise it is not rendered at all (no disabled
// button). The middleware enforces the same package on GetKioskSurveys.
import React from 'react';
import { Pressable, Text } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRolePermission } from '../../../utils/rolePermissions';
import { CUSTOMER_SURVEY_PERMISSION } from '../../../utils/constants';
import { work_order_test_ids } from '../../../utils/AutomationTestId';
import Colors from '../../../utils/Colors';
import { theme } from '../../../theme';
import { SURVEY_KIOSK } from '../surveyKioskStrings';
import { useSubscribedPackagesStore } from '../../../store/globalStore';
import { useRenamedText } from '../../../Hooks/usePageNames';

/** True when the logged-in user's packages include Visual Tech Survey. */
export const useHasSurveyPackage = () => {
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
  return subscribedPackages?.hasSurvey === true;
};

export default function CustomerSurveyMenuItem({ onPress, style, textStyle }) {
  const hasPackage = useHasSurveyPackage();
  const allowed = useRolePermission(CUSTOMER_SURVEY_PERMISSION);
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  if (!hasPackage || !allowed) return null;
  const id = work_order_test_ids.work_order_header_customer_survey;
  return (
    <Pressable
      testID={id}
      accessible={true}
      accessibilityLabel={id}
      accessibilityRole="button"
      onPress={onPress}
      style={style}>
      <Icon name="clipboard-outline" size={theme.iconSize.px22} color={Colors.black3} />
      <Text style={textStyle}>{rt(SURVEY_KIOSK.ACTION)}</Text>
    </Pressable>
  );
}
