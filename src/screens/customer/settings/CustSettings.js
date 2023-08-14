import React, {useState} from 'react';
import {Text, TouchableOpacity, Image, View} from 'react-native';
import {CustSettingsStyles} from './CustSettingsStyles';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {
  IconSizes,
  FontsFamily,
  SearchDimensions,
  IconNames,
} from '../../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import UpdateModal from '../../../components/organisms/UpdateModal';
import Search from '../../workorder/search/Search';

const CustSettings = ({navigation}) => {
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(true);
  const [search2, setSearch2] = useState('');

  const handlePreferencesPress = () => {
    setShowPreferences(false);
    setUpdateModalVisible(false);
  };
  const searchFilterFunction = (text, action) => {
    if (action === -2) {
      setSearch2(text);
    }
  };

  return (
    <View style={CustSettingsStyles.mainView}>
      <View style={CustSettingsStyles.flexOn}>
        <View style={CustSettingsStyles.flexOn}>
          <View style={CustSettingsStyles.flexOn}>
            <TouchableOpacity onPress={handlePreferencesPress}>
              {showPreferences && (
                <View style={CustSettingsStyles.firstView}>
                  <CustomText
                    txtStyle={CustSettingsStyles.innerTextView}
                    text={Strings.PREFERENCES}
                  />
                  <Icon
                    name={IconNames.ARROWFORWARD}
                    size={IconSizes.SMALL}
                    style={CustSettingsStyles.iconSize}
                    color={Colors.shadow}
                  />
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setUpdateModalVisible(true)}>
              {showPreferences && (
                <View style={CustSettingsStyles.firstView}>
                  <CustomText
                    txtStyle={CustSettingsStyles.innerTextView}
                    text={Strings.UPDATEAPP}
                  />
                  <Icon
                    name={IconNames.ARROWFORWARD}
                    size={IconSizes.SMALL}
                    style={CustSettingsStyles.iconSize}
                    color={Colors.shadow}
                  />
                </View>
              )}
            </TouchableOpacity>
            {!showPreferences && (
              <View style={CustSettingsStyles.flexOn}>
                <View>
                  <Text
                    style={[
                      CustSettingsStyles.headerTextStyle,
                      CustSettingsStyles.headerTextMargin,
                    ]}>
                    {Strings.PRIMARIES}
                  </Text>
                </View>
                <View
                  style={[
                    CustSettingsStyles.bottomLine,
                    CustSettingsStyles.borderBottomColor,
                  ]}
                />

                <View>
                  <View style={CustSettingsStyles.flexDirRow}>
                    <View style={CustSettingsStyles.flexDirRow1}>
                      <View style={CustSettingsStyles.technicianView}>
                        <Image
                          source={require('../../../assets/Images/customerImg.png')}
                          style={CustSettingsStyles.marginView5}
                        />
                      </View>
                      <View>
                        <Text
                          numberOfLines={1}
                          style={CustSettingsStyles.techNameTxt}>
                          {Strings.NAMEPRIMARY}
                        </Text>
                        <Text style={[CustSettingsStyles.techdescTxt]}>
                          {Strings.PRIMARYCONTACT}
                        </Text>
                      </View>
                    </View>
                    <View style={CustSettingsStyles.marginView6}>
                      <View style={CustSettingsStyles.marginView7}>
                        <View>
                          <TouchableOpacity>
                            <Icon
                              name={IconNames.CALL}
                              style={CustSettingsStyles.callIcon}
                              size={IconSizes.SMALL}
                              color={Colors.black}
                            />
                          </TouchableOpacity>
                        </View>
                        <View>
                          <TouchableOpacity>
                            <Icon
                              name={IconNames.VIDEOCAMS}
                              style={CustSettingsStyles.camIcon}
                              size={IconSizes.LARGE}
                              color={Colors.black}
                            />
                          </TouchableOpacity>
                        </View>
                        <View>
                          <TouchableOpacity>
                            <Icon
                              name={IconNames.MAIL}
                              style={CustSettingsStyles.emailIcon}
                              size={IconSizes.SMALL}
                              color={Colors.black}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                  <View style={CustSettingsStyles.techDescView}>
                    <View style={CustSettingsStyles.flexAdd}>
                      <View>
                        <Text
                          style={[
                            CustSettingsStyles.techdescTxt,
                            {fontFamily: FontsFamily.SOFIAPROBOLD},
                          ]}>
                          {Strings.PHNUMBER}
                        </Text>
                      </View>

                      <View>
                        <Text style={[CustSettingsStyles.techdescTxt]}>
                          {Strings.PHONE}
                        </Text>
                      </View>
                    </View>
                    <View style={CustSettingsStyles.flexAdd}>
                      <View>
                        <Text
                          style={[
                            CustSettingsStyles.techdescTxt,
                            {fontFamily: FontsFamily.SOFIAPROBOLD},
                          ]}>
                          {Strings.EMAIL}
                        </Text>
                      </View>

                      <View style={CustSettingsStyles.text9}>
                        <Text
                          numberOfLines={1}
                          style={[CustSettingsStyles.techdescTxt, {}]}>
                          {Strings.FULLMAIL}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={CustSettingsStyles.callchatView} />
                </View>

                <View style={CustSettingsStyles.flexOn}>
                  <View style={{}}>
                    <Text
                      numberOfLines={1}
                      style={CustSettingsStyles.techNameTxt}>
                      {Strings.PRIMARYCNTCT}
                    </Text>
                  </View>

                  <Search
                    onChangeText={text => searchFilterFunction(text, -2)}
                    placeholder={Strings.SEARCH}
                    value={search2}
                    width={SearchDimensions.WIDTH}
                    height={SearchDimensions.HEIGHT}
                    backgroundColor={Colors.searchbgColor}
                    inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                    borderBottomWidth={2}
                    borderBottomColor={Colors.shadowColor}
                    isIconVisible={true}
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
      <UpdateModal
        handleUpdateModal={() => setUpdateModalVisible(false)}
        handleModal={updateModalVisible}
        navigation={navigation}
      />
    </View>
  );
};

export default CustSettings;
