import React from 'react';
import {View, Text, ScrollView, TouchableOpacity} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import EquipmentLibraryStyles from './EquipmentLibraryStyles';
import {useIsFocused} from '@react-navigation/native';
import Search from '../../workorder/search/Search';
import Strings from '../../../utils/Strings';
import {
  SearchDimensions,
  FontsFamily,
  IconSizes,
  IconNames,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {LibraryCategories} from '../../../utils/Values';

const EquipmentLibrary = ({route, navigation}) => {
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


  React.useEffect(() => {
    setSearch('');
  }, [isFocused]);

  return (
    <View style={EquipmentLibraryStyles.mainView}>
      <View style={EquipmentLibraryStyles.subView} />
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
              style={EquipmentLibraryStyles.innerView}>
              <View style={[EquipmentLibraryStyles.mainIconTxt]}>
                <View style={[EquipmentLibraryStyles.iconTxt]}>
                  <Icon
                    name={
                      pExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.RECENTLYVIEWD}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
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
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      GalleryExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>{Strings.GALLERY}</Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
        </Collapse>

        <Collapse
          isExpanded={dExpanded}
          onToggle={isExpanded => setdExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity onPress={() => funExpand(LibraryCategories.DOCS)}>
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      dExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.DOCUMENTS}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
            <View style={EquipmentLibraryStyles.borderLine} />
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={partsExpanded}
          onToggle={isExpanded => setpartsExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.PARTS)}>
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      partsExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.PARTSMANUALS}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>

        <Collapse
          isExpanded={uExpanded}
          onToggle={isExpanded => setuExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity onPress={() => funExpand(LibraryCategories.USER)}>
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      uExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.USERMANUALS}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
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
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      IExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.INSTALLATION}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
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
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      SExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.SERVICEBULLETINS}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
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
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      interExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.INTERACTIVE}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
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
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      mExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARD
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.MAINTANANCE}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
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
              <View style={EquipmentLibraryStyles.mainIconTxt}>
                <View style={EquipmentLibraryStyles.iconTxt}>
                  <Icon
                    name={
                      vExpanded === true
                        ? IconNames.CHEVRONDOWN
                        : IconNames.CHEVRONFORWARDOUTLINE
                    }
                    size={IconSizes.SMALL}
                    color={Colors.shadow}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={IconNames.IMAGES}
                    size={IconSizes.SEMISMALL}
                    color={Colors.black}
                    style={EquipmentLibraryStyles.forwardIcon}
                  />
                  <Text style={EquipmentLibraryStyles.typeText}>
                    {Strings.VIDEOSEQUIP}
                  </Text>
                </View>
              </View>
              <View style={EquipmentLibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody />
        </Collapse>
        <View style={EquipmentLibraryStyles.collapseView} />

        <View style={EquipmentLibraryStyles.bottomLineTop} />
      </ScrollView>

      <View style={EquipmentLibraryStyles.bottomLine} />
    </View>
  );
};

export default EquipmentLibrary;
