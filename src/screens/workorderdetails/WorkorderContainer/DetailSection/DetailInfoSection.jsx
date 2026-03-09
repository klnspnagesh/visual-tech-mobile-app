import React, { memo, useLayoutEffect, useRef, useMemo, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable, ScrollView, Linking } from 'react-native';
import {
    Collapse,
    CollapseHeader,
    CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import { Avatar } from 'react-native-paper';
import ClipBoardIcon from '../../../../assets/Images/list.svg';
import EditPlusIcon from '../../../../assets/Images/EditPlus.svg';
import MemoryBoardIcon from '../../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../../assets/Images/BlueMemoryBoard.svg';
import LocationIcon from '../../../../assets/Images/location.svg';
import useWorkOrderDetailsStore from '../WoDetailStore/useWorkOrderDetailsStore';
import { WoDetailsStyles } from '../../WoDetailsStyles';
import { alignProps, FlexProps, FontsFamily, FontsValues, increaseFontSize, increaseIconSize, JustifyContentProps } from '../../../../utils/Values';
import Colors from '../../../../utils/Colors';
import { useFontSize } from '../../../../components/FontSizeContext';
import Navigation from '../../../../navigation/Navigation';
import { BOTTOM_TAB_NAVIGATION, notesTagsTypes, ORIGINALWOMASTERFIELDS, Varaitions, WINDOWWIDTH } from '../../../../utils/constants';
import Strings from '../../../../utils/Strings';
import { mapsNavigation } from '../../../../config/Environment';
import Workorderstyles from '../../../workorder/workorder/WorkorderStyles';
import { WorkOrderTestIds } from '../../../../utils/AutomationTestId';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { deleteWoAssignment } from '../../../../sqlDatabase/LocalDbComponents/DbAssignmentTable';
import MemoryBoardModalPreview from '../../../memoryBoard/MemoryBoardModalPreview';
import TechnicianModal from '../../../technicians/TechnicianModal';
import ColorModal from '../../ColorModal';
import AddMemoryBoardNote from '../../../memoryBoard/AddMemoryBoardNote';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';
import TagItems from '../../../workorder/workorder/tags/TagItems';
import DeleteTagModal from '../../../workorder/modals/tagdeletemodal/DeleteTagModal';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { shallow, useWorkOrderListStore } from '../../../workorder/Store/WorkOrderListStore';
import db from '../../../../sqlDatabase/SqliteMainDb';
import { useAssignmentTags } from '../AssignSectionData/useAssignSplitData';

const DetailInfoSection = memo(({ sono, assignmentId, customerName, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const [WoTechinicians, setWoTechinicians,] = useState([]);
  const woDetails = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId],
    shallow
  );

  const techniciansById = useWorkOrderListStore((state) => state.techniciansById);

  const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);
  const TechData = useMemo(() => {
    if (!techniciansById || techniciansById.length === 0) return [];
    return techniciansById.filter(tech => tech.assignment_id === assignmentId);
  }, [techniciansById, assignmentId]);
    
    const customerData = useWorkOrderListStore((state) => state.customersById[state.assignments[assignmentId]?.customerId]);
        const scheduledTime = Array.isArray(TechData)
      ? TechData[0]?.scheduled_time
      : TechData?.scheduled_time || '';
     const assignments = useWorkOrderListStore(state => state.assignments[assignmentId]);
    const tagsById = useAssignmentTags(assignmentId);
      const upsertTagById = useWorkOrderListStore((state) => state.upsertTagById);
      const deleteTagById = useWorkOrderListStore((state) => state.deleteTagById);
    const scheduledDate = Array.isArray(TechData)
      ? TechData[0]?.scheduled
      : TechData?.scheduled || '';

      const {
        // woDetails,
        // woScheduledDate,
        selectedItem,
        setSelectedItem,
        // showHideFields,
        // workodrDetailsTags,
        // WoTechinicians,
        // setWoTechinicians,
        // setworkodrDetailsTags
      } = useTabData();
    const avatariconSizeValue = increaseIconSize(30, iconSize);
    const iconSizeValue = increaseIconSize(20, iconSize);
    const orientation = HandleModeChange();
    const iconColor = mapUrl ? Colors.black : '#f0eeed';
    const rightViewRef = useRef(null);
    const tagsViewRef = useRef(null);
    const reasonViewRef = useRef(null);
    const descViewRef = useRef(null);
    const [ColorModalVisible, setColorModalVisible] = useState(false);
    const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
        useState(false);
    const [TechnicianModalVisible, setTechnicianModalVisible] =
        useState(false);
    const [techName, setTechName] = useState('');
    const [techId, setTechId] = useState('');
      const [DeleteTagModalVisible, setDeleteTagModalVisible] =
        useState(false);
      const [DeleteTag, SetDeleteTag] = useState({});

    const [isNoteModalVisible, setNoteModalVisible] = useState(false);
    const [isInMemoryBoard, setIsInMemoryBoard] = useState(false);
    const [MemoryBoardPreview, setMemoryBoardPreview] = useState(false);
    const [equipmentId, setEquipmentId] = useState('');
    const [serviceId, setServiceId] = useState('');
    const [workflowId, setWorkflowId] = useState('');
    // const [selectedItem, setSelectedItem] = useState(null);

    const handleDetailsSelectedNoteId = noteId => {
        setSelectedNoteId2(noteId);
    };
    const [rightEndY, setRightEndY] = useState(0);
    const [tagsStartY, setTagsStartY] = useState(0);
    const [reasonStartY, setReasonStartY] = useState(0);
    const [descStartY, setDescStartY] = useState(0);
    const [expanded, setExpanded] = useState(false);
    const [showDots, setShowDots] = useState(false);
    const containerWidth =
        tagsStartY <= rightEndY - 1
            ? orientation !== 'LANDSCAPE'
                ? WINDOWWIDTH * 0.68
                : isTablet
                    ? WINDOWWIDTH * 1.4
                    : WINDOWWIDTH * 1.6
            : orientation !== 'LANDSCAPE'
                ? WINDOWWIDTH
                : isTablet
                    ? WINDOWWIDTH * 1.6
                    : WINDOWWIDTH * 1.9;

    const scrollWidth = containerWidth * 0.8;
    const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
    const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);

    const detailsInfo = woDetails?.woAdress
    const fullAddress = [
        detailsInfo?.street_1,
        detailsInfo?.street_2,
        detailsInfo?.city,
        detailsInfo?.state,
        detailsInfo?.zip,
        detailsInfo?.country,
    ]
        .filter(Boolean)
        .join(", ");

    const mapUrl = fullAddress ? `${mapsNavigation?.locationUrl}${encodeURIComponent(fullAddress)}` : 'null';


  const visibleFields = useMemo(() => {
    const map = {};

    showHideFields?.forEach(field => {
      map[field.master_field] = field.view;
    });

    return map;
  }, [showHideFields]);

    
  const isCustomerNameVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.CUSTOMERNAME] &&
    !!customerData?.name;
  const isWoNameVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WORKORDERNAME] &&
    !!woDetails?.name;
  const isAddressVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.ADDRESS] &&
    !!woDetails?.woAdress;
  const isReasonVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WOREASON] &&
    !!woDetails?.reason?.length;
  const isDescriptionVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WODESCRIPTION] &&
    !!woDetails?.description?.length;
  const shouldShowWorkOrderType =
    visibleFields[ORIGINALWOMASTERFIELDS.WOTYPE] &&
    !!woDetails?.work_order_type;
  const shouldShowCallType =
    visibleFields[ORIGINALWOMASTERFIELDS.CALLTYPECODE] &&
    !!woDetails?.call_type_code;
  const isScheduledVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WODATE] &&
    !!scheduledDate;
  const isScheduledTimeVisible =
    visibleFields[ORIGINALWOMASTERFIELDS.WOTIME] &&
    !!scheduledTime;
  const isTechnicianVisible = visibleFields[
    ORIGINALWOMASTERFIELDS.WOTECHNICIAN
  ];
  const isWoCommentVisible = visibleFields[
    ORIGINALWOMASTERFIELDS.WOCOMMENT] && !!woDetails?.work_comment;
  const isBillCommentVisible = visibleFields[ORIGINALWOMASTERFIELDS.BILLCOMMENT] && !!woDetails?.bill_comment;



    const navigateToCommuncation = () => {
        Navigation.navigate(BOTTOM_TAB_NAVIGATION, {
            screen: Strings.COMMUNICATION,
            params: {
                ConArr: [],
                sono: sono,
            },
        })
    }

    const phoneLink = () => {
        Linking.openURL(`tel:${customerData?.phone}`,);
    }
    const mapUrlHandler = () => {
        Linking.openURL(mapUrl)
    }
    const memoryBoardToggleHandler = () => {
        setMemoryBoardPreview(!MemoryBoardPreview);
        setSelectedItem({
            ...woDetails,
            type: 'WORKORDER',
        });

    }

    const getNameInitials = (name) => {
        if (!name) return '';
        const nameArray = name.trim().toUpperCase().split(/\s+/);
        if (nameArray.length > 1) {
            // Take first letter of first two words
            return `${nameArray[0][0]}${nameArray[1][0]}`;
        } else {
            // Take first two letters of single word
            return nameArray[0].substring(0, 2);
        }
    };

      const formatViewDate = dateStr => {
        if (!dateStr) return 'Select Date';
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const year = parts[0];
          const month = parts[1].padStart(2, '0');
          const day = parts[2].padStart(2, '0');
          return `${month}/${day}/${year}`;
        }
        return dateStr;
      };

    const addMeomoryboardHandler = () => {
        setAddMemoryBoardModalVisible(true);
    }

      const removeItem = (woId, recentViewId) => {
    setIsInMemoryBoard(false);
  };

    const addTagHandler = () => {
        setServiceId(sono);

        setColorModalVisible(true);

    }

      const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

    const handleNewTagPush = async tag => {
        upsertTagById(tag);
        setServiceId('');
    };

      const deleteTag = value => {
        const tagId = value?.id
          ? MathTruncHandler(value?.id)
          : MathTruncHandler(value?.tag_id);
          deleteTagById(tagId);
      };

    const handleClearAction = () => {
        setServiceId('');
        setEquipmentId('');
        setWorkflowId('');
    };


    const expandImagesHandler = () => {
        setExpanded(true)
    }
    const collapseImagesHandler = () => {
        setExpanded(false)
    }

    const deleteTechFormDetails = async () => {
        const removeDetailsTech = await deleteWoAssignment(techId, sono);
        if (removeDetailsTech > 0) {
            const deletedTech = WoTechinicians.filter(item => item.id !== techId);
            setWoTechinicians(deletedTech);
            setTechnicianModalVisible(false);
        }
    };

    const handleTechnicianModal = (item) => {
        setTechnicianModalVisible(true);
        setTechName(item?.name);
        setTechId(item.id);
    }


    const measure = () => {
        rightViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
            setRightEndY(pageY + height);
        });

        tagsViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
            setTagsStartY(pageY);
        });

        reasonViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
            setReasonStartY(pageY);
        });

        descViewRef.current?.measure((x, y, width, height, pageX, pageY) => {
            setDescStartY(pageY);
        });

    };


  const wolinkedTechs = useCallback(async () => {
    const wotechs = await Promise.all(
      TechData.map(async item => {
        const technicianId = item?.technician_code;

        return new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM Technician WHERE technician_code = ?',
              [technicianId],
              (_tx, results) => {
                if (results.rows.length > 0) {
                  const technician = results.rows.item(0);

                  resolve(technician);
                } else {
                  resolve(null);
                }
              },
              error => {
                reject(error);
              },
            );
          });
        });
      }),
    );

    return wotechs.filter(tech => tech !== null);
  }, [TechData]);
  


    useLayoutEffect(() => {
        measure();
      const fetchTechnicians = async () => {
        try {
          const technicians = await wolinkedTechs();
          setWoTechinicians(technicians);
        } catch (error) {
          console.error('Error fetching technicians:', error);
        }
      };
        fetchTechnicians();
    }, []);

    return (
        <>
                    <Collapse
                isExpanded={!collapseStates.details}
                onToggle={() => toggleCollapse('details')}>
                      <CollapseHeader>
                        <Pressable
                            onPress={() => toggleCollapse('details')}
                          style={WoDetailsStyles.collapseHeaderView}>
                          <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                            <View style={WoDetailsStyles.DetailsStyles}>
                              <View style={WoDetailsStyles.mainSub}>
                                <ClipBoardIcon
                                  width={iconSizeValue}
                                  height={iconSizeValue}
                                  style={{ marginTop: 2 }}
                                />
          
                                <Text style={WoDetailsStyles.headerTextStyle2(fontSize)}>
                                  Info
                                </Text>
                              </View>
          
                              <View style={WoDetailsStyles.servicedatenewView}>
                                <Pressable
                                  onPress={mapUrlHandler}
                                  disabled={!mapUrl}
                                  hitSlop={{ top: 20, bottom: 20, left: 20, right: 0 }}
                                >
                                  <View style={Workorderstyles.locationIconFigma(iconSize)}>
                                    <LocationIcon
                                      width={iconSizeValue}
                                      height={iconSizeValue}
                                      style={{ color: iconColor }}
                                    />
                                  </View>
                                </Pressable>
          
                                  {/* {communicationEnable === true && (
                                  <Pressable
                                    onPress={phoneLink}
                                     hitSlop={{ top: 20, bottom: 20, left: 0, right: 0 }}>
                                    <View style={{ marginRight: 8 }}>
                                      <PhoneIcon
                                        width={iconSizeValue}
                                        height={iconSizeValue}
                                        style={{ color: Colors.black }}
                                      />
                                    </View>
                                  </Pressable>
                                  )} */}
                                  {/* {communicationEnable === true && (
                                  <Pressable
                                    onPress={navigateToCommuncation}
                                    style={{ marginRight: 8 }}>
                                    <View>
                                      <ChatIcon
                                        width={iconSizeValue}
                                        height={iconSizeValue}
                                      />
                                    </View>
                                  </Pressable>
                                  )} */}
          
                                {isInMemoryBoard ? (
                                  <Pressable
                                    testID={WorkOrderTestIds.WoDetailsBlueMemBoard}
                                    onPress={memoryBoardToggleHandler}
                                    style={{ marginRight: 5 }}>
                                    <BlueMemoryBoardIcon
                                      width={iconSizeValue}
                                      height={iconSizeValue}
                                    />
                                  </Pressable>
                                ) : (
                                  <Pressable
                                    testID={WorkOrderTestIds.WoDetailsMemBoard}
                                    onPress={addMeomoryboardHandler}> 
                                    <MemoryBoardIcon
                                      style={{ marginRight: 5 }}
                                      width={iconSizeValue}
                                      height={iconSizeValue}
                                    />
                                  </Pressable>
                                )}
                              </View>
                            </View>
                          </View>
                        </Pressable>
                      </CollapseHeader>
                      <CollapseBody>
                        <View style={WoDetailsStyles.detailsMainView}>
                          <View
                            style={{
                              flexGrow: 1,
                              flexShrink: 1,
                              flexBasis: 0,
                              paddingRight: 8,
                            }}>
                            {isWoNameVisible && (
                              <View style={WoDetailsStyles.servicedateView}>
                                <View>
                                  <Text
                                    style={WoDetailsStyles.servicetypeText(fontSize)}>
                                            {woDetails?.name}
                                  </Text>
                                </View>
                              </View>
                            )}
                            {isCustomerNameVisible && (
                              <View style={WoDetailsStyles.servicedateView}>
                                <View>
                                  <Text
                                    style={WoDetailsStyles.servicetypeText(fontSize)}>
                                    {customerName}
                                  </Text>
                                </View>
                              </View>
                            )}
                            {customerData?.phone && (
                              <View>
                                <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                                        {customerData?.phone
                                            ? `${customerData?.phone.replace(
                                      /(\d{3})(\d{3})(\d{4})/,
                                      (_, areaCode, prefix, lineNumber) =>
                                        `${areaCode}-${prefix}-${lineNumber}`,
                                    )}`
                                    : ''}
                                </Text>
                              </View>
                            )}
          
                            {customerData?.email && (
                              <View style={WoDetailsStyles.servicedateView}>
                                <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                                        { customerData?.email ?? ''}
                                </Text>
                              </View>
                            )}
          
                            {isAddressVisible && (
                              <View>
                                  <View
                                    style={styles.addressView(orientation)}>
                                        {woDetails?.woAdress && (
                                      <Text
                                        style={[
                                          WoDetailsStyles.servicetypeTextstreet(fontSize),
                                          { flexShrink: 1, flexWrap: 'wrap' },
                                        ]}>
                                        {[
                                                    woDetails?.woAdress?.street_1,
                                                    woDetails?.woAdress?.city,
                                                    woDetails?.woAdress?.state,
                                                    woDetails?.woAdress?.country,
                                                    woDetails?.woAdress?.zip,
                                        ]
                                          .filter(Boolean)
                                          .join(', ')}
                                      </Text>
                                    )}
                                  </View>
                                </View>
                              )}
          
                            {/* {...........* Reason................. */}
                            {isReasonVisible && (
                              <View
                                ref={reasonViewRef}
                                style={[
                                  WoDetailsStyles.descriptionView,
                                  {
                                    width:
                                      reasonStartY <= rightEndY - 1
                                        ? orientation !== Varaitions.LANDSCAPE
                                          ? WINDOWWIDTH - (33 / 100) * WINDOWWIDTH
                                          : isTablet ? WINDOWWIDTH * 1.4 : WINDOWWIDTH * 1.5
                                        : orientation !== Varaitions.LANDSCAPE
                                          ? WINDOWWIDTH - 2
                                          : isTablet ? WINDOWWIDTH * 1.6 : WINDOWWIDTH * 1.9,
                                            paddingRight: 5, 
                                  },
                                ]}>
                                <Text style={WoDetailsStyles.descView(fontSize)}>
                                  Reason :
                                  <Text style={WoDetailsStyles.servicetypeReasonText(
                                        fontSize,
                                      )}>
                                    {' '}
                                            {woDetails?.reason}
                                  </Text>
                                </Text>
                              </View>
                            )}
          
          
                          </View>
                          <View
                            style={{
                              flexGrow: 0,
                              flexShrink: 0,
                              paddingLeft: 8,
                              alignItems: 'flex-end',
                            }}>
                            {shouldShowWorkOrderType && (
                              <View style={WoDetailsStyles.servicedateView}>
                                <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                                  {woDetails.work_order_type}
                                </Text>
                              </View>
                            )}
          
                            {shouldShowCallType && (
                              <View style={WoDetailsStyles.servicedateView}>
                                <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                                  {woDetails?.call_type_code}
                                </Text>
                              </View>
                            )}
          
                            {isScheduledVisible && (
                              <View style={WoDetailsStyles.servicedateView}>
                                <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                                  {formatViewDate(scheduledDate)}
                                </Text>
                              </View>
                            )}
          
                            {isScheduledTimeVisible && (
                              <View>
                                <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                                  {moment(scheduledTime, 'HH:mm:ss')
                                    .local()
                                    .format('h:mm A')
                                    .replace(':00', '')}
                                </Text>
                              </View>
                            )}
                            <Pressable
                              testID={WorkOrderTestIds.woTagAddButton}
                              onPress={addTagHandler}
                              >
                              <View
                                ref={rightViewRef}
                                style={WoDetailsStyles.DetailsRighttagView}>
                                <Text
                                  style={WoDetailsStyles.DetailsRightTagTxt(fontSize)}>
                                  Tag
                                </Text>
                                <EditPlusIcon
                                  width={14}
                                  height={14}
                                  style={{ color: Colors.black, marginLeft: 3 ,marginTop:1}}
                                />
                              </View>
                            </Pressable>
                          </View>
                        </View>
          
          
                          {/* ................Descriptiom ,,,,,,,,,,,,,,,,*/}
                          {isDescriptionVisible && (
                            <View
                              ref={descViewRef}
                              style={
                                WoDetailsStyles.descriptionText
                              }>
                              <View>
                                <Text style={WoDetailsStyles.descriptionMainView(fontSize)}>
                                  Description :
                                </Text>
                              </View>
                              <View style={{ marginTop: 1, }}>
                                <Text style={WoDetailsStyles.servicetypeReasonText(
                                  fontSize,
                                )}>
                                  {' '}
                                    {woDetails?.description}
                                </Text>
                              </View>
                            </View>
                          )}
          
                          {isWoCommentVisible && (
                            <View style={styles.woBillHeadingView}>
                              <Text style={styles.woBillHeadingText(fontSize, FontsFamily)}>
                                Work Comment :
                              </Text>
          
                              <View style={{ flexShrink: 1 }}>
                                <Text style={styles.woBillVaule(fontSize, FontsFamily)}>
                                  {' '}
                                    {woDetails?.work_comment}
                                </Text>
                              </View>
                            </View>
                          )}
          
          
          
                          {isBillCommentVisible && (
                            <View style={styles.woBillHeadingView}>
                              <Text style={styles.woBillHeadingText(fontSize, FontsFamily)}>
                                Bill Comment :
                              </Text>
                              <View style={{ flexShrink: 1 }}>
                                <Text style={styles.woBillVaule(fontSize, FontsFamily)}>
                                  {' '}
                                    {woDetails?.bill_comment}
                                </Text>
                              </View>
                            </View>
                          )}
          
                          {tagsById?.length > 0 && (
                            <View
                              ref={tagsViewRef}
                              style={{
                                width: containerWidth,
                                flexDirection: !expanded ? 'row' : 'column'
                              }}
                            >
                              <ScrollView
                                horizontal={expanded ? false : true}
                                showsVerticalScrollIndicator={false}
                                style={{ width: !expanded ? '80%' : 'auto' }}
                              >
                                <View onLayout={(e) => {
                                  const totalWidth = e.nativeEvent.layout.width;
                                  setShowDots(totalWidth > scrollWidth);
                                }}
                                  style={{
                                    flexDirection: 'row',
                                    flexWrap: expanded ? 'wrap' : 'nowrap', // toggle row/column
                                    marginRight: 15,
                                    paddingHorizontal: 10,
                                  }}
                                >
                                  {tagsById?.map((it) => (
                                    <TagItems
                                      key={it.id}
                                      it={it}
                                      handlerLongClick={handlerLongClick}
                                    />
                                  ))}
          
          
                                </View>
          
                              </ScrollView>
                              {!expanded && showDots && (
                                <Pressable onPress={expandImagesHandler}
                                  hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                                  style={Workorderstyles.iconHorizontal}
                                >
                                  <Icon name="ellipsis-horizontal" size={18} color="#555"  />
                                </Pressable>
                              )}
                              {expanded && (
                                <Pressable
                                  hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                                  onPress={collapseImagesHandler}
                                  style={{ alignSelf: 'flex-end', marginTop: 8, marginRight: 10 }}
                                >
                                  <Text style={{ color: '#007AFF', fontWeight: '600' }}>Show Less</Text>
                                </Pressable>
                              )}
                            </View>
                          )}
          
          
                        
          
                        {isTechnicianVisible && (
                          <>
                            <View style={WoDetailsStyles.descriptiontechview}>
                              <Text style={WoDetailsStyles.descView(fontSize)}>
                                Techs :
                              </Text>
                            </View>
          
                            <View
                              style={{
                                flexDirection: 'row',
                                flexWrap: 'wrap',
                                width: '98%',
                                alignSelf: 'center',
                                paddingHorizontal: 5,
                              }}>
                              {WoTechinicians.map((item) => (
                                <View key={item?.id} style={WoDetailsStyles.techsView}>
                                  <Pressable
                                    onPress={()=>handleTechnicianModal(item)}>
                                    <View style={WoDetailsStyles.techsborderView}>
                                        <View style={styles.avatarMainView}>
                                          <View style={styles.avatarSubView}>
                                            <Avatar.Text
                                              size={avatariconSizeValue}
                                              label={getNameInitials(item?.name)}
                                              style={styles.avatar}
                                              labelStyle={styles.labelStyles}
                                            />
                                          </View>
                                        </View>
                                   
          
                                      <Text
                                        numberOfLines={1}
                                        style={WoDetailsStyles.WOtypeTxttech(fontSize)}>
                                        {item?.name}
                                      </Text>
                                    </View>
                                  </Pressable>
                                </View>
                              ))}
                            </View>
                          </>
                        )}
                      </CollapseBody>
                    </Collapse>

            {ColorModalVisible && (<ColorModal
                handlecolorModal={() => setColorModalVisible(false)}
                handleCloseModal={ColorModalVisible}
                navigation={navigation}
                serviceId={serviceId}
                equipmentId={equipmentId}
                workflowId={workflowId}
                onNewTagPush={handleNewTagPush}
                handleClearAction={handleClearAction}
                referenceType={notesTagsTypes.work_order}
            />)}

            {AddMemoryBoardModalVisible && (<AddMemoryBoardNote
                ModalVisible={() => setAddMemoryBoardModalVisible(false)}
                handleModal={AddMemoryBoardModalVisible}
                navigation={navigation}
                mBoardProps={{
                    sono: woDetails?.id,
                    custNo: customerData?.id,
                    customerName: customerData?.name,
                    customerDesc: woDetails?.description,
                }}
                setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
            />)}

            {MemoryBoardPreview && (
                <MemoryBoardModalPreview
                    ModalVisible={() => setMemoryBoardPreview(false)}
                    handleModal={MemoryBoardPreview}
                    navigation={navigation}
                    preview={selectedItem}
                    wodetails={true}
                    removeItem={removeItem}
                    mBoardProps={{
                        sono: woDetails?.id,
                        custNo: customerData?.id,
                        customerName: customerData?.name,
                    }}
                    setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
                />
            )}
            {TechnicianModalVisible && (<TechnicianModal
                props={() => setTechnicianModalVisible(false)}
                deleteTechFormDetails={deleteTechFormDetails}
                props3={TechnicianModalVisible}
                technicianName={techName}
                techItem={WoTechinicians}
                selectedId={techId}
                woId={sono}
            />)}

           {DeleteTagModalVisible && (<DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            tagupdate={value => deleteTag(value)}
          />)}
        </>
    );
});

