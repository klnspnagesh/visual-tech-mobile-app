import React from 'react';
import {View, Text, ScrollView, TouchableOpacity, Image} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Search from '../workorder/search/Search';
import Strings from '../../utils/Strings';
import {
  SearchDimensions,
  FontsFamily,
  JustifyContentProps,
  FlexProps,
  IconSizes,
  IconNames,
  FontsValues,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Loader from '../../utils/Loader';
import {getPreviousWoList} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {LibraryCategories} from '../../utils/Values';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import LibraryStyles from '../library/LibraryStyles';
import {getMediaCenterGalleryAsync} from '../../services/AuthService';
import Header from '../../components/molecules/Header';
import {CommunicationsStyles} from '../communication/CommunicationStyles';

const Mediacenter = ({route, navigation}) => {
  const [pExpanded, setpExpanded] = React.useState(true);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);
  const [partsExpanded, setpartsExpanded] = React.useState(true);
  const [mExpanded, setmExpanded] = React.useState(true);
  const [uExpanded, setuExpanded] = React.useState(true);
  const [IExpanded, setIExpanded] = React.useState(true);
  const [SExpanded, setSExpanded] = React.useState(true);
  const [interExpanded, setinterExpanded] = React.useState(true);
  const [vExpanded, setvExpanded] = React.useState(true);
  const [yExpanded, setyExpanded] = React.useState(true);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [previousWorkorders, setPreviousWorkorders] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');

  const funExpand = item => {
    switch (item) {
      case LibraryCategories.PHOTOS:
        setpExpanded(!pExpanded);
        break;
      case LibraryCategories.GALLERY:
        setGalleryExpanded(!GalleryExpanded);
        break;
      case LibraryCategories.DOCS:
        setdExpanded(!dExpanded);
        break;
      case LibraryCategories.PARTS:
        setpartsExpanded(!partsExpanded);
        break;
      case LibraryCategories.MAINTENANCE:
        setmExpanded(!mExpanded);
        break;
      case LibraryCategories.USER:
        setuExpanded(!uExpanded);
        break;
      case LibraryCategories.INSTALLATION:
        setIExpanded(!IExpanded);
        break;
      case LibraryCategories.SERVICE:
        setSExpanded(!SExpanded);
        break;
      case LibraryCategories.INTERACTIVE:
        setinterExpanded(!interExpanded);
        break;
      case LibraryCategories.VIDEO:
        setvExpanded(!vExpanded);
        break;
      case LibraryCategories.YOUTUBE:
        setyExpanded(!yExpanded);
        break;
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      default:
        break;
    }
  };
  const searchFilterFunction = text => {
    setSearch(text);
  };

  const getPreviousWorkorders = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);

    const res = await getPreviousWoList(user);

    setPreviousWorkorders(res?.PreviousWorkorders);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    setSearch('');
    getPreviousWorkorders();
  }, [getPreviousWorkorders]);

  const getMediaCenterGalleyFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const resJson = await getMediaCenterGalleryAsync(user);
    setWorkOrderAttachments(resJson.gallery);
  };

  React.useEffect(() => {
    getMediaCenterGalleyFun();
  }, []);

  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;
    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }
    return chunkedArr;
  }

  const NavigateToImage = (it, index) => {
    console.log(index, 'index');
    setImageModalVisible(true);
    setImageindex(index);
    SetWoImage(it);
    setWorkOrderAttachments(workOrderAttachments);
  };

  const handleImageIndex = activeIndex => {
    console.log(activeIndex, 'activeIndex');
    setImageindex(activeIndex);
    SetWoImage(workOrderAttachments[activeIndex]);
    setWorkOrderAttachments(workOrderAttachments);
  };

  return (
    <View style={LibraryStyles.mainView}>
      <Header
        IconWidth={IconSizes.SMALL}
        IconHeight={IconSizes.SMALL}
        headerText={Strings.MEDIACENTER}
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
        navigation={navigation}
      />
      <View style={LibraryStyles.secondView}>
        {/* <Search
          onChangeText={text => searchFilterFunction(text)}
          placeholder={Strings.SEARCH}
          value={search}
          width={SearchDimensions.WIDTH}
          height={SearchDimensions.HEIGHT39}
          backgroundColor={Colors.searchbgColor}
          inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
          borderBottomWidth={2}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        /> */}
        <ScrollView>
          <Collapse
            isExpanded={!pExpanded}
            onToggle={isExpanded => setpExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.PHOTOS)}
                style={LibraryStyles.innerView}>
                <View style={[LibraryStyles.mainIconTxt]}>
                  <View style={[LibraryStyles.iconTxt]}>
                    <Icon
                      name={
                        pExpanded === true
                          ? IconNames.CHEVRONDOWN
                          : IconNames.CHEVRONFORWARD
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Icon
                      name={IconNames.IMAGES}
                      size={IconSizes.SEMISMALL}
                      color={Colors.black}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Text style={LibraryStyles.typeText}>
                      {Strings.RECENTLYVIEWD}
                    </Text>
                  </View>
                </View>
                <View style={LibraryStyles.borderLine} />
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody />
          </Collapse>

          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View style={LibraryStyles.mainIconTxt}>
                  <View style={LibraryStyles.iconTxt}>
                    <Icon
                      name={
                        GalleryExpanded === true
                          ? IconNames.CHEVRONDOWN
                          : IconNames.CHEVRONFORWARD
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Icon
                      name={IconNames.IMAGES}
                      size={IconSizes.SEMISMALL}
                      color={Colors.black}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Text style={LibraryStyles.typeText}>
                      {Strings.GALLERY} ({workOrderAttachments.length})
                    </Text>
                  </View>
                </View>
                <View style={LibraryStyles.borderLine} />
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={{marginTop: 5}}>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {workOrderAttachments.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {workOrderAttachments.slice(0, 3).map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(data, index)}>
                              <Image
                                key={data.id}
                                source={{uri: data.thumbnail}}
                                style={Workorderstyles.mediaImageStyle}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                        <View>
                          {workOrderAttachments.length > 3 &&
                            !imageViewExpanded && (
                              <TouchableOpacity
                                onPress={() => setimageViewExpanded(true)}
                                style={{
                                  height: 108,
                                  justifyContent: 'flex-end',
                                }}>
                                <Image
                                  source={require('../../assets/Images/elipsehorizontal.png')}
                                  style={Workorderstyles.mediaimgthreedots}
                                />
                              </TouchableOpacity>
                            )}
                        </View>
                      </View>
                    )}
                  </View>
                )}
                {imageViewExpanded && workOrderAttachments.length > 1 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(workOrderAttachments.slice(3), 3).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((it, index) => (
                            <View
                              style={Workorderstyles.mediaspecificImg}
                              key={it.ID}>
                              {console.log(
                                it.id,
                                workOrderAttachments.indexOf(it),
                                'indexit',
                              )}
                              <TouchableOpacity
                                onPress={() =>
                                  NavigateToImage(
                                    it,
                                    workOrderAttachments.indexOf(it),
                                  )
                                }>
                                <Image
                                  source={{uri: it.thumbnail}}
                                  style={Workorderstyles.mediaImageStyle}
                                />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ),
                    )}
                    {imageViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}
                        style={{
                          height: 108,
                          justifyContent: 'flex-end',
                        }}>
                        <Icon
                          name="chevron-up-outline"
                          size={IconSizes.MEDIUM}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>
          <View style={LibraryStyles.collapseView} />
          <Collapse
            isExpanded={!NotesExpanded}
            onToggle={isExpanded => setNotesExpanded(isExpanded)}>
            <CollapseHeader>
              <View style={{justifyContent: JustifyContentProps.CONTENTCENTER}}>
                <TouchableOpacity
                  onPress={() => funExpand(Strings.WODETAILSNOTES)}
                  style={{}}>
                  <View
                    style={{
                      flexDirection: FlexProps.DIRECTIONROW,
                      justifyContent: JustifyContentProps.SPACEBETWEEN,
                    }}>
                    <View
                      style={{
                        flexDirection: FlexProps.DIRECTIONROW,
                      }}>
                      <Icon
                        name={
                          !NotesExpanded
                            ? Strings.CHEVRONDOWNOUTLINE
                            : Strings.CHEVRONFORWARDOUTLINE
                        }
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={LibraryStyles.icon}
                      />
                      <Text style={LibraryStyles.subText}>
                        {'Work Order History'} (
                        {previousWorkorders?.length ?? 0})
                      </Text>
                    </View>

                    <View style={LibraryStyles.onLine} />
                  </View>
                </TouchableOpacity>
              </View>
            </CollapseHeader>
            <CollapseBody>
              {loading === false ? (
                <WorkorderList
                  workorderList={previousWorkorders}
                  params={{...route?.params, cookies: true}}
                  navigation={navigation}
                />
              ) : (
                <Loader />
              )}
            </CollapseBody>
          </Collapse>
          <View style={LibraryStyles.bottomLineTop} />
        </ScrollView>
      </View>
      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        workOrderAttachments={workOrderAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
      />

      <View style={LibraryStyles.bottomLine} />
    </View>
  );
};

export default Mediacenter;
