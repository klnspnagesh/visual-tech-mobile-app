// Customer survey on device (kiosk). The tech opens it from a work order and
// hands the device to the customer, who answers one page at a time and
// submits. The response is linked to the work order and its customer.
//
// Route params: { code, surveyName, workOrderId, customerId, customerName }
//
// Nothing is stored on the device: no resume token is kept (each kiosk session
// is a new respondent), and answers live in memory only. When the device is
// offline the answers stay on screen until Try again succeeds or the tech
// leaves the survey.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import KioskHeader from './components/KioskHeader';
import SurveyQuestion from './components/SurveyQuestion';
import {
  buildPages,
  buildSubmitBody,
  evaluateFlow,
  missingRequired,
  normalizeSurvey,
  pageText,
  resultPage,
} from './surveyLogic';
import { getSurveyDeviceInfo } from './surveyDeviceInfo';
import { SURVEY_KIOSK as S } from './surveyKioskStrings';
import { KIOSK_COLORS as C, kioskStyles as styles } from './surveyKioskStyles';
import { getPublicSurvey, submitSurveyResponse } from '../../services/SurveyService';
import { survey_kiosk_test_ids as ids } from '../../utils/AutomationTestId';
import { theme } from '../../theme';

const automation = id => ({ testID: id, accessible: true, accessibilityLabel: id });

const PASSWORD_MESSAGE = /password/i;

function KioskButton({ id, title, onPress, secondary, disabled, loading, style }) {
  return (
    <Pressable
      {...automation(id)}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.buttonSecondary,
        (disabled || loading) && styles.buttonDisabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={secondary ? C.primary : C.onPrimary} />
      ) : (
        <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text>
      )}
    </Pressable>
  );
}

const isOffline = state => !state?.isConnected || state?.isInternetReachable === false;

