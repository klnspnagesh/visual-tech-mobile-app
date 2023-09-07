import React, {useState} from 'react';
import {View, Text, ScrollView, TouchableOpacity} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LibraryStyles from './LibraryStyles';
import {useIsFocused} from '@react-navigation/native';
import Search from '../workorder/search/Search';
import Strings from '../../utils/Strings';
import {
  SearchDimensions,
  FontsFamily,
  JustifyContentProps,
  FlexProps,
  IconSizes,
  IconNames,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Loader from '../../utils/Loader';
import {getPreviousWoList} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {LibraryCategories} from '../../utils/Values';

const Library = ({route, navigation}) => {
  const isFocused = useIsFocused();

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
    setPreviousWorkorders(
      res?.PreviousWorkorders.filter(
        workorder => workorder.id !== route?.params?.sono,
      ),
    );
    setLoading(false);
  }, [route?.params?.sono]);
  React.useEffect(() => {
    setSearch('');
    getPreviousWorkorders();
  }, [getPreviousWorkorders, isFocused]);

  return (
    <View style={LibraryStyles.mainView}>
      <View style={LibraryStyles.subView} />
      <Search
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
      />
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
                  <Text style={LibraryStyles.typeText}>{Strings.GALLERY}</Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
        </Collapse>

        <Collapse
          isExpanded={dExpanded}
          onToggle={isExpanded => setdExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity onPress={() => funExpand(LibraryCategories.DOCS)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      dExpanded === true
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
                    {Strings.DOCUMENTS}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
            <View style={LibraryStyles.borderLine} />
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={partsExpanded}
          onToggle={isExpanded => setpartsExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.PARTS)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      partsExpanded === true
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
                    {Strings.PARTSMANUALS}
                  </Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={uExpanded}
          onToggle={isExpanded => setuExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity onPress={() => funExpand(LibraryCategories.USER)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      uExpanded === true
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
                    {Strings.USERMANUALS}
                  </Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={IExpanded}
          onToggle={isExpanded => setIExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.INSTALLATION)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      IExpanded === true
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
                    {Strings.INSTALLATION}
                  </Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={SExpanded}
          onToggle={isExpanded => setSExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.SERVICE)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      SExpanded === true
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
                    {Strings.SERVICEBULLETINS}
                  </Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={interExpanded}
          onToggle={isExpanded => setinterExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.INTERACTIVE)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      interExpanded === true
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
                    {Strings.INTERACTIVE}
                  </Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={mExpanded}
          onToggle={isExpanded => setmExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.MAINTENANCE)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      mExpanded === true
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
                    {Strings.MAINTANANCE}
                  </Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={vExpanded}
          onToggle={isExpanded => setvExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.VIDEO)}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      vExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARDOUTLINE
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
                    {Strings.VIDEOSEQUIP}
                  </Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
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
                      {'Work Order History'} ({previousWorkorders?.length ?? 0})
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

      <View style={LibraryStyles.bottomLine} />
    </View>
  );
};

export default Library;
