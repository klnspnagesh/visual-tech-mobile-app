import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Linking,
  StyleSheet,
} from 'react-native';

import { Avatar } from 'react-native-paper';
import PhoneIcon from '../../../../../assets/Images/phone.svg';
import ChatIcon from '../../../../../assets/Images/chat.svg';
import { alignProps, increaseIconSize, JustifyContentProps } from '../../../../../utils/Values';
import Colors from '../../../../../utils/Colors';
import { BOTTOM_TAB_NAVIGATION } from '../../../../../utils/constants';
import Strings from '../../../../../utils/Strings';
import { WoDetailsStyles } from '../../../../workorderdetails/WoDetailsStyles';
import CreateWoUiStyles from '../CreateWoUiStyles';
import { getImageUri } from '../../workOrderUtils/WorkOrderUtils';
import { useFontSize } from '../../../../../components/FontSizeContext';
import { getSponsorCountry } from '../../../../../services/LocalStorage';

const ContactCard = ({
  item,
  size,
  communicationEnable,

  // callbacks
  onPressEdit,
  onLongPressDelete,
  onContactImagePress,
  navigation,
  disabled,
}) => {

  const { fontSize, iconSize } = useFontSize();  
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
          navigation.navigate(BOTTOM_TAB_NAVIGATION, {
            screen: Strings.COMMUNICATION,
            params: {
              ConArr: [],
              // sono: sono,
            },
          })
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
      <TouchableOpacity
        onPress={handleEdit}
        onLongPress={handleDelete}
      style={styles.iconView}>
        <View style={styles.mainView}>

          {/* TOP ROW */}
        <View style={styles.contactTopView}>
          <View style={styles.contactNameView}>
            <TouchableOpacity
            onPress={handleContactEdit}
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
            </TouchableOpacity>

            <Text
              style={[
                CreateWoUiStyles.contactMainText(fontSize),
                { marginLeft: 5, flex: 1, flexWrap: 'wrap' }
              ]}
            >
              {/* {item?.name ? item?.name : `${item.first_name} ${item.last_name}`} */}
              {nameHandler(item)}
            </Text>
          </View>

          {/* RIGHT: ICONS */}
          <View style={styles.contactIconsView}>
            {communicationEnable === true &&
              <>
                {item?.telephone?.length ? (
                  <TouchableOpacity
                    onPress={handlePhoneIcon}
                  >
                    <PhoneIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={{ color: Colors.black, marginRight: 10 }}
                    />
                  </TouchableOpacity>
                ) : (
                  <PhoneIcon
                    style={{ color: '#F0F0F0', marginRight: 10 }}
                    width={iconSizeValue}
                    height={iconSizeValue}
                  />
                )}

                <TouchableOpacity
                  onPress={handleChatIcon}
                >
                  <ChatIcon width={iconSizeValue} height={iconSizeValue} />
                </TouchableOpacity>
              </>
            }
          </View>
        </View>
          <View style={styles.contactDetailsView}>
            <View style={styles.contactDetailsSubView}>
              {item?.telephone && (
                <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                  {item?.formattedPhone || item?.telephone}
                </Text>
              )}

              {item?.email && (
                <Text style={styles.contactEmail}>
                  {item.email}
                </Text>
              )}

              {item?.note && (
                <Text style={styles.contactNote}>
                  {item.note}
                </Text>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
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
        padding: 4,
        borderWidth: 1,
        borderColor: Colors.gray4,
        borderRadius: 4,
        marginTop: 3,
        width: '99%',
    },
    avatar: {
        backgroundColor: Colors.tochableColor,// customize color
        height: 30, width: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    labelStyles:{color:Colors.black},
    eachDetailView: fontSize => ({
     fontSize: fontSize,
    }),
  contactTopView: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contactNameView: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  contactIconsView: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 5,
  },
  contactDetailsView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  contactDetailsSubView:{
    flex: 1,
    paddingLeft: 35,
  },
  contactEmail: {
    fontSize: 13,
    marginTop: 2
  },
  contactNote:{
    fontSize: 13,
    marginTop: 4 }
})
