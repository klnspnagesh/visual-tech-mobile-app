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

const ContactCard = ({
  item,
  size,
  communicationEnable,

  // callbacks
  onPressEdit,
  onLongPressDelete,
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

  return (
      <TouchableOpacity
        onPress={handleEdit}
        onLongPress={handleDelete}
      style={styles.iconView}>
        <View style={styles.mainView}>

          {/* TOP ROW */}
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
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
              />
            )}

            <Text
              style={[
                CreateWoUiStyles.contactMainText(fontSize),
                { marginLeft: 5, flex: 1, flexWrap: 'wrap' }
              ]}
            >
              {item?.name ? item?.name : `${item.first_name} ${item.last_name}`}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
            <View style={{ flex: 1, paddingLeft: 35 }}>
              {item?.telephone && (
                <Text style={CreateWoUiStyles.contactSubText(fontSize)}>
                  {item?.formattedPhone || item?.telephone}
                </Text>
              )}

              {item?.email && (
                <Text style={{ fontSize: 13, marginTop: 2 }}>
                  {item.email}
                </Text>
              )}

              {item?.note && (
                <Text style={{ fontSize: 13, marginTop: 4 }}>
                  {item.note}
                </Text>
              )}
            </View>

            {/* ICONS */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'flex-end', marginRight: 7 }}>
              {item?.telephone?.length !== 0 ? (
                <TouchableOpacity
                  onPress={() => {
                    Linking.openURL(
                      `tel:${item?.telephone}`,
                    );
                  }}>
                  <PhoneIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                    style={{ color: Colors.black, marginRight: 10 }}
                  />
                </TouchableOpacity>
              ) : (
                <View>
                  <PhoneIcon
                    style={{ color: '#F0F0F0' }}
                    width={iconSizeValue}
                    height={iconSizeValue}
                  />
                </View>
              )}
              {communicationEnable === true && (
                <View style={WoDetailsStyles.callUser}>
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                        screen: Strings.COMMUNICATION,
                        params: {
                          ConArr: dataArr,
                          sono: sono,
                        },
                      })
                    }>
                    <ChatIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </TouchableOpacity>
                </View>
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
        padding: 3,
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
        alignItems: 'center'
    },
    eachDetailView: fontSize => ({
     fontSize: fontSize,
    }),
})
