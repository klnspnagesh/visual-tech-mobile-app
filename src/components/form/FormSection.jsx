import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../theme';
import {scale} from '../../utils/Responsive';
import {formColors, formTextStyles} from './form.styles';
import {useRenamedText} from '../../Hooks/usePageNames';

/**
 * Titled block of content (Figma "Info Drop Down", "Additional Fields Drop
 * Down", "Contacts Frame" ...). Tapping the title collapses it unless
 * `collapsible` is false.
 *
 * rightAccessory: element at the end of the header row (e.g. "+" or the
 *                 memory-board icon); it handles its own presses.
 * bodyStyle:      overrides for the content container.
 */
const FormSection = ({
  title,
  Icon,
  required = false,
  collapsible = true,
  initiallyExpanded = true,
  rightAccessory,
  style,
  bodyStyle,
  testID,
  children,
}) => {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  // A string title shows the sponsor's page names ("Work Orders (2)" -> "Jobs (2)").
  const rt = useRenamedText();

  return (
    <View style={[styles.section, style]}>
      <View style={styles.header}>
        <Pressable
          testID={testID}
          accessible={true}
          accessibilityLabel={testID}
          accessibilityRole="button"
          accessibilityState={{expanded}}
          disabled={!collapsible}
          onPress={() => setExpanded(prev => !prev)}
          style={styles.titleButton}>
          {Icon ? <Icon width={theme.iconSize.base} height={theme.iconSize.base} /> : null}
          <Text style={styles.title}>
            {rt(title)}
            {required ? <Text style={styles.required}> *</Text> : null}
          </Text>
        </Pressable>
        {rightAccessory ?? null}
      </View>

      {expanded ? <View style={[styles.body, bodyStyle]}>{children}</View> : null}
    </View>
  );
};

export default FormSection;

const styles = StyleSheet.create({
  section: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    paddingVertical: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  titleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
  },
  title: {
    ...formTextStyles.headerBold,
    flex: 1,
  },
  required: {
    color: formColors.error,
  },
  body: {
    gap: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
  },
});
