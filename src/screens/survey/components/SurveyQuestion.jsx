// One survey question on the kiosk: its title and the answer control for its
// type. `index` is the question's position in the survey (stable whatever is
// skipped) and keys every testID. Answers are kept as the texts the server
// expects (see surveyLogic.js).
import React, { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CustomerSignatureModal from '../../../components/signature/CustomerSignatureModal';
import { theme } from '../../../theme';
import { survey_kiosk_test_ids as ids } from '../../../utils/AutomationTestId';
import { QUESTION_TYPES as T } from '../surveyLogic';
import { SURVEY_KIOSK as S } from '../surveyKioskStrings';
import { KIOSK_COLORS as C, kioskStyles as styles } from '../surveyKioskStyles';

const automation = id => ({ testID: id, accessible: true, accessibilityLabel: id });

function ChoiceRow({ id, text, selected, multiple, onPress }) {
  const icon = multiple
    ? selected
      ? 'checkbox'
      : 'square-outline'
    : selected
      ? 'radio-button-on'
      : 'radio-button-off';
  return (
    <Pressable
      {...automation(id)}
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={multiple ? { checked: selected } : { selected }}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}>
      <Icon name={icon} size={theme.iconSize.lg} color={selected ? C.primary : C.muted} />
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{text}</Text>
    </Pressable>
  );
}

function ChoiceList({ question: q, index, value, onChange }) {
  const multiple = q.type === T.CHECKBOX;
  const picked = Array.isArray(value) ? value : [];
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {q.choices.map((choice, c) => {
        const selected = multiple ? picked.includes(choice) : value === choice;
        const toggle = () =>
          onChange(
            multiple
              ? selected
                ? picked.filter(p => p !== choice)
                : [...picked, choice]
              : choice,
          );
        return (
          <ChoiceRow
            key={`${choice}-${c}`}
            id={ids.choice(index, c)}
            text={choice}
            selected={selected}
            multiple={multiple}
            onPress={toggle}
          />
        );
      })}
    </View>
  );
}

// A dropdown drawn inline (a tap opens the list under it), so its choices
// are as large as every other control and never in a small native picker.
function DropdownAnswer({ question: q, index, value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Pressable
        {...automation(ids.dropdown_toggle(index))}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(o => !o)}
        style={[styles.choice, value != null && styles.choiceSelected]}>
        <Text style={[styles.choiceText, value != null && styles.choiceTextSelected]}>
          {value ?? S.SELECT}
        </Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={theme.iconSize.base} color={C.muted} />
      </Pressable>
      {open &&
        q.choices.map((choice, c) => (
          <ChoiceRow
            key={`${choice}-${c}`}
            id={ids.choice(index, c)}
            text={choice}
            selected={value === choice}
            onPress={() => {
              onChange(choice);
              setOpen(false);
            }}
          />
        ))}
    </View>
  );
}

function TextAnswer({ question: q, index, value, onChange }) {
  const multiline = q.type === T.COMMENT_BOX;
  return (
    <TextInput
      {...automation(ids.text_input(index))}
      value={value ?? ''}
      onChangeText={onChange}
      placeholder={q.placeholder || S.TEXT_PLACEHOLDER}
      placeholderTextColor={C.muted}
      multiline={multiline}
      style={[styles.input, multiline && styles.inputMultiline]}
    />
  );
}