export default function CustomerSurveyKioskScreen({ navigation, route }) {
  const { code, surveyName, workOrderId, customerId, customerName } = route?.params || {};

  const [phase, setPhase] = useState('loading'); // loading | error | answering | done
  const [loadError, setLoadError] = useState('');
  const [survey, setSurvey] = useState(null);
  const [answers, setAnswers] = useState({});
  const [pageIndex, setPageIndex] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null); // { kind: offline|notSynced|server, message }
  const [result, setResult] = useState(null);
  const startedAt = useRef(new Date());
  const scrollRef = useRef(null);

  const load = useCallback(async () => {
    setPhase('loading');
    setLoadError('');
    const response = await getPublicSurvey(code);
    if (!response.ok || !response.data) {
      setLoadError(response.offline ? S.LOAD_OFFLINE : response.message || S.LOAD_FAILED);
      setPhase('error');
      return;
    }
    setSurvey(normalizeSurvey(response.data));
    setAnswers({});
    setPageIndex(0);
    startedAt.current = new Date();
    setPhase('answering');
  }, [code]);

  useEffect(() => {
    load();
  }, [load]);

  const questions = useMemo(() => survey?.questions ?? [], [survey]);
  const flow = useMemo(() => evaluateFlow(questions, answers), [questions, answers]);
  const pages = useMemo(() => buildPages(questions, flow.reachedIds), [questions, flow]);
  const page = Math.min(pageIndex, Math.max(0, pages.length - 1));
  const pageIds = pages[page] || [];
  const isLastPage = page >= pages.length - 1;
  const missingOnPage = showErrors ? missingRequired(questions, answers, flow, pageIds) : [];

  const handBack = useCallback(() => navigation.goBack(), [navigation]);

  const confirmLeave = useCallback(() => {
    Alert.alert(S.LEAVE_TITLE, S.LEAVE_TEXT, [
      { text: S.STAY, style: 'cancel' },
      { text: S.LEAVE, style: 'destructive', onPress: handBack },
    ]);
  }, [handBack]);

  // While the customer is answering, the Android back button and the iOS
  // swipe-back must not drop them on the work order without a confirmation.
  useEffect(() => {
    const answering = phase === 'answering';
    navigation?.setOptions?.({ gestureEnabled: !answering });
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'answering') {
        confirmLeave();
        return true;
      }
      if (phase === 'done') {
        handBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [phase, navigation, confirmLeave, handBack]);

  const setAnswer = (questionId, value) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
    setSubmitError(null);
  };

  const goToPage = next => {
    setPageIndex(next);
    setShowErrors(false);
    scrollRef.current?.scrollTo?.({ y: 0, animated: false });
  };

  const next = () => {
    if (missingRequired(questions, answers, flow, pageIds).length) {
      setShowErrors(true);
      return;
    }
    goToPage(page + 1);
  };

  const submit = async () => {
    if (submitting) return;
    const missing = missingRequired(questions, answers, flow);
    if (missing.length) {
      const firstPage = pages.findIndex(p => p.some(id => missing.includes(id)));
      if (firstPage >= 0 && firstPage !== page) goToPage(firstPage);
      setShowErrors(true);
      return;
    }
    if (survey.requiresPassword && !password.trim()) {
      setPasswordError(S.PASSWORD_REQUIRED);
      return;
    }
    setPasswordError('');
    setSubmitError(null);
    setSubmitting(true);
    try {
      const net = await NetInfo.fetch().catch(() => null);
      if (net && isOffline(net)) {
        setSubmitError({ kind: 'offline', message: S.OFFLINE });
        return;
      }
      const body = buildSubmitBody({
        questions,
        answers,
        startedAt: startedAt.current,
        customerId,
        workOrderId,
        customerName,
        password: survey.requiresPassword ? password : undefined,
        deviceInfo: getSurveyDeviceInfo(),
      });
      const response = await submitSurveyResponse(code, body);
      if (response.ok) {
        setResult(resultPage(response.data, survey));
        setPhase('done');
        return;
      }
      if (response.offline) {
        setSubmitError({ kind: 'offline', message: S.OFFLINE });
      } else if (response.notSynced) {
        setSubmitError({ kind: 'notSynced', message: S.NOT_SYNCED });
      } else {
        const message = response.message || S.SUBMIT_FAILED;
        if (survey.requiresPassword && PASSWORD_MESSAGE.test(message)) setPasswordError(message);
        setSubmitError({ kind: 'server', message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const title = survey?.name || surveyName || S.LIST_TITLE;

  if (phase === 'loading') {
    return (
      <View {...automation(ids.screen)} style={styles.screen}>
        <KioskHeader title={title} onClose={handBack} closeTestID={ids.close} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View {...automation(ids.screen)} style={styles.screen}>
        <KioskHeader title={title} onClose={handBack} closeTestID={ids.close} />
        <View style={styles.center}>
          <Text style={styles.doneTitle}>{S.LOAD_FAILED}</Text>
          <Text {...automation(ids.load_error)} style={styles.doneText}>
            {loadError}
          </Text>
          <KioskButton id={ids.load_retry} title={S.RETRY} onPress={load} style={styles.singleButton} />
          <KioskButton
            id={ids.hand_back}
            title={S.HAND_BACK}
            onPress={handBack}
            secondary
            style={styles.singleButton}
          />
        </View>
      </View>
    );
  }

  if (phase === 'done') {
    const disqualified = result?.kind === 'disqualified';
    const text = pageText(result?.page);
    return (
      <View {...automation(ids.done)} style={styles.screen}>
        <KioskHeader title={title} />
        <View style={styles.center}>
          <Text {...automation(ids.done_title)} style={styles.doneTitle}>
            {text.title || (disqualified ? S.DISQUALIFIED_TITLE : S.DONE_TITLE)}
          </Text>
          <Text {...automation(ids.done_message)} style={styles.doneText}>
            {text.message || (disqualified ? S.DISQUALIFIED_TEXT : S.DONE_TEXT)}
          </Text>
          <Text style={styles.mutedText}>{S.HAND_BACK_HINT}</Text>
          <KioskButton
            id={ids.hand_back}
            title={S.HAND_BACK}
            onPress={handBack}
            style={styles.singleButton}
          />
        </View>
      </View>
    );
  }

  const progress = pages.length ? ((page + 1) / pages.length) * 100 : 0;
  // Skip logic that ends or disqualifies removes every later page, so the
  // current page becomes the last one.
  const finishing = isLastPage;
  // Every question in order, so a question keeps its number when others are skipped.
  const numbered = survey.settings?.questionNumbers !== false;

  return (
    <View {...automation(ids.screen)} style={styles.screen}>
      <KioskHeader title={title} onClose={confirmLeave} closeTestID={ids.close} />
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled">
          {page === 0 && (
            <View style={{ gap: theme.spacing.xs }}>
              <Text {...automation(ids.title)} style={styles.surveyTitle}>
                {survey.name}
              </Text>
              {!!survey.description && (
                <Text style={styles.surveyDescription}>{survey.description}</Text>
              )}
            </View>
          )}
          <View {...automation(ids.progress)} style={styles.progressRow}>
            <Text style={styles.progressText}>{S.PROGRESS(page + 1, pages.length)}</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
          </View>
          {pageIds.map(id => {
            const index = questions.findIndex(q => q.id === id);
            const q = questions[index];
            return (
              <SurveyQuestion
                key={id}
                question={q}
                index={index}
                number={numbered ? index + 1 : null}
                value={answers[id]}
                onChange={value => setAnswer(id, value)}
                showError={missingOnPage.includes(id)}
                customerName={customerName}
              />
            );
          })}
          {finishing && survey.requiresPassword && (
            <View style={styles.card}>
              <Text style={styles.questionTitle}>{survey.passwordLabel || S.PASSWORD}</Text>
              <Text style={styles.mutedText}>{S.PASSWORD_HINT}</Text>
              <TextInput
                {...automation(ids.password_input)}
                value={password}
                onChangeText={text => {
                  setPassword(text);
                  setPasswordError('');
                }}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
              {!!passwordError && <Text style={styles.errorText}>{passwordError}</Text>}
            </View>
          )}
          {submitError && (
            <View
              {...automation(submitError.kind === 'server' ? ids.submit_error : ids.offline_banner)}
              style={styles.banner}>
              <Text style={styles.errorText}>{submitError.message}</Text>
              {submitError.kind !== 'server' && (
                <KioskButton
                  id={ids.retry_submit}
                  title={S.RETRY}
                  onPress={submit}
                  loading={submitting}
                  style={styles.singleButton}
                />
              )}
            </View>
          )}
        </ScrollView>
        <View style={styles.footer}>
          {page > 0 && (
            <KioskButton id={ids.back} title={S.BACK} onPress={() => goToPage(page - 1)} secondary />
          )}
          {finishing ? (
            <KioskButton
              id={ids.submit}
              title={flow.disqualified ? S.FINISH : S.SUBMIT}
              onPress={submit}
              loading={submitting}
            />
          ) : (
            <KioskButton id={ids.next} title={S.NEXT} onPress={next} />
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
