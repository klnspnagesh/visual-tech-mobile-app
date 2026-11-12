import React from 'react';
import {Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import {moderateScale, scale} from '../../../../utils/Responsive';
import {estimate_details_test_ids} from '../../../../utils/AutomationTestId';
import Avatar from '../../../../components/atoms/Avatar';
import textStyles from '../estimateDetails.styles';
import PhoneIcon from '../../../../assets/Images/PhoneMain.svg';
import ChatIcon from '../../../../assets/Images/ChatMain.svg';

const ICON_HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};
const AVATAR_SIZE = 24;

export const getContactName = contact =>
  contact?.name?.trim() ||
  [contact?.first_name, contact?.last_name].filter(Boolean).join(' ').trim();

const getInitials = name =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('');

/** Figma "New Customer Contact Card": initials, name, phone, email, call + text. */
const EstimateContactCard = ({contact, testID}) => {
  const name = getContactName(contact);

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.details}>
        <Avatar.Text
          size={AVATAR_SIZE}
          label={getInitials(name)}
          style={styles.avatar}
          labelStyle={styles.avatarText}
        />
        <View style={styles.titles}>
          <Text style={[textStyles.text, textStyles.boldText]}>{name}</Text>
          {contact?.telephone ? (
            <Text style={textStyles.secondaryText} numberOfLines={1}>
              {contact.telephone}
            </Text>
          ) : null}
          {contact?.email ? (
            <Text style={textStyles.secondaryText} numberOfLines={1}>
              {contact.email}
            </Text>
          ) : null}
        </View>
      </View>
      <Pressable
        hitSlop={ICON_HIT_SLOP}
        disabled={!contact?.telephone}
        accessibilityRole="button"
        testID={estimate_details_test_ids.contact_card_call}
        accessible={true}
        accessibilityLabel={estimate_details_test_ids.contact_card_call}
        onPress={() => Linking.openURL(`tel:${contact.telephone}`)}>
        <PhoneIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
      </Pressable>
      <Pressable
        hitSlop={ICON_HIT_SLOP}
        disabled={!contact?.telephone}
        accessibilityRole="button"
        testID={estimate_details_test_ids.contact_card_text}
        accessible={true}
        accessibilityLabel={estimate_details_test_ids.contact_card_text}
        onPress={() => Linking.openURL(`sms:${contact.telephone}`)}>
        <ChatIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
      </Pressable>
    </View>
  );
};

export default React.memo(EstimateContactCard);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scale(theme.spacing.sm),
    width: '98%',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: Colors.white,
    paddingLeft: scale(theme.spacing.xs),
    paddingRight: scale(theme.spacing.sm),
    paddingVertical: scale(theme.spacing.xs),
  },
  details: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    gap: scale(theme.spacing.xs),
  },
  avatar: {
    backgroundColor: Colors.FAB_BTNCOLOR,
  },
  avatarText: {
    color: Colors.white,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.xxs,
    letterSpacing: 0.5,
  },
  titles: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
});
