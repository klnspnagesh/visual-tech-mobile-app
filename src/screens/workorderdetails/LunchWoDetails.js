import React, { use, useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import { WoDetailsStyles } from './WoDetailsStyles';
import moment from 'moment';
import Colors from '../../utils/Colors';
import { alignProps, FlexProps, FontsValues, increaseFontSize, increaseIconSize, JustifyContentProps,FontsFamily } from '../../utils/Values';
import {
  Varaitions,
  ORIGINALWOMASTERFIELDS,
} from '../../utils/constants';
import { useFontSize } from '../../components/FontSizeContext';
import db from '../../sqlDatabase/SqliteMainDb';
import Loader from '../../utils/Loader';
import { WorkFlowStyles } from '../workflow/WorkFlowStyles';
import ClipBoardIcon from '../../assets/Images/list.svg';
import { Avatar } from 'react-native-paper';
import useWorkOrderDetailsStore from './WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { useAssignmentTechnicians } from './WorkorderContainer/AssignSectionData/useAssignSplitData';


const LunchWoDetails = ({ route, navigation }) => {
  const {
    sono,
    selectedNoteId,
    interfacenumber,
    woObject,
    assignmentId,
  } = route?.params;

  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);

  const [DetailsExpanded, setDetailsExpanded] = useState(false);
  const [WoTechinicians, setWoTechinicians] = useState([]);
  const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);
  const [initialLoading, setInitialLoading] = useState(false);
  const TechData = useAssignmentTechnicians(assignmentId);

  const avatariconSizeValue = increaseIconSize(30, iconSize);

  const scheduledTime = Array.isArray(TechData)
    ? TechData[0]?.scheduled_time
    : TechData?.scheduled_time || '';

  const scheduledDate = Array.isArray(TechData)
    ? TechData[0]?.scheduled
    : TechData?.scheduled || '';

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


useEffect(() => { 
  const fetchData = async () => {
    setInitialLoading(true);
    try {
      handleTechnicianData(TechData[0]);
    } catch (error) {
      console.error('Error fetching work order details:', error);
    } finally {
      setInitialLoading(false);
    }
  };

  fetchData();
}, [interfacenumber, TechData]);

const isFieldVisible = fieldName =>
    showHideFields?.some(i => i?.master_field === fieldName && i?.view);

  const isTechnicianVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.WOTECHNICIAN,
  );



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





  const wolinkedTechs = useCallback(async (res) => {
        const technicianId = res?.technician_code;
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
  }, []);





  const toggleInfoHandler = (isExpanded) => {
    setDetailsExpanded(isExpanded)
  }


  const isScheduledVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WODATE) &&
    !!scheduledDate;
  const isScheduledTimeVisible =
    isFieldVisible(ORIGINALWOMASTERFIELDS.WOTIME) &&
    !!scheduledTime;


  const handleTechnicianData = async (res) => {
    const workordertechs = await wolinkedTechs(res);
    setWoTechinicians(workordertechs ? [workordertechs] : []);
  }


  return (
    <ScrollView
      style={WoDetailsStyles.mainView}
      key ={assignmentId}
      keyboardShouldPersistTaps="handled">
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>

          <Collapse
            isExpanded={!DetailsExpanded}
            onToggle={toggleInfoHandler}>
            <CollapseHeader>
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
                </View>
              </View>
            </CollapseHeader>
            <CollapseBody>
              <View style={WoDetailsStyles.detailsMainView}>
                <View style={styles.woBillHeadingView}>
                  <Text style={styles.woBillHeadingText(fontSize, FontsFamily)}>
                    Task No :
                  </Text>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={styles.woBillVaule(fontSize, FontsFamily)}>
                      {' '}{interfacenumber}
                    </Text>
                  </View>
                </View>
                <View
                  style={{
                    flexGrow: 0,
                    flexShrink: 0,
                    paddingLeft: 8,
                    alignItems: 'flex-end',
                  }}>

                  {isScheduledVisible && (
                    <View style={WoDetailsStyles.servicedateView}>
                      <Text style={WoDetailsStyles.servicetypeText(fontSize)}>
                        {formatViewDate(scheduledDate)}
                      </Text>
                    </View>
                  )}


                </View>
              </View>

              <View style={WoDetailsStyles.detailsMainView}>

                <View style={styles.woBillHeadingView}>
                  <Text style={styles.woBillHeadingText(fontSize, FontsFamily)}>
                    Code
                  </Text>

                  <View style={{ flexShrink: 1 }}>
                    <Text style={styles.woBillVaule(fontSize, FontsFamily)}>
                      {' '} Lunch
                    </Text>
                  </View>
                </View>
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

              </View>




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
                    {WoTechinicians?.map((item) => (
                      <View key={item?.technician_id || item?.id} style={WoDetailsStyles.techsView}>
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
                      </View>
                    ))}
                  </View>
                </>
              )}
            </CollapseBody>
          </Collapse>




        </View>
      )}
    </ScrollView>
  );
};

export default LunchWoDetails;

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
  customerDetails: iconSize => ({
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginLeft: 8,
    resizeMode: 'contain',
  }),
  wocomment: { paddingHorizontal: 12, flexDirection: 'row', marginTop: 1 },
  addressView: orientation => ({
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    width: orientation == Varaitions.LANDSCAPE ? '115%' : '120%',
  }),
  labelStyles:{color:Colors.black},
  avatar: {
    backgroundColor: Colors.tochableColor,// customize color
    height: 30, width: 30,
    justifyContent: 'center', alignItems: 'center'
  },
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
    marginTop: 7,
    width: '96%',
  },
   woBillHeadingView: {
    paddingHorizontal: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    marginTop: 4,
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