function StarAnswer({ question: q, index, value, onChange }) {
  return (
    <View style={styles.stars} accessibilityRole="radiogroup">
      {Array.from({ length: q.scale }, (_, i) => {
        const filled = typeof value === 'number' && value >= i + 1;
        return (
          <Pressable
            key={i}
            {...automation(ids.star(index, i + 1))}
            accessibilityRole="radio"
            accessibilityState={{ selected: value === i + 1 }}
            onPress={() => onChange(i + 1)}
            style={[styles.iconButton, styles.star]}>
            <Icon
              name={filled ? 'star' : 'star-outline'}
              size={theme.iconSize.xl}
              color={filled ? C.primary : C.muted}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

// A slider without a native module: tap or drag along the track, or step
// with the - and + buttons. Untouched, it is unanswered (shows "Not set").
function SliderAnswer({ question: q, index, value, onChange }) {
  const { min, max, step } = q.range;
  const [width, setWidth] = useState(0);
  const current = typeof value === 'number' ? value : null;
  const set = raw => {
    const snapped = min + Math.round((raw - min) / step) * step;
    onChange(Math.min(max, Math.max(min, Number(snapped.toFixed(6)))));
  };
  const fromX = x => {
    if (width > 0) set(min + (Math.min(width, Math.max(0, x)) / width) * (max - min));
  };
  const percent = current == null || max === min ? 0 : ((current - min) / (max - min)) * 100;
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text {...automation(ids.slider_value(index))} style={styles.sliderValue}>
        {current == null ? S.SLIDER_UNSET : String(current)}
      </Text>
      <View style={styles.sliderRow}>
        <Pressable
          {...automation(ids.slider_decrease(index))}
          accessibilityRole="button"
          onPress={() => set((current ?? min) - (current == null ? 0 : step))}
          style={styles.roundButton}>
          <Icon name="remove" size={theme.iconSize.base} color={C.primary} />
        </Pressable>
        <View
          {...automation(ids.slider_track(index))}
          accessibilityRole="adjustable"
          style={styles.sliderTrackHit}
          onLayout={e => setWidth(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={e => fromX(e.nativeEvent.locationX)}
          onResponderMove={e => fromX(e.nativeEvent.locationX)}>
          <View pointerEvents="none" style={styles.sliderTrack} />
          {current != null && (
            <>
              <View pointerEvents="none" style={[styles.sliderFill, { width: `${percent}%` }]} />
              <View pointerEvents="none" style={[styles.sliderThumb, { left: `${percent}%` }]} />
            </>
          )}
        </View>
        <Pressable
          {...automation(ids.slider_increase(index))}
          accessibilityRole="button"
          onPress={() => set(current == null ? min : current + step)}
          style={styles.roundButton}>
          <Icon name="add" size={theme.iconSize.base} color={C.primary} />
        </Pressable>
      </View>
      <View style={styles.sliderLabels}>
        <Text style={styles.mutedText}>{q.labels?.left || String(min)}</Text>
        <Text style={styles.mutedText}>{q.labels?.right || String(max)}</Text>
      </View>
    </View>
  );
}

function MatrixAnswer({ question: q, index, value, onChange }) {
  const picks = value || {};
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {q.rows.map((row, r) => (
        <View key={`${row}-${r}`} style={styles.matrixRow}>
          <Text style={styles.matrixRowLabel}>{row}</Text>
          <View style={styles.pills}>
            {q.columns.map((column, c) => {
              const selected = picks[row] === column;
              return (
                <Pressable
                  key={`${column}-${c}`}
                  {...automation(ids.matrix_cell(index, r, c))}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => onChange({ ...picks, [row]: column })}
                  style={[styles.pill, selected && styles.pillSelected]}>
                  <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{column}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

function RankingAnswer({ question: q, index, value, onChange }) {
  const order = Array.isArray(value) ? value : q.choices;
  const move = (from, to) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text style={styles.mutedText}>{S.RANKING_HINT}</Text>
      {order.map((item, r) => (
        <View key={item} style={styles.rankingRow}>
          <Text style={styles.rankingNumber}>{r + 1}</Text>
          <Text style={styles.choiceText}>{item}</Text>
          <Pressable
            {...automation(ids.ranking_up(index, r))}
            accessibilityRole="button"
            accessibilityHint={S.MOVE_UP}
            disabled={r === 0}
            onPress={() => move(r, r - 1)}
            style={[styles.iconButton, r === 0 && styles.buttonDisabled]}>
            <Icon name="arrow-up" size={theme.iconSize.base} color={C.primary} />
          </Pressable>
          <Pressable
            {...automation(ids.ranking_down(index, r))}
            accessibilityRole="button"
            accessibilityHint={S.MOVE_DOWN}
            disabled={r === order.length - 1}
            onPress={() => move(r, r + 1)}
            style={[styles.iconButton, r === order.length - 1 && styles.buttonDisabled]}>
            <Icon name="arrow-down" size={theme.iconSize.base} color={C.primary} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

// Reuses the app's customer signature pad (the work order pre/post-work one).
function SignatureAnswer({ question: q, index, value, onChange, customerName }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {!!value && (
        <Image source={{ uri: value }} resizeMode="contain" style={styles.signaturePreview} />
      )}
      <Pressable
        {...automation(ids.signature_open(index))}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[styles.choice, !!value && styles.choiceSelected]}>
        <Icon name="create-outline" size={theme.iconSize.lg} color={C.primary} />
        <Text style={[styles.choiceText, !!value && styles.choiceTextSelected]}>
          {value ? S.SIGN_AGAIN : S.SIGN}
        </Text>
      </Pressable>
      {open && (
        <CustomerSignatureModal
          isVisible={open}
          fieldLabel={q.title}
          signedByName={customerName}
          onClose={() => setOpen(false)}
          onSave={dataUrl => {
            onChange(dataUrl);
            setOpen(false);
          }}
        />
      )}
    </View>
  );
}

const RENDERERS = {
  [T.MULTIPLE_CHOICE]: ChoiceList,
  [T.CHECKBOX]: ChoiceList,
  [T.DROPDOWN]: DropdownAnswer,
  [T.COMMENT_BOX]: TextAnswer,
  [T.SINGLE_TEXT]: TextAnswer,
  [T.STAR_RATING]: StarAnswer,
  [T.SLIDER]: SliderAnswer,
  [T.MATRIX_RATING]: MatrixAnswer,
  [T.RANKING]: RankingAnswer,
  [T.SIGNATURE]: SignatureAnswer,
};

export default function SurveyQuestion({
  question: q,
  index,
  number,
  value,
  onChange,
  showError,
  customerName,
}) {
  const Answer = RENDERERS[q.type];
  return (
    <View {...automation(ids.question(index))} style={[styles.card, showError && styles.cardError]}>
      <Text style={styles.questionTitle}>
        {number != null ? `${number}. ` : ''}
        {q.title}
        {q.required && <Text style={styles.required}> {S.REQUIRED_MARK}</Text>}
      </Text>
      {!!q.description && <Text style={styles.questionDescription}>{q.description}</Text>}
      {Answer ? (
        <Answer
          question={q}
          index={index}
          value={value}
          onChange={onChange}
          customerName={customerName}
        />
      ) : (
        <Text style={styles.mutedText}>{S.UNSUPPORTED}</Text>
      )}
      {showError && (
        <Text {...automation(ids.required_message(index))} style={styles.errorText}>
          {q.requireMessage || S.REQUIRED}
        </Text>
      )}
    </View>
  );
}
