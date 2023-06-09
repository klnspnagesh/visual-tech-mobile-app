import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WoDetailsStyles} from './WoDetailsStyles';
import NotesItem from './NotesItem';
import moment from 'moment';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import ColorModal from './ColorModal';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import {IconSizes, YEARMONTHDATE, SearchDimensions} from '../../utils/Values';
import Search from '../workorder/search/Search';
import {SubNavigation} from '../../navigation/SubNavigation';
import {
  EQUIPMENT,
  ADDEDITNOTE,
  NOTES,
  BOTTOM_TAB_NAVIGATION,
} from '../../utils/constants';
import NotesStyles from '../notes/notesStyles';
import {searchEquipmentFilter} from '../../utils/SearchUtils';
import {useIsFocused} from '@react-navigation/native';

const WorkOrderDetails = ({route, navigation}) => {
  const {sono, custNo, customerName, jobStatus,selectedNoteId} = route.params;

  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const isFocused = useIsFocused();
  const [WoData, setWoData] = useState(null);
  const [DetailsExpanded, setDetailsExpanded] = React.useState(false);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [EquipmentsExpanded, setEquipmentsExpanded] = React.useState(false);
  const [CommunicationsExpanded, setCommunicationsExpanded] =
    React.useState(false);
  const [TechniciansExpanded, setTechniciansExpanded] = React.useState(false);
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState([]);
  const [workOrderTechnician, setWorkOrderTechnician] = React.useState([]);
  const [workodrDetailsTags, setworkodrDetailsTags] = React.useState([]);
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSDETAILS:
        setDetailsExpanded(!DetailsExpanded);
        break;
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      case Strings.WODETAILSEQUIPMENTS:
        setEquipmentsExpanded(!EquipmentsExpanded);
        break;
      case Strings.WODETAILSCOMMUNICATIONS:
        setCommunicationsExpanded(!CommunicationsExpanded);
        break;
      case Strings.WODETAILSTECHNICIANS:
        setTechniciansExpanded(!TechniciansExpanded);
        break;
      default:
        break;
    }
  };

  const searchFilterFunction = text => {
    searchEquipmentFilter(text, woListforFilter, setWorkOrderList, setSearch);
  };

  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setWorkOrderList(res?.WorkOrderDetails?.equipments);
    setWorkOrderTechnician(res?.WorkOrderDetails?.Technician);
    setworkodrDetailsTags(res?.WorkOrderDetails?.tags);
    setWorkOrderAttachments(res?.WorkOrderDetails?.attachments);
    setWoListforFilter(res?.WorkOrderDetails?.equipments);
    setWoData(res);
    setLoading(false);
  }, [sono, custNo]);

  useEffect(() => {
    setSearch('');
    getWorkOrdersDetails();
    setSelectedNoteId2(selectedNoteId);
  }, [getWorkOrdersDetails,isFocused,selectedNoteId]);

  if (!WoData) {
    return (
      <View style={WoDetailsStyles.loaderView}>
        <Loader />
      </View>
    );
  }

  return (
    <ScrollView style={WoDetailsStyles.mainView}>
      {loading ? (
        <View style={WoDetailsStyles.loaderStyle}>
        <Loader/>
        </View>
      ) : (
        <View>
          <Collapse
            isExpanded={!DetailsExpanded}
            onToggle={isExpanded => setDetailsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSDETAILS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !DetailsExpanded
                          ? Strings.HEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.DETAILS}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.detailsMainView}>
                <View style={WoDetailsStyles.servicedateView}>
                  <Text style={WoDetailsStyles.servicetypeText}>
                    {WoData && WoData.WorkOrderDetails
                      ? WoData.WorkOrderDetails.problem_code
                      : ''}
                  </Text>
                  <Text style={WoDetailsStyles.reqDateTxt}>
                    {WoData && WoData.WorkOrderDetails
                      ? moment(WoData.WorkOrderDetails.request_date).format(
                          YEARMONTHDATE.MMDDYYYY,
                        )
                      : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setColorModalVisible(true)}>
                  <View style={WoDetailsStyles.DetailsRighttagView}>
                    <Text style={WoDetailsStyles.DetailsRightTagTxt}>
                      {Strings.TAGS}
                    </Text>
                    <Image
                      source={require('../../assets/Images/Add_round.png')}
                      style={WoDetailsStyles.DetailsAddImage}
                    />
                  </View>
                </TouchableOpacity>
              </View>
              <View style={WoDetailsStyles.DetailsTagsView}>
                {workodrDetailsTags.slice(0, 4).map(it => (
                  <View
                    style={WoDetailsStyles.alltagsView}>
                    <Text
                      style={[WoDetailsStyles.tagColorStyle,{ backgroundColor: it.color}]}>
                      {it.name}
                    </Text>
                  </View>
                ))}
              </View>
              <View>
                {tagViewExpanded === true && (
                  <View style={WoDetailsStyles.tagExpandedMainView}>
                    <Text style={WoDetailsStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={WoDetailsStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={WoDetailsStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={WoDetailsStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                    <Text style={WoDetailsStyles.allTagsTxt}>
                      {Strings.TAG}
                    </Text>
                  </View>
                )}
              </View>
              <View style={WoDetailsStyles.descriptionView}>
                <Text style={WoDetailsStyles.descTxt}>
                  {WoData.WorkOrderDetails.description}
                </Text>
              </View>

              <View style={WoDetailsStyles.bottomView} />
            </CollapseBody>
          </Collapse>
          <Collapse
            isExpanded={!EquipmentsExpanded}
            onToggle={isExpanded => setEquipmentsExpanded(isExpanded)}>
            <CollapseHeader style={WoDetailsStyles.collapseHeaderbgColor}>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSEQUIPMENTS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !EquipmentsExpanded
                          ? Strings.HEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.EQUIPMENTS} ({workOrderList.length})
                    </Text>
                  </View>
                  <View style={WoDetailsStyles.eqptView}>
                    <TouchableOpacity
                      onPress={() => {
                        SubNavigation({
                          to: EQUIPMENT,
                          params: {woId: sono, custId: custNo},
                          navigation: navigation,
                        });
                      }}>
                      <Image
                        source={require('../../assets/Images/arrow_main.png')}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={NotesStyles.searchTop}>
                <Search
                  onChangeText={text => searchFilterFunction(text)}
                  value={search}
                  width={SearchDimensions.WIDTH}
                  height={SearchDimensions.HEIGHT}
                />
              </View>
              {WoData && WoData.WorkOrderDetails && workOrderList.length > 0 ? (
                <View>
                  {workOrderList.map(item => (
                    <View>
                      <View style={WoDetailsStyles.eqptMainView}>
                        <View>
                          <View>
                            <Text
                              numberofLines={1}
                              style={WoDetailsStyles.eqptTxtView}>
                              {item.equipment_name}
                            </Text>
                          </View>
                        </View>
                        <View style={WoDetailsStyles.srNoView}>
                          <Text style={WoDetailsStyles.srNoTxt}>
                            {Strings.SERIALNUMBER} {item.serial_number}
                          </Text>
                          <TouchableOpacity
                            onPress={() => setColorModalVisible(true)}>
                            <View style={WoDetailsStyles.tagImgView}>
                              <Text style={WoDetailsStyles.tagImgTxt}>
                                {Strings.TAGS}
                              </Text>
                              <Image
                                source={require('../../assets/Images/Add_round.png')}
                                style={WoDetailsStyles.addImgWhite}
                              />
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={WoDetailsStyles.tagExpandedMainView}>
                        <Text style={WoDetailsStyles.allTagsTxt}>
                          {Strings.TAG}
                        </Text>
                        <Text style={WoDetailsStyles.allTagsTxt}>
                          {Strings.TAG}
                        </Text>
                        <Text style={WoDetailsStyles.allTagsTxt}>
                          {Strings.TAG}
                        </Text>
                        <Text style={WoDetailsStyles.allTagsTxt}>
                          {Strings.TAG}
                        </Text>
                        <Text style={WoDetailsStyles.allTagsTxt}>
                          {Strings.TAG}
                        </Text>
                      </View>
                      <View style={WoDetailsStyles.tagExpandedImgMainView}>
                        {workOrderAttachments.map(it => (
                          <View style={WoDetailsStyles.imageStyle}>
                            <TouchableOpacity>
                              <Image
                                key={it.id}
                                source={{uri: it.thumbnail}}
                                style={WoDetailsStyles.imgStyle}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={WoDetailsStyles.noeqptTxt}>
                  {Strings.NOEQUIPMENTS}
                </Text>
              )}
            </CollapseBody>
          </Collapse>
          <View style={WoDetailsStyles.gapView} />
          <Collapse
            isExpanded={!NotesExpanded}
            onToggle={isExpanded => setNotesExpanded(isExpanded)}>
            <CollapseHeader style={WoDetailsStyles.collapseHeaderbgColor}>
              <View style={WoDetailsStyles.notes}>
                <TouchableOpacity
                  onPress={() => funExpand(Strings.WODETAILSNOTES)}
                  style={WoDetailsStyles.collapseHeaderView}>
                  <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                    <View style={WoDetailsStyles.iconTxtView}>
                      <Icon
                        name={
                          !NotesExpanded
                            ? Strings.HEVRONDOWNOUTLINE
                            : Strings.CHEVRONFORWARDOUTLINE
                        }
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      />
                      <Text style={WoDetailsStyles.headerTextStyle}>
                        {Strings.NOTES} ({WoData.notes.length})
                      </Text>
                    </View>
                    <View style={WoDetailsStyles.notesMain}>
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: ADDEDITNOTE,
                            params: {
                              sono: sono,
                              jobStatus: jobStatus,
                              custNo: custNo,
                              customerName: customerName,
                              action: Strings.WORKORDERNOTE,
                              flag : true,
                              navBack: 'true',
                            },

                            navigation: navigation,

                          });
                        }}
                        style={WoDetailsStyles.imageIconView}>
                        <Image
                          source={require('../../assets/Images/add_main.png')}
                          style={WoDetailsStyles.addNoteIcon}
                        />
                        <TouchableOpacity />

                        <TouchableOpacity
                          onPress={() => {
                            SubNavigation({
                              to: NOTES,
                              params: {
                                sono: sono,
                                jobStatus: jobStatus,
                                custNo: custNo,
                                customerName: customerName,
                                action: Strings.WORKORDERNOTE,
                              },
                              navigation: navigation,
                            });
                          }}>
                          <Image
                            source={require('../../assets/Images/arrow_main.png')}
                          />
                        </TouchableOpacity>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            </CollapseHeader>
            <CollapseBody>
              <FlatList
                data={WoData?.notes?.sort((a, b) => b.id - a.id).slice(0, 3)}
                extraData={WoData.notes}
                keyExtractor={item => item.id}
                initialNumToRender={WoData.noteslength}
                renderItem={({item}) => (
                  <NotesItem item={item} params={route.params} action={false} refresh={isFocused} selectedNoteId={selectedNoteId2} />
                )}
              />
            </CollapseBody>
          </Collapse>
          <Collapse
            isExpanded={!CommunicationsExpanded}
            onToggle={isExpanded => setCommunicationsExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSCOMMUNICATIONS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !CommunicationsExpanded
                          ? Strings.HEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.COMMUNICATION}
                    </Text>
                  </View>
                  <View style={WoDetailsStyles.communicationIcn}>
                    <TouchableOpacity style={WoDetailsStyles.imageIconView}>
                      <Image
                        source={require('../../assets/Images/add_main.png')}
                        style={WoDetailsStyles.addNoteIcon}
                      />
                      <TouchableOpacity />

                      <TouchableOpacity
                        onPress={() =>
                          navigation.navigate(BOTTOM_TAB_NAVIGATION, {
                            screen: Strings.COMMUNICATION,
                          })
                        }>
                        <Image
                          source={require('../../assets/Images/arrow_main.png')}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.bottomView} />
            </CollapseBody>
          </Collapse>
          <Collapse
            isExpanded={!TechniciansExpanded}
            onToggle={isExpanded => setTechniciansExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSTECHNICIANS)}
                style={WoDetailsStyles.collapseHeaderView}>
                <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                  <View style={WoDetailsStyles.iconTxtView}>
                    <Icon
                      name={
                        !TechniciansExpanded
                          ? Strings.HEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WoDetailsStyles.iconStyle}
                    />
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {Strings.TECHNICIANS}
                    </Text>
                  </View>
                  <View style={WoDetailsStyles.communicationIcn}>
                    <TouchableOpacity>
                      <Image
                        source={require('../../assets/Images/arrow_right.png')}
                      />
                      <TouchableOpacity />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View>
                <View style={WoDetailsStyles.technicianView}>
                  <Image
                    source={require('../../assets/Images/customerImg.png')}
                    style={WoDetailsStyles.avatarView}
                  />
                  <Text style={WoDetailsStyles.techNameTxt}>
                    {workOrderTechnician.name}
                  </Text>
                </View>
                <View style={WoDetailsStyles.techDescView}>
                  <Text style={WoDetailsStyles.techdescTxt}>
                    {Strings.DESCRIPTION}
                  </Text>
                </View>
                <View style={WoDetailsStyles.callchatView}>
                  <TouchableOpacity>
                    <View style={WoDetailsStyles.callChat}>
                      <Image
                        source={require('../../assets/Images/callImg.png')}
                        style={WoDetailsStyles.callChatImg}
                      />
                      <Text style={WoDetailsStyles.callchatTxt}>
                        {Strings.CALL}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity>
                    <View style={WoDetailsStyles.callChat}>
                      <Image
                        source={require('../../assets/Images/chatImg.png')}
                        style={WoDetailsStyles.callChatImg}
                      />
                      <Text style={WoDetailsStyles.callchatTxt}>
                        {Strings.MESSAGE}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={WoDetailsStyles.bottomView} />
            </CollapseBody>
          </Collapse>
          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
          />
        </View>
      )}
    </ScrollView>
  );
};

export default WorkOrderDetails;
