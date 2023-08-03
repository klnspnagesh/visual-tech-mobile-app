import React, {useState} from 'react';
import {
  Text,
  TouchableOpacity,
  Image,
  View,
  ScrollView,
} from 'react-native';
import {CustSettingsStyles} from './CustSettingsStyles';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {IconSizes, FontsFamily, SearchDimensions} from '../../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import UpdateModal from '../../../components/organisms/UpdateModal';
import Search from '../../workorder/search/Search';


const CustSettings = ({navigation}) => {
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(true);
  const [search1, setSearch1] = useState('');
  const [search2, setSearch2] = useState('');

  const handlePreferencesPress = () => {
    setShowPreferences(false);
    setUpdateModalVisible(false);
  };
  const searchFilterFunction = (text, action) => {
    if (action === -1) {
      setSearch1(text);
    }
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
                    text={'Change Customer Preferences'}
                  />
                  <Icon
                    name="arrow-forward-outline"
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
                    name="arrow-forward-outline"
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
                    {'Primaries'}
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
                      <View style={{}}>
                        <Text
                          numberOfLines={1}
                          style={CustSettingsStyles.techNameTxt}>
                          {'Naga Giridhar'}
                        </Text>
                        <Text style={[CustSettingsStyles.techdescTxt]}>
                          {'Primary Contact'}
                        </Text>
                      </View>
                    </View>
                    <View style={CustSettingsStyles.marginView6}>
                      <View style={CustSettingsStyles.marginView7}>
                        <View>
                          <TouchableOpacity>
                            <Image
                              source={require('../../../assets/Images/Call.png')}
                              style={CustSettingsStyles.callIcon}
                            />
                          </TouchableOpacity>
                        </View>
                        <View>
                          <TouchableOpacity>
                            <Image
                              source={require('../../../assets/Images/videocam.png')}
                              style={CustSettingsStyles.camIcon}
                            />
                          </TouchableOpacity>
                        </View>
                        <View>
                          <TouchableOpacity>
                            <Image
                              source={require('../../../assets/Images/EmailIcon.png')}
                              style={CustSettingsStyles.emailIcon}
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
                          {'Phone Number :'}
                        </Text>
                      </View>

                      <View>
                        <Text style={[CustSettingsStyles.techdescTxt]}>
                          {'+1 9492-011-956'}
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
                          {'Email Address  :'}
                        </Text>
                      </View>

                      <View style={CustSettingsStyles.text9}>
                        <Text
                          numberOfLines={1}
                          style={[CustSettingsStyles.techdescTxt, {}]}>
                          {'saigiridar.g@9packsoftware.com'}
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
                          {'Service Branch:'}
                        </Text>
                      </View>

                      <View style={CustSettingsStyles.textView9}>
                        <Text
                          numberOfLines={2}
                          style={[CustSettingsStyles.techdescTxt]}>
                          {'Spring Field IL/MI Branch, Hi-tech city Zip-500081'}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={CustSettingsStyles.callchatView} />
                </View>

                <View style={CustSettingsStyles.headerView7}>
                  <Text
                    numberOfLines={1}
                    style={CustSettingsStyles.techNameTxt}>
                    {'Spring Field IL/MI Branch'}
                  </Text>
                </View>
                <View style={CustSettingsStyles.flexOn}>
                  <View style={CustSettingsStyles.flexAdd}>
                    <View style={CustSettingsStyles.paddingStoreView}>
                      <View style={CustSettingsStyles.flexAdd}>
                        <View>
                          <Text
                            style={[
                              CustSettingsStyles.techdescTxt,
                              {fontFamily: FontsFamily.SOFIAPROBOLD},
                            ]}>
                            {'Store Number:'}
                          </Text>
                        </View>

                        <View>
                          <Text
                            numberOfLines={2}
                            style={[CustSettingsStyles.techdescTxt]}>
                            {'125ZPS2712'}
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
                            {'Contact:'}
                          </Text>
                        </View>

                        <View>
                          <Text
                            numberOfLines={2}
                            style={[CustSettingsStyles.techdescTxt]}>
                            {'Tom Hanks'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={{}}>
                      <View
                        style={CustSettingsStyles.imgTopView1}>
                        <View>
                          <TouchableOpacity>
                            <Image
                              source={require('../../../assets/Images/user.png')}
                              style={CustSettingsStyles.img1}
                            />
                          </TouchableOpacity>
                        </View>
                        <View>
                          <TouchableOpacity>
                            <Image
                              source={require('../../../assets/Images/locationImg.png')}
                              style={CustSettingsStyles.img2}
                            />
                          </TouchableOpacity>
                        </View>
                        <View>
                          <TouchableOpacity>
                            <Image
                              source={require('../../../assets/Images/bookshelf.png')}
                              style={CustSettingsStyles.img3}
                            />
                          </TouchableOpacity>
                        </View>
                        <View>
                          <TouchableOpacity
                            onPress={() => setShowPreferences(true)}>
                            <Image
                              source={require('../../../assets/Images/ChatNotBackIcon.png')}
                              style={CustSettingsStyles.img4}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View style={{}}>
                    <Text
                      numberOfLines={1}
                      style={CustSettingsStyles.techNameTxt}>
                      {'Please Select new Primary Contact'}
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
                  <ScrollView style={CustSettingsStyles.flexOn}/>

                  <View style={{}}>
                    <Text
                      numberOfLines={2}
                      style={CustSettingsStyles.techNameTxt}>
                      {'Please Select new Primary Branch'}
                    </Text>
                  </View>

                  <Search
                    onChangeText={text => searchFilterFunction(text, -1)}
                    placeholder={Strings.SEARCH}
                    value={search1}
                    width={SearchDimensions.WIDTH}
                    height={SearchDimensions.HEIGHT}
                    backgroundColor={Colors.searchbgColor}
                    inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                    borderBottomWidth={2}
                    borderBottomColor={Colors.shadowColor}
                    isIconVisible={true}
                  />
                  <ScrollView style={CustSettingsStyles.scrollView}/>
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
