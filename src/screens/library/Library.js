import React from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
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
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import WorkorderList from '../workorder/workorder/WorkorderList';
import Loader from '../../utils/Loader';
import {getPreviousWoList} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';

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
      case 'photos':
        setpExpanded(!pExpanded);
        break;
      case 'Gallery':
        setGalleryExpanded(!GalleryExpanded);
        break;
      case 'docs':
        setdExpanded(!dExpanded);
        break;
      case 'parts':
        setpartsExpanded(!partsExpanded);
        break;
      case 'maintenance':
        setmExpanded(!mExpanded);
        break;
      case 'user':
        setuExpanded(!uExpanded);
        break;
      case 'installation':
        setIExpanded(!IExpanded);
        break;
      case 'service':
        setSExpanded(!SExpanded);
        break;
      case 'interactive':
        setinterExpanded(!interExpanded);
        break;
      case 'video':
        setvExpanded(!vExpanded);
        break;
      case 'youtube':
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
    setPreviousWorkorders(res?.PreviousWorkorders.filter((workorder) => workorder.id !== route?.params?.sono));
    setLoading(false);
  }, [route?.params?.sono]);
  React.useEffect(() => {
    setSearch('');
    getPreviousWorkorders();
  }, [getPreviousWorkorders, isFocused]);

  return (
    <View style={LibraryStyles.mainView}>
       <View style={LibraryStyles.subView}/>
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
              onPress={() => funExpand('photos')}
              style={LibraryStyles.innerView}>
              <View style={[LibraryStyles.mainIconTxt]}>
                <View style={[LibraryStyles.iconTxt]}>
                  <Icon
                    name={
                      pExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>
                    Recently Viewed Items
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
            <TouchableOpacity onPress={() => funExpand('Gallery')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      GalleryExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>Gallery</Text>
                </View>
              </View>
              <View style={LibraryStyles.borderLine} />
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <Text>hi</Text>
            {/* <FlatList
              data={galleryArr}
              numColumns={3}
              renderItem={({ item, index }) => (
                <View>
                  <Image
                    source={{ uri: item.imgUrl ? item.imgUrl : item.videoUrl }}
                    style={{
                      marginLeft: 15,
                      marginTop: 10,
                      height: 120,
                      width: (windowWidth * 28) / 100,
                      borderRadius: 6,
                    }}
                  />
                </View>
              )}
              keyExtractor={(item, index) => 'key' + index}
            /> */}
          </CollapseBody>
        </Collapse>

        <Collapse
          isExpanded={dExpanded}
          onToggle={isExpanded => setdExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity onPress={() => funExpand('docs')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      dExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>Documents</Text>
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
            <TouchableOpacity onPress={() => funExpand('parts')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      partsExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>Parts Manuals</Text>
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
            <TouchableOpacity onPress={() => funExpand('user')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      uExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>User Manuals</Text>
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
            <TouchableOpacity onPress={() => funExpand('installation')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      IExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>
                    Installation & Operation Manuals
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
            <TouchableOpacity onPress={() => funExpand('service')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      SExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>Service Bulletins</Text>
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
            <TouchableOpacity onPress={() => funExpand('interactive')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      interExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>
                    Interactive Part Diagrams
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
            <TouchableOpacity onPress={() => funExpand('maintenance')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      mExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>Maintenance Log</Text>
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
            <TouchableOpacity onPress={() => funExpand('video')}>
              <View style={LibraryStyles.mainIconTxt}>
                <View style={LibraryStyles.iconTxt}>
                  <Icon
                    name={
                      vExpanded === true
                        ? 'chevron-down-outline'
                        : 'chevron-forward-outline'
                    }
                    size={20}
                    color={'#000'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Icon
                    name={'images'}
                    size={18}
                    color={'black'}
                    style={LibraryStyles.forwardIcon}
                  />
                  <Text style={LibraryStyles.typeText}>
                    Videos Based On Current Equipment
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
                    <Text
                      style={LibraryStyles.subText}>
                      {'Work Order History'} ({previousWorkorders?.length ?? 0})
                    </Text>
                  </View>

                  <View style={LibraryStyles.onLine} />
                </View>
                <Text
                  style={LibraryStyles.text}>
                  {'Previous Work Orders of the some equipment.'}
                </Text>
              </TouchableOpacity>
            </View>
          </CollapseHeader>
          <CollapseBody>
            {loading === false ? (
              <WorkorderList
                workorderList={previousWorkorders}
                params= {{...route?.params, cookies : true}}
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
