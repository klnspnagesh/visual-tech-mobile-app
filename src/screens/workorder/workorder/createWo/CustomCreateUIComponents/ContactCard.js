import React from 'react';
import {
  View,
  Text,
  Image,
  Linking,
  StyleSheet,
  Pressable
} from 'react-native';

import Avatar from '../../../../../components/atoms/Avatar';
import PhoneIcon from '../../../../../assets/Images/phone.svg';
import ChatIcon from '../../../../../assets/Images/chat.svg';
import TrashIcon from '../../../../../assets/Images/CounterTrash.svg';
import {theme} from '../../../../../theme';
import { alignProps, FlexProps, JustifyContentProps } from '../../../../../utils/Values';
import Colors from '../../../../../utils/Colors';
import { BOTTOM_TAB_NAVIGATION } from '../../../../../utils/constants';
import { callPhoneNumber, messagePhoneNumber } from '../../../../../utils/phoneLinks';
import Strings from '../../../../../utils/Strings';
import { WoDetailsStyles } from '../../../../workorderdetails/WoDetailsStyles';
import CreateWoUiStyles from '../CreateWoUiStyles';
import { useContactAvatar } from '../../../../../Hooks/useContactAvatar';
import { useFontSize } from '../../../../../components/FontSizeContext';
import { getSponsorCountry } from '../../../../../services/LocalStorage';
import { moderateScale, scale } from '../../../../../utils/Responsive';
import Workorderstyles from '../../WorkorderStyles';
import { work_order_test_ids } from '../../../../../utils/AutomationTestId';
import { useSubscribedPackagesStore } from '../../../../../store/globalStore';

