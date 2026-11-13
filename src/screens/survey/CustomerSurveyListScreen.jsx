// Customer survey picker, opened from a work order's header menu. Lists the
// sponsor's open surveys that have an open kiosk link (GetKioskSurveys). With
// exactly one, it opens that survey straight away. The picker is replaced by
// the survey, so "Hand back to technician" lands on the work order again.
//
// Needs the Visual Tech Survey package (login packageAccess.hasSurvey) and the
// role permission; the middleware refuses GetKioskSurveys without the package
// (`package_required: true`), and that refusal sends the tech back to the work
// order.
//
// Route params: { workOrderId, customerId, customerName }
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from 'react-native';
import KioskHeader from './components/KioskHeader';
import { useHasSurveyPackage } from './components/CustomerSurveyMenuItem';
import { SURVEY_KIOSK as S } from './surveyKioskStrings';
import { KIOSK_COLORS as C, kioskStyles as styles } from './surveyKioskStyles';
import { getKioskSurveys } from '../../services/SurveyService';
import { survey_kiosk_test_ids as ids } from '../../utils/AutomationTestId';
import { CUSTOMER_SURVEY_KIOSK, CUSTOMER_SURVEY_PERMISSION } from '../../utils/constants';
import { useRolePermission, useRolePermissionsReady } from '../../utils/rolePermissions';

const automation = id => ({ testID: id, accessible: true, accessibilityLabel: id });

const Separator = () => <View style={styles.separator} />;

export default function CustomerSurveyListScreen({ navigation, route }) {
  const params = route?.params || {};
  const permissionsReady = useRolePermissionsReady();
  const allowed = useRolePermission(CUSTOMER_SURVEY_PERMISSION);
  const hasPackage = useHasSurveyPackage();
  // blocked: a refusal retrying cannot fix (package or permission missing).
  const [state, setState] = useState({ loading: true, error: '', blocked: false, surveys: [] });

  const backToWorkOrder = useCallback(() => navigation.goBack(), [navigation]);

  const open = useCallback(
    survey =>
      navigation.replace(CUSTOMER_SURVEY_KIOSK, {
        code: survey.code,
        surveyName: survey.name,
        workOrderId: params.workOrderId,
        customerId: params.customerId,
        customerName: params.customerName,
      }),
    [navigation, params.workOrderId, params.customerId, params.customerName],
  );

  const load = useCallback(async () => {
    setState({ loading: true, error: '', blocked: false, surveys: [] });
    const response = await getKioskSurveys();
    if (response.packageRequired) {
      const message = response.message || S.NO_PACKAGE;
      setState({ loading: false, error: message, blocked: true, surveys: [] });
      Alert.alert(S.PACKAGE_TITLE, message, [{ text: S.OK, onPress: backToWorkOrder }], {
        cancelable: false,
      });
      return;
    }
    if (!response.ok) {
      setState({
        loading: false,
        error: response.offline ? S.LOAD_OFFLINE : response.message || S.LIST_LOAD_FAILED,
        blocked: false,
        surveys: [],
      });
      return;
    }
    const surveys = (Array.isArray(response.data) ? response.data : []).filter(s => s?.code);
    if (surveys.length === 1) {
      open(surveys[0]);
      return;
    }
    setState({ loading: false, error: '', blocked: false, surveys });
  }, [open, backToWorkOrder]);

  const canLoad = permissionsReady && allowed && hasPackage;
  useEffect(() => {
    if (canLoad) load();
  }, [canLoad, load]);

  const header = (
    <KioskHeader title={S.LIST_TITLE} onClose={backToWorkOrder} closeTestID={ids.list_back} />
  );

  // Reached without the package or permission (the menu item hides itself, so
  // only a stale navigation could get here): nothing is loaded.
  const deniedMessage = !hasPackage ? S.NO_PACKAGE : !allowed ? S.NO_PERMISSION : '';

  let content;
  if (!permissionsReady || (!deniedMessage && state.loading)) {
    content = (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  } else if (deniedMessage || state.error) {
    const blocked = !!deniedMessage || state.blocked;
    content = (
      <View style={styles.center}>
        <Text {...automation(ids.list_error)} style={styles.doneText}>
          {deniedMessage || state.error}
        </Text>
        <Pressable
          {...automation(blocked ? ids.list_back_to_work_order : ids.list_retry)}
          accessibilityRole="button"
          onPress={blocked ? backToWorkOrder : load}
          style={[styles.button, styles.singleButton]}>
          <Text style={styles.buttonText}>{blocked ? S.BACK_TO_WORK_ORDER : S.RETRY}</Text>
        </Pressable>
      </View>
    );
  } else if (!state.surveys.length) {
    content = (
      <View {...automation(ids.list_empty)} style={styles.center}>
        <Text style={styles.doneTitle}>{S.LIST_EMPTY_TITLE}</Text>
        <Text style={styles.doneText}>{S.LIST_EMPTY_TEXT}</Text>
      </View>
    );
  } else {
    content = (
      <FlatList
        data={state.surveys}
        keyExtractor={(item, i) => String(item.link_id ?? item.code ?? i)}
        contentContainerStyle={styles.body}
        ListHeaderComponent={<Text style={styles.mutedText}>{S.LIST_HINT}</Text>}
        ItemSeparatorComponent={Separator}
        renderItem={({ item, index }) => (
          <Pressable
            {...automation(ids.list_item(index))}
            accessibilityRole="button"
            onPress={() => open(item)}
            style={styles.listItem}>
            <Text style={styles.listItemTitle}>{item.name}</Text>
            {!!item.description && <Text style={styles.mutedText}>{item.description}</Text>}
            {item.question_count != null && (
              <Text style={styles.progressText}>{S.QUESTIONS(Number(item.question_count))}</Text>
            )}
          </Pressable>
        )}
      />
    );
  }

  return (
    <View {...automation(ids.list_screen)} style={styles.screen}>
      {header}
      {content}
    </View>
  );
}