export default DetailInfoSection;


const styles = StyleSheet.create({
    avatarMainView: {
        height: 40,
        width: 40,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
    },
    avatarSubView: {
        flexDirection: FlexProps.DIRECTIONROW,
        alignItems: alignProps.ITEMSCENTER,
    },
    wocomment: { paddingHorizontal: 12, flexDirection: FlexProps.DIRECTIONROW, marginTop: 1 },
    addressView: orientation => ({
        flexDirection: FlexProps.DIRECTIONROW,
        flexWrap: 'wrap',
        alignItems: alignProps.ITEMSCENTER,
        width: orientation == Varaitions.LANDSCAPE ? '115%' : '120%',
    }),
    labelStyles: { color: Colors.black },
    avatar: {
        backgroundColor: Colors.tochableColor,// customize color
        height: 30, width: 30,
        justifyContent: JustifyContentProps.CONTENTCENTER, alignItems: alignProps.ITEMSCENTER
    },
      woBillHeadingText: (fontSize, FontsFamily) => ({
        fontFamily: FontsFamily.SOFIAPROREGULAR,
        fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
        color: Colors.black2,
        marginRight: 6,
        }),
      woBillVaule: (fontSize, FontsFamily) => ({
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
        letterSpacing: 0.5,
        color: Colors.black2,
      })
});