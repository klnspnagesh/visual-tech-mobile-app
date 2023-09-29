import React, {useState} from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {Dropdown} from 'react-native-element-dropdown';
import {Checkbox} from 'react-native-paper';
import {FontsFamily} from '../../../utils/Values';
import EquipmentInfoStyles from './EquipmentInfoStyles';


const EqCondition = [
  {
    id: 0,
    name: 'New',
  },
  {id: 1, name: 'Used'},
];

const EquipmentInfo = ({navigation, route}) => {
  const data = route.params.params;

  const [EquipModalVisible, setEquipModalVisible] = React.useState(false);
  const [fakeCalls, setfakeCalls] = useState(null);
  const [PartsArr, setPartsArr] = useState([]);
  const [mnfgObj, setMnfgObj] = useState({});

  const [isSelected, setSelection] = useState(data?.EqObj.safety_issue);
  const [isChecked, setisChecked] = useState(data?.EqObj.maintenance_issue);
  const [Evalue, setEValue] = useState(data?.EqObj.equipment_type);
  const [Ename, setEname] = useState(data?.EqObj.equpment_name);
  const [partNumvalue, setPartNumValue] = useState(
    data?.EqObj.part_number !== ''
      ? data?.EqObj.part_number
      : 'Select Part Number',
  );
  const [EconditionId, setEconditionId] = useState(
    data?.EqObj.equipment_condition === 'New' ? 0 : 1,
  );
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [isDatePickerVisibleLS, setDatePickerVisibilityLS] = useState(false);
  const [isDatePickerVisibleEW, setDatePickerVisibilityEW] = useState(false);
  const [instDate, setInstDate] = React.useState(
    moment(data?.EqObj.installed_date).format('MM/DD/YYYY'),
  );
  const [LSDate, setLSDate] = React.useState(
    moment(data?.EqObj.last_serviced_date).format('MM/DD/YYYY'),
  );
  const [EWDate, setEWDate] = React.useState(
    moment(data?.EqObj.end_of_warrenty).format('MM/DD/YYYY'),
  );
  const [Eqcomments, setEqcomments] = React.useState(data?.EqObj.instructions);
  const [Eqlocation, setEqlocation] = React.useState(
    data?.EqObj.equipment_location,
  );
  const [ModalNo, setModalNo] = React.useState(data?.EqObj.equipment_modal);
  const [SerialNo, setSerialNo] = React.useState(data?.EqObj.serial_number);
  const [Quantity, setQuantity] = React.useState(
    JSON.stringify(data?.EqObj.quantity),
  );
  const [Cost, setcost] = React.useState(data?.EqObj.cost);
  const [Paid, setpaid] = React.useState(JSON.stringify(data?.EqObj.paid));
  const [BName, setbName] = useState(data?.EqObj.building_name);
  const [AreaServ, setAreaServ] = useState(data?.EqObj.area_served);
  const [RCKws, setRCKws] = useState(data?.EqObj.rating_cap_kws);
  const [Barcode, setbarCode] = useState(data?.EqObj.barcode);
  const [RefType, setRefType] = useState(data?.EqObj.refridgerant_type);
  const [RefQuantity, setRefQuantity] = useState(
    JSON.stringify(data?.EqObj.refridgetant_quantity.first),
  );
  const [User1, setUser1] = useState(data?.EqObj.user1);
  const [User2, setUser2] = useState(data?.EqObj.user2);
  const [CustEquNum, setCustEquNum] = useState(
    JSON.stringify(data?.EqObj.customer_equipment_number),
  );
  const [RefValue, setRefValue] = useState(
    JSON.stringify(data?.EqObj.refridgetant_quantity.second),
  );
  const [AltEquip, setAltEquip] = React.useState(
    data?.EqObj.alternate_equipment,
  );
  const [sevRep, setSevRep] = useState(
    data?.EqObj.primary_service_representive,
  );
  const [yearofCreation, setyearofCreation] = React.useState(
    JSON.stringify(data?.EqObj.year_of_creation),
  );
  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const showDatePickerLS = () => {
    setDatePickerVisibilityLS(true);
  };

  const hideDatePickerLS = () => {
    setDatePickerVisibilityLS(false);
  };

  const showDatePickerEW = () => {
    setDatePickerVisibilityEW(true);
  };

  const hideDatePickerEW = () => {
    setDatePickerVisibilityEW(false);
  };
  //Required this code in future

  // const handleConfirm = date => {
  //   let FDate = moment(date).format('MM/DD/YYYY');
  //   setInstDate(FDate);
  //   hideDatePicker();
  // };
  const handleConfirmLastServd = date => {
    let FDate = moment(date).format('MM/DD/YYYY');
    setLSDate(FDate);
    hideDatePickerLS();
  };
  const handleConfirmEndofWarnty = date => {
    let FDate = moment(date).format('MM/DD/YYYY');
    setEWDate(FDate);
    hideDatePickerEW();
  };


  const renderItemPartNum = item => {
    return (
      <View style={EquipmentInfoStyles.item}>
        <Text style={EquipmentInfoStyles.textItem}>{item.partNbr}</Text>
      </View>
    );
  };


  const equipmentTypeFun = async () => {
    try {
    } catch (err) {}
  };

  const getPartsNoFun = async () => {
    try {
    } catch (err) {}
  };

  const getManufacturDataFun = async () => {
    try {
    } catch (err) {}
  };

  const editEquipFun = async () => {
    const aYearFromNow = new Date();
    aYearFromNow.setFullYear(aYearFromNow.getFullYear() + 20);
    let extndYear = moment(aYearFromNow).format('MM/DD/YYYY');
    let PresDate = new Date();
    PresDate = moment(PresDate).format('MM/DD/YYYY');
    setfakeCalls(PresDate);
    let scheduledDate = moment(data.EqObj.warrantyStarts).format(
      'MM/DD/YYYY hh:mm:ss A',
    );
    let workorderNo = data.EqObj.sono;
    let Error = '';

    if (!yearofCreation) {
      Error = 'Year of Creation ';
    } else if (!Eqlocation) {
      Error = 'Equipment location ';
    } else if (!ModalNo) {
      Error = 'Equipment Modal Number';
    } else if (!SerialNo) {
      Error = 'Equipment Serial No ';
    } else if (!AltEquip) {
      Error = 'Alternate Equipment ';
    } else if (!sevRep) {
      Error = 'Primary Service Representative ';
    } else if (!Quantity) {
      Error = 'Quantity ';
    } else if (!Cost) {
      Error = 'Cost ';
    } else if (!Paid) {
      Error = 'Paid ';
    } else if (!Eqcomments) {
      Error = 'Equipment Instructions ';
    } else if (!BName) {
      Error = 'Building Name ';
    } else if (!AreaServ) {
      Error = 'Area Serviced ';
    } else if (!RCKws) {
      Error = 'RATING/CAP/KWS ';
    } else if (!Barcode) {
      Error = 'BarCode ';
    } else if (!RefType) {
      Error = 'Refrigent Type ';
    } else if (!RefQuantity) {
      Error = 'Refrigent Quantity ';
    } else if (!RefValue) {
      Error = 'Refrigent Value ';
    } else if (!User1) {
      Error = 'User1 ';
    } else if (!User2) {
      Error = 'User2 ';
    } else if (!CustEquNum) {
      Error = 'Customer Equipment Number ';
    }

    if (Error === '') {
      let Input = {
        alternate_equipment: AltEquip,
        area_serviced: AreaServ,
        barcode: Barcode,
        building_name: BName,
        condition: EconditionId,
        cost: Cost,
        customer_id: data.custNo,
        equipment_id: 0,
        equipment_number: 0,
        equipment_type: Evalue,
        id: data.EqObj.equipment_id,
        installed_date: instDate,
        instructions: Eqcomments,
        location: Eqlocation,
        maintainance_issue: isChecked,
        manufacturer: mnfgObj.name,
        mfgNo: mnfgObj.mfgNbr,
        model: ModalNo,
        name: Ename,
        other_exp: EWDate,
        paid_amount: Paid,
        part_exp: LSDate,
        part_number: partNumvalue,
        qtyoz: 0,
        quantity: Quantity,
        rating_cap_kws: RCKws,
        refrigerant_quantity: {
          user_1: User1,
          user_2: User2,
        },
        refrigerant_type: RefType,
        refrigqty: RefQuantity,
        safety_issue: isSelected,
        scheduled_date: scheduledDate,
        serial: SerialNo,
        service_representative: sevRep,
        status: 'active',
        trans_id: data.EqObj.equipment_id + 1,
        warranty_expire_date: extndYear,
        warranty_start_date: instDate,
        wo_id: workorderNo,
        year_of_manufacture: yearofCreation,
      };

      try {
        setfakeCalls(Input);
      } catch (err) {}
    } else {
      setEquipModalVisible(true);
      return;
    }
  };

  const fakeCall = async () => {
    setInstDate(
      moment(data?.EqObj.installed_date).format('MM/DD/YYYY'),
    );
    setfakeCalls(fakeCalls);
   showDatePicker();
   setRefQuantity(data?.EqObj.refridgetant_quantity.first);
   setfakeCalls(EquipModalVisible);
   setPartsArr([]);
   setMnfgObj({});
   setEValue(data?.EqObj.equipment_type);
   setEname(data?.EqObj.equpment_name);
   setEconditionId(
    data?.EqObj.equipment_condition === 'New' ? 0 : 1,
  );
  setfakeCalls(isDatePickerVisible);
  setEqcomments(data?.EqObj.instructions);
setEqlocation(
    data?.EqObj.equipment_location,
  );
setModalNo(data?.EqObj.equipment_modal);
setSerialNo(data?.EqObj.serial_number);
setQuantity(
    JSON.stringify(data?.EqObj.quantity),
  );
setcost(data?.EqObj.cost);
setpaid(JSON.stringify(data?.EqObj.paid));
   EqCondition;
   editEquipFun();
   setUser1(data?.EqObj.user1);
setUser2(data?.EqObj.user2);
setCustEquNum(
    JSON.stringify(data?.EqObj.customer_equipment_number),
  );
setRefValue(
    JSON.stringify(data?.EqObj.refridgetant_quantity.second),
  );
setAltEquip(
    data?.EqObj.alternate_equipment,
  );
setSevRep(
    data?.EqObj.primary_service_representive,
  );
setyearofCreation(
    JSON.stringify(data?.EqObj.year_of_creation),
  );
  hideDatePicker();

  };



  React.useEffect(() => {
    equipmentTypeFun();
    getManufacturDataFun();
    getPartsNoFun();
  }, []);
  console.warn(fakeCall);

  return (
    <View style={EquipmentInfoStyles.topMainView}>
      <ScrollView>
        <View>
          <TouchableWithoutFeedback>
            <View>
              <View style={EquipmentInfoStyles.scrollTopView}>
                <ScrollView nestedScrollEnabled={true}>
                  <TouchableWithoutFeedback>
                    <View>
                      <View
                        style={EquipmentInfoStyles.installedView}>
                        <View>
                          <View>
                            <Text
                              style={EquipmentInfoStyles.installedText}>
                              Installed :
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerEW}
                            style={EquipmentInfoStyles.callenderTuch}>
                            <View style={EquipmentInfoStyles.callenderIconView}>
                            <Icon
                              name="calendar"
                              size={15}
                              style={EquipmentInfoStyles.callender}
                              color={'#000'}
                            />
                            <Text
                            style={EquipmentInfoStyles.installWarr}>
                              {EWDate !== '' ? EWDate : 'Select Date'}
                            </Text>
                            </View>
                          </TouchableOpacity>
                          <DateTimePickerModal
                            isVisible={isDatePickerVisibleEW}
                            mode="date"
                            onConfirm={handleConfirmEndofWarnty}
                            onCancel={hideDatePickerEW}
                          />
                        </View>

                        <View>
                          <View>
                            <Text
                              style={EquipmentInfoStyles.lastServicedText}>
                              Last Serviced :
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={showDatePickerLS}
                            style={EquipmentInfoStyles.lastServicedTuch}>
                              <View style={EquipmentInfoStyles.iconCalenderView}>

                              <Icon
                              name="calendar"
                              size={15}
                              style={EquipmentInfoStyles.iconCalender}
                              color={'#000'}
                            />
                            <Text
                              style={EquipmentInfoStyles.lastSerDate}>
                              {LSDate !== '' ? LSDate : 'Select Date'}
                            </Text>


                              </View>

                          </TouchableOpacity>
                          <DateTimePickerModal
                            isVisible={isDatePickerVisibleLS}
                            mode="date"
                            onConfirm={handleConfirmLastServd}
                            onCancel={hideDatePickerLS}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.custEquipNbrView}>
                        <View>
                          <Text
                            style={EquipmentInfoStyles.custEquipNbrText}>
                            Customer Equipment Number
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.custEquipNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.custEquipNbrInput}
                            placeholder="Customer Equipment Number"
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.partNbrView}>
                        <View>
                          <Text
                            style={EquipmentInfoStyles.partNbrText}>
                            Part Number
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.partNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.partNbrInput}
                            placeholder="Part Number"
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.eqTypeView}>
                        <View style={EquipmentInfoStyles.eqTypeSubView}>
                          <Text style={EquipmentInfoStyles.manuText}>
                            Equipment Type
                          </Text>
                        </View>

                        <Dropdown
                          style={EquipmentInfoStyles.dropdown}
                          placeholderStyle={EquipmentInfoStyles.placeholderStyle}
                          selectedTextStyle={EquipmentInfoStyles.selectedTextStyle}
                          inputSearchStyle={EquipmentInfoStyles.inputSearchStyle}
                          iconStyle={EquipmentInfoStyles.iconStyle}
                          data={PartsArr}
                          maxHeight={180}
                          labelField="label"
                          valueField="value"
                          placeholder={partNumvalue}
                          value={partNumvalue}
                          onChange={item => {
                            setPartNumValue(item.partNbr);
                          }}
                          renderItem={renderItemPartNum}
                        />
                      </View>

                      <View style={EquipmentInfoStyles.manuView}>
                        <View style={EquipmentInfoStyles.manuSubView}>
                          <Text style={EquipmentInfoStyles.manuText}>
                            Manufacturer
                          </Text>
                        </View>

                        <Dropdown
                          style={EquipmentInfoStyles.dropdown}
                          placeholderStyle={EquipmentInfoStyles.placeholderStyle}
                          selectedTextStyle={EquipmentInfoStyles.selectedTextStyle}
                          inputSearchStyle={EquipmentInfoStyles.inputSearchStyle}
                          iconStyle={EquipmentInfoStyles.iconStyle}
                          data={PartsArr}
                          maxHeight={180}
                          labelField="label"
                          valueField="value"
                          placeholder={partNumvalue}
                          value={partNumvalue}
                          onChange={item => {
                            setPartNumValue(item.partNbr);
                          }}
                          renderItem={renderItemPartNum}
                        />
                      </View>
                      <View style={EquipmentInfoStyles.yearView}>
                        <View>
                          <Text
                            style={EquipmentInfoStyles.yearText}>
                            Year of condition
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.yearInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.yearInput}
                            placeholder="Year of condition"
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>

                      <View
                        style={EquipmentInfoStyles.safeIssueView}>
                        <View style={EquipmentInfoStyles.safeIssueSubView}>
                          <View style={EquipmentInfoStyles.safeIssueBottomView}>
                            <Text
                              style={EquipmentInfoStyles.safeIssue}>
                              Safety Issue?
                            </Text>
                          </View>
                          <View style={EquipmentInfoStyles.safeIssueBox}>
                            <Checkbox
                              status={isSelected ? 'checked' : 'unchecked'}
                              onPress={() => {
                                setSelection(!isSelected);
                              }}
                            />
                          </View>
                        </View>

                        <View style={EquipmentInfoStyles.maintainanceView}>
                          <View style={EquipmentInfoStyles.maintainanceSubView}>
                            <Text
                              style={EquipmentInfoStyles.maintainanceText}>
                              Maintainance Issue?
                            </Text>
                          </View>
                          <View style={EquipmentInfoStyles.maintainanceBoxView}>
                            <Checkbox
                              status={isChecked ? 'checked' : 'unchecked'}
                              onPress={() => {
                                setisChecked(!isChecked);
                              }}
                            />
                          </View>
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.eqModalView}>
                        <View style={EquipmentInfoStyles.eqModalSubView}>
                          <Text
                            style={EquipmentInfoStyles.eqText}>
                            Equipment Modal
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.eqModalText}>
                          <TextInput
                            style={EquipmentInfoStyles.eqModalInput}
                            placeholder="Write in the modal of the unit?..."
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.serialNbrView}>
                        <View style={EquipmentInfoStyles.serialNbrSubView}>
                          <Text
                            style={EquipmentInfoStyles.serialNbrText}>
                            Serial Number
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.serialNbrInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.serialNbrInput}
                            placeholder="Write in the serial number of the unit?..."
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.alEqView}>
                        <View style={EquipmentInfoStyles.alEqSubView}>
                          <Text
                            style={EquipmentInfoStyles.alEqText}>
                            Alternate Equipment
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.alEqInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.alEqInput}
                            placeholder="Write in the Alternate Equipment?..."
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.eqLView}>
                        <View style={EquipmentInfoStyles.eqLSubView}>
                          <Text
                            style={EquipmentInfoStyles.eqLText}>
                            Equipment Location
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.eqLInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.eqLInput}
                            placeholder="Write in the Equipment Location?..."
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>
                      <View style={EquipmentInfoStyles.priSerView}>
                        <View style={EquipmentInfoStyles.priSerSubView}>
                          <Text style={{fontFamily: FontsFamily.SOFIAPROBOLD}}>
                            Primary Service Representative
                          </Text>
                        </View>

                        <Dropdown
                          style={EquipmentInfoStyles.dropdown}
                          placeholderStyle={EquipmentInfoStyles.placeholderStyle}
                          selectedTextStyle={EquipmentInfoStyles.selectedTextStyle}
                          inputSearchStyle={EquipmentInfoStyles.inputSearchStyle}
                          iconStyle={EquipmentInfoStyles.iconStyle}
                          data={PartsArr}
                          maxHeight={180}
                          labelField="label"
                          valueField="value"
                          placeholder={partNumvalue}
                          value={partNumvalue}
                          onChange={item => {
                            setPartNumValue(item.partNbr);
                          }}
                          renderItem={renderItemPartNum}
                        />
                      </View>

                      <View
                        style={EquipmentInfoStyles.qanView}>
                        <View style={EquipmentInfoStyles.qaSubView}>
                          <View style={EquipmentInfoStyles.qaSubView2}>
                            <Text
                              style={EquipmentInfoStyles.quaText}>
                              Quantity
                            </Text>
                          </View>
                          <View
                            style={EquipmentInfoStyles.quaInputView}>
                            <TextInput
                              style={EquipmentInfoStyles.quaInput}
                              placeholder="0.00"
                              value={BName}
                              onChangeText={text => setbName(text)}
                            />
                          </View>
                        </View>

                        <View style={EquipmentInfoStyles.costView}>
                          <View style={EquipmentInfoStyles.costSubView}>
                            <Text
                              style={EquipmentInfoStyles.costText}>
                              Cost
                            </Text>
                          </View>
                          <View
                            style={EquipmentInfoStyles.costInputView}>
                            <TextInput
                              style={EquipmentInfoStyles.costInput}
                              placeholder="0.00"
                              value={BName}
                              onChangeText={text => setbName(text)}
                            />
                          </View>
                        </View>

                        <View style={EquipmentInfoStyles.paidView}>
                          <View style={EquipmentInfoStyles.paidSubView}>
                            <Text
                              style={EquipmentInfoStyles.paidText}>
                              Paid
                            </Text>
                          </View>
                          <View
                            style={EquipmentInfoStyles.paidInputView}>
                            <TextInput
                              style={EquipmentInfoStyles.paidInput}
                              placeholder="0.00"
                              value={BName}
                              onChangeText={text => setbName(text)}
                            />
                          </View>
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.instactionView}>
                        <View style={EquipmentInfoStyles.instactionSubView}>
                          <Text
                            style={EquipmentInfoStyles.instactionText}>
                            Instructions
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.instactionInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.instactionInput}
                            placeholder="Please Fill Equipment Details"
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.bNameView}>
                        <View style={EquipmentInfoStyles.bNameSubView}>
                          <Text
                            style={EquipmentInfoStyles.bNameText}>
                            Building Name
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.bNameInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.bNameInput}
                            placeholder="Please Fill Building Name Here.."
                            value={BName}
                            onChangeText={text => setbName(text)}
                          />
                        </View>
                      </View>

                      <TouchableOpacity>
                        <View style={EquipmentInfoStyles.areaView}>
                          <View style={EquipmentInfoStyles.areaSubView}>
                            <Text
                              style={EquipmentInfoStyles.areaText}>
                              Area Serviced
                            </Text>
                          </View>
                          <View
                            style={EquipmentInfoStyles.areaInputView}>
                            <TextInput
                              style={EquipmentInfoStyles.areaInput}
                              placeholder="Please Fill Area Serviced Here.."
                              value={AreaServ}
                              onChangeText={text => setAreaServ(text)}
                            />
                          </View>
                        </View>
                      </TouchableOpacity>

                      <View style={EquipmentInfoStyles.rartingView}>
                        <View style={EquipmentInfoStyles.rartingSubView}>
                          <Text
                            style={EquipmentInfoStyles.ratingText}>
                            Rating/Cap/Kws
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.rartingInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.rartingInput}
                            placeholder="Please Fill RATING/CAP/KWS Here.."
                            value={RCKws}
                            onChangeText={text => setRCKws(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.barCView}>
                        <View style={EquipmentInfoStyles.barCSubView}>
                          <Text
                            style={EquipmentInfoStyles.barCText}>
                            Bar Code
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.barCInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.barCInput}
                            placeholder="N/A"
                            value={Barcode}
                            onChangeText={text => setbarCode(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.eIdView}>
                        <View style={EquipmentInfoStyles.eIdSubView}>
                          <Text
                            style={EquipmentInfoStyles.eIdText}>
                            Equipment Id
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.eIdInputView}>
                          <Text
                            style={EquipmentInfoStyles.eIdInput}>
                            Equipment Id
                          </Text>
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.refTypeView}>
                        <View style={EquipmentInfoStyles.refSubTypeView}>
                          <Text
                            style={EquipmentInfoStyles.refTypeText}>
                            Refrigerant Type
                          </Text>
                        </View>
                        <View
                          style={EquipmentInfoStyles.refTypeInputView}>
                          <TextInput
                            style={EquipmentInfoStyles.refTypeInput}
                            placeholder="Please Fill Refrigerant Type ..."
                            value={RefType}
                            onChangeText={text => setRefType(text)}
                          />
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.refQView}>
                        <View style={EquipmentInfoStyles.refQSubView}>
                          <Text
                            style={EquipmentInfoStyles.refQText}>
                            Refrigerant Quantity
                          </Text>
                        </View>

                        <View
                          style={EquipmentInfoStyles.refQInputView}>
                          <Text
                            style={EquipmentInfoStyles.refQInput}>
                            0.00
                          </Text>
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.userView}>
                        <View style={EquipmentInfoStyles.userSubView}>
                          <Text
                            style={EquipmentInfoStyles.userText}>
                            User 1
                          </Text>
                        </View>

                        <View
                          style={EquipmentInfoStyles.userInput}>
                          <Text
                            style={EquipmentInfoStyles.userInputText}>
                            User
                          </Text>
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.noteView}>
                        <View style={EquipmentInfoStyles.noteSubView}>
                          <Text
                            style={EquipmentInfoStyles.noteText}>
                            Note
                          </Text>
                        </View>

                        <View
                          style={EquipmentInfoStyles.noteInputView}>
                          <Text
                            style={EquipmentInfoStyles.noteInput}>
                            Equipment Note
                          </Text>
                        </View>
                      </View>

                      <View style={EquipmentInfoStyles.bottomView} />
                    </View>
                  </TouchableWithoutFeedback>
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>

        <TouchableOpacity
          onPress={() => {
            setEquipModalVisible(true);
          }}>
          <View
            style={EquipmentInfoStyles.buttonView}>
            <Text style={EquipmentInfoStyles.editequiptextview}>SUBMIT EQUIPMENT DATA</Text>
          </View>
        </TouchableOpacity>

        <View style={EquipmentInfoStyles.buttonSubView} />
      </ScrollView>

      <View style={EquipmentInfoStyles.buttonSubView2} />

      <TouchableOpacity
        onPress={() => {
          setEquipModalVisible(true);
        }}>
        <View style={EquipmentInfoStyles.editequipmainview}>
          <Text style={EquipmentInfoStyles.editequiptextview}>Scan Data Photo</Text>
        </View>
      </TouchableOpacity>

      {/* ....................................Equpt info modal....................................... */}
    </View>
  );
};

export default EquipmentInfo;
