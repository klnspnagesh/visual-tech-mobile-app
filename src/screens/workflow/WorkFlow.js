import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import CustomText from '../../components/atoms/CustomText';
import ToggleSwitch from './ToggleSwitch';
import ColorModal from '../workorderdetails/ColorModal';
import AddNoteModal from '../workflow/WorkFlowModals/AddNoteModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import AttachMediaModal from './WorkFlowModals/AttachMediaModal';
import AttachPickerModal from './WorkFlowModals/AttachPickerModal';

const WorkFlow = ({route, navigation}) => {
  const [GeneralFlowExpanded, setGeneralFlowExpanded] = React.useState(false);
  const [InitialWorkFlowExpanded, setInitialWorkFlowExpanded] =
    React.useState(false);
  const [ClosingWorkFlowsExpanded, setClosingWorkFlowsExpanded] =
    React.useState(false);
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [DropDownViewExpanded, setDropDownViewExpanded] = React.useState(false);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [AddNoteModalVisible, setAddNoteModalVisible] = React.useState(false);
  const [AttachMediaModalVisible, setAttachMediaModalVisible] =
    React.useState(false);
  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
    const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] = React.useState(false);

  const funExpand = item => {
    switch (item) {
      case 'GeneralFlow':
        setGeneralFlowExpanded(!GeneralFlowExpanded);
        break;
      case 'InitialWorkFlow':
        setInitialWorkFlowExpanded(!InitialWorkFlowExpanded);
        break;
      case 'ClosingWorkFlow':
        setClosingWorkFlowsExpanded(!ClosingWorkFlowsExpanded);
        break;
      default:
        break;
    }
  };

  return (
    <ScrollView style={WorkFlowStyles.mainView}>
      <View>
        <Collapse
          isExpanded={!GeneralFlowExpanded}
          onToggle={isExpanded => setGeneralFlowExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand('GeneralFlow')}
              style={WorkFlowStyles.collapseHeaderView}>
              <View style={WorkFlowStyles.collapseHeaderIconTxtView}>
                <View style={WorkFlowStyles.iconTxtView}>
                  <Icon
                    name={
                      GeneralFlowExpanded === false
                        ? Strings.ARROWDOWN
                        : Strings.FORWARDARROW
                    }
                    size={IconSizes.LARGE}
                    color={Colors.shadow}
                    style={WorkFlowStyles.iconStyle}
                  />
                  <Text style={WorkFlowStyles.headerTextStyle}>
                    {Strings.GENERALWORKFLOW}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <View style={WorkFlowStyles.descView}>
              <Text style={WorkFlowStyles.descTxt}>
                {Strings.WORKFLOWDESCRIPTION}
              </Text>
              <TouchableOpacity onPress={() => setColorModalVisible(true)}>
                <View style={WorkFlowStyles.descTag}>
                  <Text style={WorkFlowStyles.descTagTxt}>{Strings.TAGS}</Text>
                  <Image
                    source={require('../../assets/Images/Add_round.png')}
                    style={WorkFlowStyles.tagImg}
                  />
                </View>
              </TouchableOpacity>
            </View>
            <View>
              <View style={WorkFlowStyles.tagsMainView}>
                <View style={WorkFlowStyles.tag1View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 1" />
                </View>
                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 2" />
                </View>
                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 3" />
                </View>

                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 4" />
                </View>

                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 5" />
                </View>
                {tagViewExpanded === true ? (
                  ''
                ) : (
                  <TouchableOpacity
                    onPress={() => settagViewExpanded(!tagViewExpanded)}>
                    <Image
                      source={require('../../assets/Images/3dots.png')}
                      style={WorkFlowStyles.threedots}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {tagViewExpanded === true && (
                <View>
                  <View style={WorkFlowStyles.tagsMainView}>
                    <View style={WorkFlowStyles.tag1View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 6"
                      />
                    </View>
                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 7"
                      />
                    </View>
                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 8"
                      />
                    </View>

                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 9"
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => settagViewExpanded(!tagViewExpanded)}>
                      <Icon
                        name={Strings.ARROWUP}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
            <View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>

              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Steps.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      {Strings.TITLEOFSTEP}
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
        <Collapse
          isExpanded={!InitialWorkFlowExpanded}
          onToggle={isExpanded => setInitialWorkFlowExpanded(isExpanded)}>
          <CollapseHeader style={WorkFlowStyles.collapseHeaderbgColor}>
            <TouchableOpacity
              onPress={() => funExpand('InitialWorkFlow')}
              style={WorkFlowStyles.collapseHeaderView}>
              <View style={WorkFlowStyles.collapseHeaderIconTxtView}>
                <View style={WorkFlowStyles.iconTxtView}>
                  <Icon
                    name={
                      InitialWorkFlowExpanded === false
                        ? Strings.ARROWDOWN
                        : Strings.FORWARDARROW
                    }
                    size={IconSizes.LARGE}
                    color={Colors.shadow}
                    style={WorkFlowStyles.iconStyle}
                  />
                  <Text style={WorkFlowStyles.headerTextStyle}>
                    {Strings.INITIALWORKFLOW}
                  </Text>
                </View>
                <View style={WorkFlowStyles.eqptView} />
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <View style={WorkFlowStyles.descView}>
              <Text style={WorkFlowStyles.descTxt}>
                {Strings.WORKFLOWDESCRIPTION}
              </Text>
              <TouchableOpacity onPress={() => setColorModalVisible(true)}>
                <View style={WorkFlowStyles.descTag}>
                  <Text style={WorkFlowStyles.descTagTxt}>TAG</Text>
                  <Image
                    source={require('../../assets/Images/Add_round.png')}
                    style={WorkFlowStyles.tagImg}
                  />
                </View>
              </TouchableOpacity>
            </View>
            <View>
              <View style={WorkFlowStyles.tagsMainView}>
                <View style={WorkFlowStyles.tag1View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 1" />
                </View>
                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 2" />
                </View>
                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 3" />
                </View>

                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 4" />
                </View>

                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 5" />
                </View>
                {tagViewExpanded === true ? (
                  ''
                ) : (
                  <TouchableOpacity
                    onPress={() => settagViewExpanded(!tagViewExpanded)}>
                    <Image
                      source={require('../../assets/Images/3dots.png')}
                      style={WorkFlowStyles.threedots}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {tagViewExpanded === true && (
                <View>
                  <View style={WorkFlowStyles.tagsMainView}>
                    <View style={WorkFlowStyles.tag1View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 6"
                      />
                    </View>
                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 7"
                      />
                    </View>
                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 8"
                      />
                    </View>

                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 9"
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => settagViewExpanded(!tagViewExpanded)}>
                      <Icon
                        name={Strings.ARROWUP}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              <View style={WorkFlowStyles.titlemainView}>
                <TouchableOpacity  onPress={() => setSelectedDocPickerModalVisible(true)}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/attach.png')}
                      style={WorkFlowStyles.titleImgView}
                    />
                    <View>
                      <Text style={WorkFlowStyles.titleofStep}>
                        Attach Media Step 1*
                      </Text>
                      <Text style={WorkFlowStyles.required}>
                        Not {Strings.REQUIRED}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <TouchableOpacity
                  onPress={() => setAttachMediaModalVisible(true)}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/image3.png')}
                      style={WorkFlowStyles.titleImgpenView}
                    />
                    <View>
                      <Text style={WorkFlowStyles.titleofStep}>
                        Attach Media and Note Step 2
                      </Text>
                      <Text style={WorkFlowStyles.required}>
                        {Strings.REQUIRED}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <TouchableOpacity onPress={() => setAddNoteModalVisible(true)}>
                  <View style={WorkFlowStyles.titleSubView}>
                    <Image
                      source={require('../../assets/Images/stepspen.png')}
                      style={WorkFlowStyles.titleImgpenView}
                    />
                    <View>
                      <Text style={WorkFlowStyles.titleofStep}>
                        Add Note Step 3
                      </Text>
                      <Text style={WorkFlowStyles.required}>
                        {Strings.REQUIRED}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/FormMaster.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Fill out Master Form Step 4
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>

              <View>
                <View style={WorkFlowStyles.titlemainView}>
                  <View style={WorkFlowStyles.iconTxtView}>
                    <View>
                      <Image
                        source={require('../../assets/Images/InputData.png')}
                        style={WorkFlowStyles.titleImgView}
                      />
                    </View>
                    <View>
                      <Text style={WorkFlowStyles.titleofStep}>
                        Input Integer Step 5
                      </Text>
                      <Text style={WorkFlowStyles.required}>
                        {Strings.REQUIRED}
                      </Text>
                    </View>
                  </View>

                  <View>
                    <ToggleSwitch
                      disabled={false}
                      isOn={true}
                      onColor={Colors.ToggleonColor}
                      offColor={Colors.ToggleOFFColor}
                      size="small"
                      // onToggle={() => setToggleFun('MainToggle')}
                      icon={
                        <Icon
                          name={Strings.CIRCLEOUTLINE}
                          size={IconSizes.MEDIUMSMALLLARGE}
                        />
                      }
                    />
                  </View>
                </View>
              </View>
            </View>
            <View>
              <View style={WorkFlowStyles.textInptView}>
                <TextInput
                  style={WorkFlowStyles.textInpt}
                  placeholder={Strings.BETWEEN0TO1000}
                  keyboardType="numeric"
                />
                <Text style={WorkFlowStyles.txtIptSideTxt}>Cubic Feet</Text>
              </View>

              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/InputData.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Input Integer Step 6
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/InputData.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Distance Measurement Step 7
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.textInptView}>
                <TextInput
                  style={WorkFlowStyles.textInpt}
                  placeholder={Strings.ENTERDISTANCE}
                  keyboardType="numeric"
                />
                <Text style={WorkFlowStyles.txtIptSideTxt}>Miles</Text>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/InputData.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Input Power Step 8
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.textInptView}>
                <TextInput
                  style={WorkFlowStyles.textInpt}
                  placeholder={Strings.ENTERPOWER}
                  keyboardType="numeric"
                />
                <Text style={WorkFlowStyles.txtIptSideTxt}>Microfarads</Text>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/statusList.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStepDropdown}>
                      Drop Down Step 9
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setDropDownViewExpanded(!DropDownViewExpanded)}>
                <View style={WorkFlowStyles.dropDownMainView}>
                  <View style={WorkFlowStyles.dropDownSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
                      Select Here to Open Drop Down
                    </Text>
                    {DropDownViewExpanded === true ? (
                      <Icon
                        name={Strings.ARROWUP}
                        style={WorkFlowStyles.arrowstyle}
                        size={IconSizes.MEDIUM}
                      />
                    ) : (
                      <Icon
                        style={WorkFlowStyles.arrowstyle}
                        name={Strings.ARROWDOWN}
                        size={IconSizes.MEDIUM}
                      />
                    )}
                  </View>
                </View>
              </TouchableOpacity>

              {DropDownViewExpanded === true && (
                <View>
                  <View style={WorkFlowStyles.dropDownMainViewSub}>
                    <View style={WorkFlowStyles.dropDownSubView}>
                      <Text style={WorkFlowStyles.dropdownStatusTxt}>
                        In Progress
                      </Text>
                    </View>
                  </View>
                  <View style={WorkFlowStyles.dropDownMainViewSub}>
                    <View style={WorkFlowStyles.dropDownSubView}>
                      <Text style={WorkFlowStyles.dropdownStatusTxt}>
                        To Do
                      </Text>
                    </View>
                  </View>
                  <View style={WorkFlowStyles.dropDownMainViewSub}>
                    <View style={WorkFlowStyles.dropDownSubView}>
                      <Text style={WorkFlowStyles.dropdownStatusTxt}>Hold</Text>
                    </View>
                  </View>
                  <View style={WorkFlowStyles.dropDownMainViewSub}>
                    <View style={WorkFlowStyles.dropDownSubView}>
                      <Text style={WorkFlowStyles.dropdownStatusTxt}>
                        Completed
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/InputData.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Yes/No Selection Step 10
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/camera.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Scan Data Step 11
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/InputData.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Master Form Table Step 12
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
              <View style={WorkFlowStyles.titlemainView}>
                <View style={WorkFlowStyles.titleSubView}>
                  <Image
                    source={require('../../assets/Images/Vector.png')}
                    style={WorkFlowStyles.titleImgView}
                  />
                  <View>
                    <Text style={WorkFlowStyles.titleofStep}>
                      Title of Step
                    </Text>
                    <Text style={WorkFlowStyles.required}>
                      {Strings.REQUIRED}
                    </Text>
                  </View>
                </View>
                <View>
                  <ToggleSwitch
                    disabled={false}
                    isOn={true}
                    onColor={Colors.ToggleonColor}
                    offColor={Colors.ToggleOFFColor}
                    size="small"
                    // onToggle={() => setToggleFun('MainToggle')}
                    icon={
                      <Icon
                        name={Strings.CIRCLEOUTLINE}
                        size={IconSizes.MEDIUMSMALLLARGE}
                      />
                    }
                  />
                </View>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
        <Collapse
          isExpanded={!ClosingWorkFlowsExpanded}
          onToggle={isExpanded => setClosingWorkFlowsExpanded(isExpanded)}>
          <CollapseHeader>
            <View style={WorkFlowStyles.notes}>
              <TouchableOpacity
                onPress={() => funExpand('ClosingWorkFlow')}
                style={WorkFlowStyles.collapseHeaderView}>
                <View style={WorkFlowStyles.collapseHeaderIconTxtView}>
                  <View style={WorkFlowStyles.iconTxtView}>
                    <Icon
                      name={
                        ClosingWorkFlowsExpanded === false
                          ? Strings.ARROWDOWN
                          : Strings.FORWARDARROW
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={WorkFlowStyles.iconStyle}
                    />
                    <Text style={WorkFlowStyles.headerTextStyle}>
                      {Strings.CLOSINGWORKFLOW}
                    </Text>
                  </View>
                  <View style={WorkFlowStyles.notesMain} />
                </View>
              </TouchableOpacity>
            </View>
          </CollapseHeader>
          <CollapseBody>
            <View style={WorkFlowStyles.descView}>
              <Text style={WorkFlowStyles.descTxt}>
                {Strings.WORKFLOWDESCRIPTION}
              </Text>
              <TouchableOpacity onPress={() => setColorModalVisible(true)}>
                <View style={WorkFlowStyles.descTag}>
                  <Text style={WorkFlowStyles.descTagTxt}>TAG</Text>
                  <Image
                    source={require('../../assets/Images/Add_round.png')}
                    style={WorkFlowStyles.tagImg}
                  />
                </View>
              </TouchableOpacity>
            </View>
            <View>
              <View style={WorkFlowStyles.tagsMainView}>
                <View style={WorkFlowStyles.tag1View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 1" />
                </View>
                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 2" />
                </View>
                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 3" />
                </View>

                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 4" />
                </View>

                <View style={WorkFlowStyles.tag2View}>
                  <CustomText txtStyle={WorkFlowStyles.tagText} text="TAG 5" />
                </View>
                {tagViewExpanded === true ? (
                  ''
                ) : (
                  <TouchableOpacity
                    onPress={() => settagViewExpanded(!tagViewExpanded)}>
                    <Image
                      source={require('../../assets/Images/3dots.png')}
                      style={WorkFlowStyles.threedots}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {tagViewExpanded === true && (
                <View>
                  <View style={WorkFlowStyles.tagsMainView}>
                    <View style={WorkFlowStyles.tag1View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 6"
                      />
                    </View>
                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 7"
                      />
                    </View>
                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 8"
                      />
                    </View>

                    <View style={WorkFlowStyles.tag2View}>
                      <CustomText
                        txtStyle={WorkFlowStyles.tagText}
                        text="TAG 9"
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => settagViewExpanded(!tagViewExpanded)}>
                      <Icon
                        name={Strings.ARROWUP}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              <TouchableOpacity onPress={() => setCompleteWoModalVisible(true)}>
                <View style={WorkFlowStyles.cmpltBtnMainView}>
                  <View style={WorkFlowStyles.cmpltBtnSubView}>
                    <Text style={WorkFlowStyles.dropdownStatusTxt}>
                      {Strings.COMPLETEWORKORDER}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
              <View style={WorkFlowStyles.bottomView} />
            </View>
          </CollapseBody>
        </Collapse>
        <ColorModal
          handlecolorModal={() => setColorModalVisible(false)}
          handleCloseModal={ColorModalVisible}
          navigation={navigation}
        />
        <AddNoteModal
          handleAddNoteModal={() => setAddNoteModalVisible(false)}
          handleNoteCloseModal={AddNoteModalVisible}
          navigation={navigation}
        />
        <AttachMediaModal
          handleAttachMediaModal={() => setAttachMediaModalVisible(false)}
          handleAttachMediaCloseModal={AttachMediaModalVisible}
          navigation={navigation}
        />
         <AttachPickerModal
          handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
          handleAttachPickerCloseModal={selectedDocPickerModalVisible}
          navigation={navigation}
        />
        <CompleteWoModal
          handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
          handleWoCloseModal={CompleteWoModalVisible}
          navigation={navigation}
        />
      </View>
    </ScrollView>
  );
};

export default WorkFlow;
