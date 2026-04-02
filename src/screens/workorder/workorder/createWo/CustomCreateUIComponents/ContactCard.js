import React from 'react';
import {
  View,
  Text,
  Image,
  Linking,
  StyleSheet,
  Pressable
} from 'react-native';

import { Avatar } from 'react-native-paper';
import PhoneIcon from '../../../../../assets/Images/phone.svg';
import ChatIcon from '../../../../../assets/Images/chat.svg';
import { alignProps, FlexProps, FontsFamily, FontsValues, increaseFontSize, increaseIconSize, JustifyContentProps } from '../../../../../utils/Values';
import Colors from '../../../../../utils/Colors';
import { BOTTOM_TAB_NAVIGATION } from '../../../../../utils/constants';
import Strings from '../../../../../utils/Strings';
import { WoDetailsStyles } from '../../../../workorderdetails/WoDetailsStyles';
import CreateWoUiStyles from '../CreateWoUiStyles';
import { getImageUri } from '../../workOrderUtils/WorkOrderUtils';
import { useFontSize } from '../../../../../components/FontSizeContext';
import { getSponsorCountry } from '../../../../../services/LocalStorage';
import { UseAppContext } from '../../../../AppContextLogin/LoginAppContext';
import { moderateScale, scale } from '../../../../../utils/Responsive';
import Workorderstyles from '../../WorkorderStyles';

const ContactCard = ({
  item,
  size,
  onPressEdit,
  onLongPressDelete,
  onContactImagePress,
  navigation,
  disabled,
}) => {

  const { fontSize, iconSize } = useFontSize();  
const {subscribedPackages} = UseAppContext()

  const processedPicture = item?.picture
    ? getImageUri(item?.picture)
    : null;
  const iconSizeValue = increaseIconSize(22, iconSize);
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

const handlePhoneIcon = async () => {
  try {
    const sponsorCountry = await getSponsorCountry();
    const callingCode = sponsorCountry?.callingCode || "";
    const rawPhone = item?.telephone;
      if (!rawPhone) {
      return;
    }
    // Remove spaces, dashes, parentheses
    const cleaned = rawPhone.replace(/\D/g, "");

    // Build full number → +1XXXXXXXXXX
    // const fullNumber = `+${callingCode}${cleaned}`;
    // Linking.openURL(`tel:${fullNumber}`);
    Linking.openURL(`tel:+${callingCode}${cleaned}`);


  } catch (error) {
    Linking.openURL(`tel:${item?.telephone}`);
  }
};



  // const handleChatIcon = () => {
  //   navigation.navigate(BOTTOM_TAB_NAVIGATION, {
  //     screen: Strings.COMMUNICATION,
  //   })

    
  // };


    const handleChatIcon = () => {
          // navigation.navigate(BOTTOM_TAB_NAVIGATION, {
          //   screen: Strings.COMMUNICATION,
          //   params: {
          //     ConArr: [],
          //     // sono: sono,
          //   },
          // })
    }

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

  const nameHandler = (item) => {   
    const name = item?.name?.trim()
    const firstName = item?.first_name?.trim()
    const lastName = item?.last_name?.trim()
    if(name) {
      return name
    } else if(firstName && !lastName) {
      return firstName
    } else if(!firstName && lastName) {
      return lastName
    } else if(firstName && lastName) {
      return `${firstName} ${lastName}`
    }
  }
  return (
    <Pressable
      onPress={handleEdit}
      onLongPress={handleDelete}
      style={styles.iconView}>
      <View style={styles.mainView}>

        {/* TOP ROW */}
        <View style={styles.contactTopView}>
          <View style={styles.contactNameView}>
            <View>
              <Pressable
                onPress={handleContactEdit}
                  style={WoDetailsStyles.touchableWrapper}
              >
                {item?.picture && item?.picture !== 'null' ? (
                  <Image
                    source={{ uri: processedPicture }}
                    style={[
                      WoDetailsStyles.contactUserPic(avatarSize),
                      { width: avatarSize, height: avatarSize }
                    ]}
                  />
                ) : (
                  <Avatar.Text
                    size={30}
                    label={getAvatarInitials(item)}
                    style={styles.avatar}
                    labelStyle={styles.labelStyles}
                  />
                )}
              </Pressable>
            </View>

            <View style={styles.contactDetailsView}>
              {(item?.name?.trim() || item?.first_name?.trim()) && (
                <Text
                  style={[
                    CreateWoUiStyles.contactMainText(fontSize),
                  ]}
                >
                  {nameHandler(item)}
                </Text>
              )}
              {item?.telephone && (
                <Text style={styles.eachDetail(fontSize)}>
                  {item?.formattedPhone || item?.telephone}
                </Text>
              )}

              {item?.email && (
                <Text style={styles.eachDetail(fontSize)}>
                  {item.email}
                </Text>
              )}

              {item?.note && (
                <Text style={styles.eachDetail(fontSize)}>
                  {item.note}
                </Text>
              )}
            </View>
          </View>

          {/* RIGHT: ICONS */}
          {subscribedPackages?.hasCommunications && (
            <View style={styles.contactIconsView}>
              {Boolean(item?.telephone?.length) && (
                <Pressable onPress={handlePhoneIcon} 
                style={Workorderstyles.touchableWrapper}>
                  <PhoneIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                    style={{ color: Colors.black, marginRight: 10 }}
                  />
                </Pressable>
              )}
              <Pressable onPress={handleChatIcon} style={Workorderstyles.touchableWrapper}>
                <ChatIcon width={iconSizeValue} height={iconSizeValue} />
              </Pressable>
            </View>
          )}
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
    },
    mainView: {
        flex: 1,
        // padding: scale(4),
        borderWidth: 1,
        borderColor: Colors.gray4,
        borderRadius: moderateScale(4),
        marginTop: scale(4),
        width: '98%',
    },
    avatar: {
        backgroundColor: Colors.tochableColor,
        justifyContent: 'center',
        alignItems: 'center',
    },
    labelStyles:{color:Colors.black},
  contactTopView: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  contactNameView: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    paddingHorizontal: scale(4),
     paddingVertical: scale(2),
  },
  contactIconsView: {
    flexDirection: 'row',
    alignItems: 'center',
    padding:scale(6)
  },
  eachDetail: (fontSize) => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    // paddingHorizontal: scale(4),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  contactDetailsView: {
    flexDirection: FlexProps.COLUMN,
    paddingHorizontal: scale(4),
    flex: 1,
  },
})