const ContactCard = ({
  item,
  size,
  onPressEdit,
  onLongPressDelete,
  onContactImagePress,
  // Optional: shows a trash icon on the card (workflow Create Contact step).
  onPressDelete,
  // Hides the phone / chat icons (workflow Create Contact step).
  hideCommunicationIcons = false,
  navigation,
  disabled,
}) => {

  const { fontSize } = useFontSize();  
const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);

  const avatar = useContactAvatar(item?.contact_id);
  const processedPicture = avatar?.uri ?? null;
  const iconSizeValue = 22;
  const avatarSize = size.avatar;

  const handleEdit = () => {
    if (!disabled && onPressEdit) onPressEdit();
  };

  const handleContactEdit = () => {
    if (!disabled && onContactImagePress) onContactImagePress();
  };

  const handleDelete = () => {
    if (!disabled && onLongPressDelete) onLongPressDelete();
  };

  const getAvatarInitials = (item) => {
    let name = item?.name?.trim();
    if (!name) {
      name = `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();
    }
    if (!name) return '';
    const parts = name.split(/\s+/);
    const initials =
      parts.length > 1
        ? `${parts[0][0]}${parts[1][0]}`
        : parts[0].substring(0, 2);
    return initials.toUpperCase();
  };

  const handlePhoneIcon = () => callPhoneNumber(item?.telephone);

  // const handleChatIcon = () => {
  //   navigation.navigate(BOTTOM_TAB_NAVIGATION, {
  //     screen: Strings.COMMUNICATION,
  //   })

    
  // };

  const handleChatIcon = () => messagePhoneNumber(item?.telephone);

  const dialNumberWithCountryCode = async (rawPhone) => {
    try {
      const sponsorCountry = await getSponsorCountry();
      const callingCode = sponsorCountry?.callingCode || "";
  
      if (!rawPhone) return;
  
      const cleaned = rawPhone.replace(/\D/g, "");
      const fullNumber = `tel:+${callingCode}${cleaned}`;
  
      Linking.openURL(fullNumber);
    } catch (error) {
      Linking.openURL(`tel:${rawPhone}`);
    }
  };

  // const nameHandler = (item) => {   
  //   const name = item?.name?.trim()
  //   const firstName = item?.first_name?.trim()
  //   const lastName = item?.last_name?.trim()
  //   if(name) {
  //     return name
  //   } else if(firstName && !lastName) {
  //     return firstName
  //   } else if(!firstName && lastName) {
  //     return lastName
  //   } else if(firstName && lastName) {
  //     return `${firstName} ${lastName}`
  //   }
  // }

  const nameHandler = (item) => {
  const name = item?.name?.trim();
  const firstName = item?.first_name?.trim();
  const lastName = item?.last_name?.trim();

  const format = (str) =>
    str
      ?.toLowerCase()
      .replace(/\b\w/g, char => char.toUpperCase());

  const finalName =
    name ||
    (firstName && lastName && `${firstName} ${lastName}`) ||
    firstName ||
    lastName ||
    '';

  return format(finalName);
};
  const contactKey = item?.contact_id ?? item?.id;

  return (
    <Pressable
      testID={work_order_test_ids.contact_card_item(contactKey)}
      accessible={true}
      accessibilityLabel={work_order_test_ids.contact_card_item(contactKey)}
      onPress={handleEdit}
      onLongPress={handleDelete}
      style={styles.iconView}>
      <View style={styles.mainView}>

        {/* TOP ROW */}
        <View style={styles.topRow}>

          {/* LEFT: Avatar + Name */}
          <View style={styles.leftSection}>
            <Pressable
              testID={work_order_test_ids.contact_card_avatar(contactKey)}
              accessible={true}
              accessibilityLabel={work_order_test_ids.contact_card_avatar(contactKey)}
              onPress={handleContactEdit}>
              {processedPicture ? (
                <Image
                  source={{ uri: processedPicture }}
                  style={[WoDetailsStyles.contactUserPic(avatarSize), { width: avatarSize, height: avatarSize }]}
                />
              ) : (
                <Avatar.Text
                  size={25}
                  label={getAvatarInitials(item)}
                  style={styles.avatar}
                  labelStyle={styles.labelStyles}
                />
              )}
            </Pressable>

            <View style={styles.nameContainer}>
              {(item?.name?.trim() || item?.first_name?.trim()) && (
                <Text style={styles.MainData(fontSize)} numberOfLines={1}>
                  {nameHandler(item)}
                </Text>
              )}
            </View>
          </View>

          {/* RIGHT: Icons */}
          <View style={styles.rightSection}>
            {subscribedPackages?.hasCommunications && !hideCommunicationIcons && (
              <View style={styles.contactIconsView}>
                {Boolean(item?.telephone?.length) && (
                  <Pressable
                    testID={work_order_test_ids.contact_card_phone(contactKey)}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.contact_card_phone(contactKey)}
                    onPress={handlePhoneIcon}
                    style={{padding:scale(4)}}>
                    <PhoneIcon width={iconSizeValue} height={iconSizeValue} />
                  </Pressable>
                )}
                <Pressable
                  testID={work_order_test_ids.contact_card_chat(contactKey)}
                  accessible={true}
                  accessibilityLabel={work_order_test_ids.contact_card_chat(contactKey)}
                  onPress={handleChatIcon}
                  style={{padding:scale(4)}}>
                  <ChatIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
              </View>
            )}
            {onPressDelete && (
              <Pressable
                testID={work_order_test_ids.contact_card_delete(contactKey)}
                accessible={true}
                accessibilityLabel={work_order_test_ids.contact_card_delete(contactKey)}
                onPress={onPressDelete}
                disabled={disabled}
                style={{padding:scale(4)}}>
                <TrashIcon width={iconSizeValue} height={iconSizeValue} />
              </Pressable>
            )}
          </View>

        </View>
        <View>
          <View style={styles.detailsContainer}>

            {(item?.telephone || item?.email) && (
              <View style={styles.inlineDetailsRow}>
                {item?.telephone && (
                  <Text style={[styles.detailRow, styles.inlineDetail]}>
                    <Text style={styles.label}>Telephone : </Text>
                    <Text style={styles.value}>
                      {item?.formattedPhone || item?.telephone}
                    </Text>
                  </Text>
                )}

                {item?.email && (
                  <Text style={[styles.detailRow, styles.inlineDetail]}>
                    <Text style={styles.label}>Email : </Text>
                    <Text style={styles.value}>
                      {item.email}
                    </Text>
                  </Text>
                )}
              </View>
            )}

            {item?.note && (
              <Text style={styles.detailRow}>
                <Text style={styles.label}>Description : </Text>
                <Text style={styles.value}>
                  {item.note}
                </Text>
              </Text>
            )}

          </View>
        </View>

      </View>
    </Pressable>
  );
}

export default ContactCard;

const styles = StyleSheet.create({
  iconView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor:'red'
  },
  mainView: {
    flex: 1,
    //  padding: scale(4),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(4),
    margin: 4,
    width: '98%',
  },
  avatar: {
    backgroundColor: Colors.tochableColor,
    justifyContent: 'center',
    alignItems: 'center',
    height: 30, width: 30, borderRadius: 15,
  },
  labelStyles: { color: Colors.black,textAlign: 'center',},
  contactIconsView: {
    flexDirection: 'row',
    alignItems: 'center',

    gap:scale(6)
  },
  MainData: (fontSize) => ({
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    justifyContent: 'center',
    alignItems: 'center',
    // padding: scale(4)
  }),
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(6),
    paddingVertical: scale(2),
  },

  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  nameContainer: {
    marginLeft: scale(4),
    flex: 1,
  },

  rightSection: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  detailsContainer: {
    paddingHorizontal: scale(4),
    // paddingBottom: scale(6),
  },

  // One paragraph per detail - "Email : value" - so the value starts right
  // after its label and wraps across the whole card at any text size, rather
  // than sitting in a narrow column beside the label.
  detailRow: {
    paddingHorizontal: scale(2),
     paddingVertical:scale(1)
  },

  // Telephone and Email share one line, pushed to opposite ends. When both
  // don't fit, Email drops whole onto the next line instead of squeezing.
  inlineDetailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: scale(8),
  },

  inlineDetail: {
    maxWidth: '100%',
  },

  label: {
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.medium,
    // minWidth: scale(90), // 🔥 keeps alignment same
  },

  value: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
  },
})
