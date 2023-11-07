import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowStyles} from './WorkFlowStyles';
import Colors from '../../utils/Colors';
import {IconNames, IconSizes} from '../../utils/Values';
import Strings from '../../utils/Strings';
import ColorModal from '../workorderdetails/ColorModal';
import CompleteWoModal from '../workflow/WorkFlowModals/CompleteWoModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import {
  getWorkFlowsAsync,
  deleteWorkFlowAsync,
} from '../../services/WorkFlowService';
import {Status, WINDOWHEIGHT} from '../../utils/constants';
import WorkFlowSteps from './WorkFlowSteps';
import Loader from '../../utils/Loader';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import DeleteWorkFlowModal from './WorkFlowModals/DeleteWorkFlowModal';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import NetInfo from '@react-native-community/netinfo';
import woresponse from '../../sqlDatabase/LocalDbComponents/DbWoworkFlowRes';
import {useFocusEffect} from '@react-navigation/native';
import ErrorMsgModal from './WorkFlowModals/ErrorMsgModal';
import {checkStepRules} from './CheckStepRules';
import {wostatusasync} from '../../services/WorkOrderService';
import {deleteWorkorderWorkflows} from '../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import RNFetchBlob from 'rn-fetch-blob';
import RNFS from 'react-native-fs';

const WorkFlow = ({route, navigation, title, handleWoStatusFun}) => {
  const sono = route.params.sono;
  const customerNum = route.params.custNo;
  const JobStatusValue = route.params.jobStatus;
  const [AttachContentCheckbox, setAttachContentCheckbox] =
    React.useState(false);
  const [NumericCheckbox, setNumericCheckbox] = React.useState(false);
  const [CompleteFormCheckbox, setCompleteFormCheckbox] = React.useState(false);
  const [YesNoCheckbox, setYesNoCheckbox] = React.useState(false);
  const [TableCheckbox, setTableCheckbox] = React.useState(false);
  const [DropdownCheckbox, setDropdownCheckbox] = React.useState(false);
  const [CreateEqptCheckbox, setCreateEqptCheckbox] = React.useState(false);

  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [tagViewExpanded, setTagViewExpanded] = React.useState({});
  const [CompleteWoModalVisible, setCompleteWoModalVisible] =
    React.useState(false);
  const [workflows, setworkflows] = React.useState([]);
  const [expandedLabel, setExpandedLabel] = React.useState([]);
  const [localFolders, setLocalFolders] = React.useState([]);

  const [loading, setLoading] = React.useState(true);
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [delworkflowId, setdelWorkflowId] = React.useState('');
  const [delworkordWrkflowId, setworkordWrkflowId] = React.useState('');
  const [deleteobj, setdeleteobj] = React.useState('');
  const [DeleteWorkFlowModalVisible, SetDeleteWorkFlowModalVisible] =
    React.useState(false);
  const [workorderwfId, setworkorderwfId] = React.useState('');
  const [workorderworkflowId, setWorkorderworkflowId] = React.useState('');
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [workflowData, setWorkflowData] = React.useState({steps: []});
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [ErrorMsgVisible, setErrorMsgVisible] = React.useState(false);
  const [ErrorMsg, setErrorMsg] = React.useState(null);
  const [stepsError, setStepsError] = React.useState(null);
  NetInfo.fetch().then(state => {
    setinternetConnection(state.isConnected);
  });

  // React.useEffect(() => {
  //   getUpdatedWF();
  // }, [getUpdatedWF]);
  const handleCheckbox = item => {
    let AttachContentRules = [];
    console.log(item, 'line94');
    if (item.required === true && item.resallowNote === false) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Note Required');
    }
    if (item.required === true && item.resallowAttachment === false) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Attachment Required');
    }
    if (item.required === true && item.resallowCustomerView === false) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Customer Share Required');
    }
    if (
      (item.required === true && item.content_note === null) ||
      item.content_note === ''
    ) {
      setErrorMsgVisible(!ErrorMsgVisible);
      AttachContentRules.push('Please Enter Value');
    }
    setErrorMsg(AttachContentRules);

    // switch (value) {
    //   case 'AttachContentCheckbox':
    //     let AttachContentRules = checkStepRules(stepRules, stepRequest);
    //     AttachContentRules?.transaction
    //       ? setAttachContentCheckbox(!AttachContentCheckbox)
    //       : (() => {
    //           setErrorMsgVisible(!ErrorMsgVisible);
    //           setErrorMsg(AttachContentRules);
    //         })();

    //     break;
    //   case 'NumericCheckbox':
    //     console.log(value);

    //     let NumericCheckboxRules = checkStepRules(
    //       stepRules,
    //       stepRequest,
    //       'Add Input Numeric Required',
    //     );
    //     NumericCheckboxRules?.transaction
    //       ? setNumericCheckbox(!NumericCheckbox)
    //       : (() => {
    //           setErrorMsgVisible(!ErrorMsgVisible);
    //           setErrorMsg(NumericCheckboxRules);
    //         })();
    //     break;
    //   case 'CompleteFormCheckbox':
    //     console.log(value);
    //     let CompleteFormCheckboxRules = checkStepRules(stepRules, stepRequest);
    //     CompleteFormCheckboxRules?.transaction
    //       ? setCompleteFormCheckbox(!CompleteFormCheckbox)
    //       : (() => {
    //           setErrorMsgVisible(!ErrorMsgVisible);
    //           setErrorMsg(CompleteFormCheckboxRules);
    //         })();
    //     break;
    //   case 'YesNoCheckbox':
    //     console.log(value);
    //     let YesNoCheckboxRules = checkStepRules(
    //       stepRules,
    //       stepRequest,
    //       'Yes/No Selection Required',
    //     );
    //     YesNoCheckboxRules?.transaction
    //       ? setYesNoCheckbox(!YesNoCheckbox)
    //       : (() => {
    //           setErrorMsgVisible(!ErrorMsgVisible);
    //           setErrorMsg(YesNoCheckboxRules);
    //         })();

    //     break;
    //   case 'TableCheckbox':
    //     console.log(value);
    //     let TableCheckboxRules = checkStepRules(stepRules, stepRequest);
    //     TableCheckboxRules?.transaction
    //       ? setTableCheckbox(!TableCheckbox)
    //       : (() => {
    //           setErrorMsgVisible(!ErrorMsgVisible);
    //           setErrorMsg(TableCheckboxRules);
    //         })();
    //     break;
    //   case 'CreateEqptCheckbox':
    //     console.log(value);
    //     let CreateEqptCheckboxRules = checkStepRules(
    //       stepRules,
    //       stepRequest,
    //       'Scan Data Required',
    //     );
    //     CreateEqptCheckboxRules?.transaction
    //       ? setCreateEqptCheckbox(!CreateEqptCheckbox)
    //       : (() => {
    //           setErrorMsgVisible(!ErrorMsgVisible);
    //           setErrorMsg(CreateEqptCheckboxRules);
    //         })();
    //     break;
    //   case 'DropdownCheckbox':
    //     console.log(value);
    //     let DropdownCheckboxRules = checkStepRules(
    //       stepRules,
    //       stepRequest,
    //       'Dropdown Selection Required',
    //     );
    //     DropdownCheckboxRules?.transaction
    //       ? setDropdownCheckbox(!DropdownCheckbox)
    //       : (() => {
    //           setErrorMsgVisible(!ErrorMsgVisible);
    //           setErrorMsg(DropdownCheckboxRules);
    //         })();

    //     break;
    //   // case 'checkbox1':
    //   //   console.log(value);
    //   //   setCheckbox1(!checkbox1);
    //   //   break;
    //   // case 'checkbox2':
    //   //   console.log(value);
    //   //   setCheckbox2(!checkbox2);
    //   //   break;
    //   // case 'checkbox3':
    //   //   console.log(value);
    //   //   setCheckbox3(!checkbox3);
    //   //   break;
    //   // case 'checkbox4':
    //   //   console.log(value);
    //   //   setCheckbox4(!checkbox4);
    //   //   break;
    //   // case 'checkbox5':
    //   //   console.log(value);
    //   //   setCheckbox5(!checkbox5);
    //   //   break;
    //   // case 'checkbox6':
    //   //   console.log(value);
    //   //   setCheckbox6(!checkbox6);
    //   //   break;

    //   default:
    //     break;
    // }
  };

  // const handleCheckbox = (value, stepRules, stepRequest) => {
  //   switch (value) {
  //     case 'AttachContentCheckbox':
  //       let AttachContentRules = checkStepRules(stepRules, stepRequest);
  //       AttachContentRules?.transaction
  //         ? setAttachContentCheckbox(!AttachContentCheckbox)
  //         : (() => {
  //             setErrorMsgVisible(!ErrorMsgVisible);
  //             setErrorMsg(AttachContentRules);
  //           })();

  //       break;
  //     case 'NumericCheckbox':
  //       console.log(value);

  //       let NumericCheckboxRules = checkStepRules(stepRules, stepRequest);
  //       NumericCheckboxRules?.transaction
  //         ? setNumericCheckbox(!NumericCheckbox)
  //         : (() => {
  //             setErrorMsgVisible(!ErrorMsgVisible);
  //             setErrorMsg(NumericCheckboxRules);
  //           })();
  //       break;
  //     case 'CompleteFormCheckbox':
  //       console.log(value);
  //       let CompleteFormCheckboxRules = checkStepRules(stepRules, stepRequest);
  //       CompleteFormCheckboxRules?.transaction
  //         ? setCompleteFormCheckbox(!CompleteFormCheckbox)
  //         : (() => {
  //             setErrorMsgVisible(!ErrorMsgVisible);
  //             setErrorMsg(CompleteFormCheckboxRules);
  //           })();
  //       break;
  //     case 'YesNoCheckbox':
  //       console.log(value);
  //       let YesNoCheckboxRules = checkStepRules(stepRules, stepRequest);
  //       YesNoCheckboxRules?.transaction
  //         ? setYesNoCheckbox(!YesNoCheckbox)
  //         : (() => {
  //             setErrorMsgVisible(!ErrorMsgVisible);
  //             setErrorMsg(YesNoCheckboxRules);
  //           })();

  //       break;
  //     case 'TableCheckbox':
  //       console.log(value);
  //       let TableCheckboxRules = checkStepRules(stepRules, stepRequest);
  //       TableCheckboxRules?.transaction
  //         ? setTableCheckbox(!TableCheckbox)
  //         : (() => {
  //             setErrorMsgVisible(!ErrorMsgVisible);
  //             setErrorMsg(TableCheckboxRules);
  //           })();
  //       break;
  //     case 'CreateEqptCheckbox':
  //       console.log(value);
  //       let CreateEqptCheckboxRules = checkStepRules(stepRules, stepRequest);
  //       CreateEqptCheckboxRules?.transaction
  //         ? setCreateEqptCheckbox(!CreateEqptCheckbox)
  //         : (() => {
  //             setErrorMsgVisible(!ErrorMsgVisible);
  //             setErrorMsg(CreateEqptCheckboxRules);
  //           })();
  //       break;
  //     case 'DropdownCheckbox':
  //       console.log(value);
  //       let DropdownCheckboxRules = checkStepRules(stepRules, stepRequest);
  //       DropdownCheckboxRules?.transaction
  //         ? setDropdownCheckbox(!DropdownCheckbox)
  //         : (() => {
  //             setErrorMsgVisible(!ErrorMsgVisible);
  //             setErrorMsg(DropdownCheckboxRules);
  //           })();

  //       break;
  //     default:
  //       break;
  //   }
  // };

  // const getUpdatedWF = React.useCallback(async () => {
  //   if (route.params?.screenName) {
  //     setLoading(true);
  //     const res = WorkFlowsResponseFakeFios;
  //     setworkflows(res.data.workorder_workflow);
  //     setworkorderwfId(res.data.workorder_workflow);
  //     setLoading(false);
  //   }
  // }, [route.params?.screenName]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
    setWorkorderworkflowId('');
  };

  const handleNewTagPush = tag => {
    const updatedWorkflows = workflows?.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = [...workflow.tags, tag];
        return {...workflow, tags: updatedTags};
      }
      return workflow;
    });
    setworkflows(updatedWorkflows);
    setWorkorderworkflowId('');
  };

  const handleWorkflowData = (stepName, data, workorderstepId) => {
    console.log(stepName, data, workorderstepId, 'Nagesh kumar');
    setWorkflowData(prevData => ({
      ...prevData,

      [stepName]: {
        content_note: data,

        work_order_step_id: workorderstepId,
      },
    }));
  };

  const toggleIconExpand = item => {
    let data = [...expandedLabel];
    if (data.includes(item.work_order_workflow_id)) {
      data = data.filter(it => it !== item.work_order_workflow_id);
    } else {
      data.push(item.work_order_workflow_id);
    }
    setExpandedLabel(data);
  };

  const handleDeleteWorkflow = async it => {
    console.log(it, 'line360');
    // const res = await deleteWorkorderWorkflows(it);
    // console.log(res, 'line362');
    setdeleteobj(it);
    setdelWorkflowId(it.workflow_id);
    setworkordWrkflowId(it.work_order_workflow_id);
    SetDeleteWorkFlowModalVisible(true, deleteobj);
  };

  const toggleExpands = item => {
    setTagViewExpanded(prevState => ({
      ...prevState,
      [item.workflow_id]: !prevState[item.workflow_id],
    }));
  };

  const getWorkFlows = React.useCallback(async () => {
    setLoading(true);
    const res = await getWorkFlowsAsync(sono);
    // const res = await woresponse(sono);
    console.log(res, 'workflos254');
    setworkflows(res?.data?.workorder_workflow);
    setLoading(false);
  }, [sono]);

  const DeleteWorkFlows = React.useCallback(async () => {
    const res = await deleteWorkFlowAsync(
      delworkflowId,
      delworkordWrkflowId,
      sono,
    );

    if (res.success) {
      const res = await deleteWorkorderWorkflows(delworkordWrkflowId);
      if (res) {
        Alert.alert(Strings.DELETESUCCESS);
        const deletedWFArr = workflows.filter(
          item => item.work_order_workflow_id !== delworkordWrkflowId,
        );
        setworkflows(deletedWFArr);
        SetDeleteWorkFlowModalVisible(false);
      }
    }
  }, [delworkflowId, delworkordWrkflowId, sono, workflows]);

  const getWoResponse = React.useCallback(async () => {
    await woresponse(sono)
      .then(woresult => {
        console.log(woresult, 'line278');
        setworkflows(woresult[0]);
        setLoading(false);
      })
      .catch(error => {
        console.error('Error:', error);
      });
  }, [sono]);

  const getLocalAttachments = React.useCallback(() => {
    const folderName = 'ninepack';

    // Get the external storage directory (you can change the location as needed)
    const externalDir = RNFS.ExternalDirectoryPath;
    const folderPath = `${externalDir}/${folderName}`;
    RNFetchBlob.fs
      .ls(folderPath)
      .then(files => {
        console.log('List of files and subfolders:', files);

        // You can iterate through the list and read the contents of each file if needed
        for (const file of files) {
          const filePath = `${folderPath}/${file}`;
          RNFetchBlob.fs
            .readFile(filePath, 'base64')
            .then(fileContents => {
              console.log(
                `Read file contents of ${file} in base64:`,
                fileContents,
              );
              localFolders.push(fileContents);
              setLocalFolders(localFolders);
            })
            .catch(error => {
              console.error(`Error reading file ${file} in base64:`, error);
            });
        }
      })
      .catch(error => {
        console.error('Error listing folder contents:', error);
      });
  }, [localFolders]);
  useFocusEffect(
    React.useCallback(() => {
      setServiceId('');
      setEquipmentId('');
      setWorkflowId('');
      // getWorkFlows();
      getWoResponse();
      getLocalAttachments();
      // Alert.alert('workflow');
      // woworkflowstep();
      // internetConnection ? getWorkFlows() : localdbWorkFlows();
      // localdbWorkFlows();
    }, [getLocalAttachments, getWoResponse]),
  );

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

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };

  const handleTagDeletePush = tagId => {
    const updatedWorkflows = workflows.map(workflow => {
      if (workflow.work_order_workflow_id === workorderworkflowId) {
        const updatedTags = workflow.tags.filter(tag => tag.id !== tagId);
        return {...workflow, tags: updatedTags};
      }
      return workflow;
    });
    setworkflows(updatedWorkflows);
    setWorkorderworkflowId('');
  };

  const requiredStepsMissed = [];
  const setCompleteWoFun = async () => {
    workflows.forEach(workflow => {
      workflow?.Workflows_steps?.forEach(step => {
        if (!checkStepRules(step)) {
          console.log('step', step);
          requiredStepsMissed.push(step?.name);
        }
      });
    });
    if (requiredStepsMissed.length > 0) {
      Alert.alert('Please Complete required steps');
    } else {
      const res = await wostatusasync(sono, Status.COMPLETED);
      if (res?.success) {
        console.log('log: >>', res);
      }
    }
    console.log('stepsMissing', requiredStepsMissed);
  };

  return (
    <ScrollView style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View>
          {console.log(
            AttachContentCheckbox,
            NumericCheckbox,
            CompleteFormCheckbox,
            YesNoCheckbox,
            TableCheckbox,
            DropdownCheckbox,
          )}
          {workflows?.length > 0 ? (
            <View>
              {workflows.map((it, index) => (
                <View
                  key={it.workflow_id}
                  // style={{backgroundColor: 'white'}}
                  style={
                    workflows.length - 1 === index
                      ? WorkFlowStyles.highlightedWorkflow
                      : null
                  }>
                  <TouchableOpacity onPress={() => toggleIconExpand(it)}>
                    <View>
                      <View style={WorkFlowStyles.iconView}>
                        <View style={WorkFlowStyles.nameStyle}>
                          <Icon
                            name={
                              !expandedLabel.includes(
                                it.work_order_workflow_id,
                              ) === false
                                ? Strings.ARROWDOWN
                                : Strings.FORWARDARROW
                            }
                            size={IconSizes.LARGE}
                            color={Colors.shadow}
                            style={WorkFlowStyles.iconStyle}
                          />
                          <View>
                            <Text style={WorkFlowStyles.workflownameView}>
                              {it.workflow_name}
                            </Text>
                          </View>

                          <View>
                            <Text style={WorkFlowStyles.stepsCount}>
                              ({it.work_order_steps?.length})
                            </Text>
                          </View>
                        </View>
                        <View
                          pointerEvents={
                            JobStatusValue === Status.COMPLETED
                              ? Status.NONE
                              : Status.AUTO
                          }>
                          <View style={WorkFlowStyles.addTagView}>
                            <View style={WorkFlowStyles.addTagsecondView}>
                              <TouchableOpacity
                                onPress={() => {
                                  setColorModalVisible(true);
                                  setWorkflowId(it?.workflow_id);
                                  setServiceId(sono);
                                  setWorkorderworkflowId(
                                    it?.work_order_workflow_id,
                                  );
                                }}>
                                <View style={WorkFlowStyles.descTag}>
                                  <Text style={WorkFlowStyles.descTagTxt}>
                                    {Strings.TAGS}
                                  </Text>
                                  <Image
                                    source={require('../../assets/Images/addround.png')}
                                    style={WorkFlowStyles.tagImg}
                                  />
                                </View>
                              </TouchableOpacity>
                            </View>

                            <View>
                              <TouchableOpacity
                                onPress={() => handleDeleteWorkflow(it)}>
                                <Icon
                                  name={IconNames.TRASH}
                                  size={IconSizes.SEMISMALL}
                                  color={Colors.red}
                                  style={WorkFlowStyles.delIconView}
                                />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                  <View style={WorkFlowStyles.workorderLabelView}>
                    <View>
                      <Text style={WorkFlowStyles.labelText}>
                        {it.work_order_label}
                      </Text>
                    </View>
                  </View>
                  <View
                    pointerEvents={
                      JobStatusValue === Status.COMPLETED
                        ? Status.NONE
                        : Status.AUTO
                    }>
                    <View style={WorkFlowStyles.tagsView}>
                      {it?.tags?.slice(0, 4).map(tagnames => (
                        <TouchableOpacity
                          onLongPress={() => {
                            handlerLongClick(tagnames);
                            setWorkorderworkflowId(it?.work_order_workflow_id);
                          }}
                          onPress={() => handlerClick(tagnames)}>
                          <View
                            style={WoDetailsStyles.tagNameView}
                            key={tagnames.id}>
                            <Text
                              style={[
                                WoDetailsStyles.tagnameColorStyle,
                                {backgroundColor: tagnames.color},
                              ]}>
                              {tagnames.name && tagnames.name.length > 8
                                ? tagnames.name.substring(0, 8)
                                : tagnames.name || Strings.TAGEMPTY}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                      {it.tags.length > 4 &&
                        !tagViewExpanded[it.workflow_id] && (
                          <TouchableOpacity onPress={() => toggleExpands(it)}>
                            <Image
                              source={require('../../assets/Images/elipsehorizontal.png')}
                              style={WoDetailsStyles.threedots}
                            />
                          </TouchableOpacity>
                        )}
                    </View>
                    {tagViewExpanded[it.workflow_id] && it.tags.length > 4 && (
                      <View style={WorkFlowStyles.tagsexpand}>
                        {chunkArray(it.tags.slice(4), 4).map(
                          (chunk, rowIndex) => (
                            <View
                              key={rowIndex}
                              style={WoDetailsStyles.detailsTags}>
                              {chunk.map(tg => (
                                <TouchableOpacity
                                  onLongPress={() => {
                                    handlerLongClick(tg);
                                    setWorkorderworkflowId(
                                      it?.work_order_workflow_id,
                                    );
                                  }}
                                  onPress={() => handlerClick(tg)}>
                                  <View
                                    style={WoDetailsStyles.tagNameView}
                                    key={tg.id}>
                                    <Text
                                      style={[
                                        WoDetailsStyles.tagnameColorStyle,
                                        {backgroundColor: tg.color},
                                      ]}>
                                      {tg.name && tg.name.length > 8
                                        ? tg.name.substring(0, 8)
                                        : tg.name || Strings.TAGEMPTY}
                                    </Text>
                                  </View>
                                </TouchableOpacity>
                              ))}
                              {rowIndex ===
                                chunkArray(it.tags.slice(4), 4).length - 1 && (
                                <TouchableOpacity
                                  onPress={() => toggleExpands(it)}>
                                  <Icon
                                    name={Strings.CHEVRONUPOUTLINE}
                                    size={IconSizes.MEDIUM}
                                    color={Colors.black2}
                                    style={WoDetailsStyles.chevronUpIcon}
                                  />
                                </TouchableOpacity>
                              )}
                            </View>
                          ),
                        )}
                      </View>
                    )}
                  </View>
                  {expandedLabel.includes(it?.work_order_workflow_id) && (
                    <View style={WorkFlowStyles.labelStyle}>
                      {console.log(it.Workflows_steps, 'steps')}
                      {it.Workflows_steps.map(item => (
                        <View key={item?.name}>
                          <WorkFlowSteps
                            key={item}
                            item={item}
                            route={route}
                            customerNum={customerNum}
                            onChange={handleWorkflowData}
                            handleCheckbox={handleCheckbox}
                            AttachContentCheckbox={AttachContentCheckbox}
                            CompleteFormCheckbox={CompleteFormCheckbox}
                            NumericCheckbox={NumericCheckbox}
                            YesNoCheckbox={YesNoCheckbox}
                            TableCheckbox={TableCheckbox}
                            DropdownCheckbox={DropdownCheckbox}
                            CreateEqptCheckbox={CreateEqptCheckbox}
                            navigation={navigation}
                            workorder_workflow_step_notes={
                              item.notes.workorder_workflow_step_notes
                            } // Pass the updated notes as a prop
                            sono={sono}
                          />

                          <View style={WorkFlowStyles.labelGap} />
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ))}
              <View
                pointerEvents={
                  JobStatusValue === Status.COMPLETED
                    ? Status.NONE
                    : Status.AUTO
                }>
                <TouchableOpacity onPress={setCompleteWoFun}>
                  <View style={WorkFlowStyles.cmpltBtnMainView}>
                    <View style={WorkFlowStyles.cmpltBtnSubView}>
                      <Icon name={IconNames.CLIPBORD} size={IconSizes.MEDIUM} />
                      <Text style={WorkFlowStyles.dropdownStatusTxt}>
                        {Strings.COMPLETEWORKORDER}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
                {localFolders.map(item => (
                  <View>
                    <Image
                      source={{uri: `data:image/png;base64,${item}`}}
                      style={{height: 100, width: 100}}
                    />
                  </View>
                ))}
                <View style={WorkFlowStyles.bottomView} />
              </View>
            </View>
          ) : (
            <View style={WorkFlowStyles.noWorkFlowsView}>
              <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                <Text>{Strings.NOWORKFLOWS}</Text>
              </View>
            </View>
          )}
          <ColorModal
            handlecolorModal={() => setColorModalVisible(false)}
            handleCloseModal={ColorModalVisible}
            navigation={navigation}
            serviceId={serviceId}
            equipmentId={equipmentId}
            workflowId={workflowId}
            work_order_workflow_id={workorderwfId}
            onNewTagPush={handleNewTagPush}
            workorderworkflowId={workorderworkflowId}
            onNewTagPushWorkFlow={handleNewTagPush}
            handleClearAction={handleClearAction}
          />
          <CompleteWoModal
            handleCompleteWoModal={() => setCompleteWoModalVisible(false)}
            handleWoCloseModal={CompleteWoModalVisible}
            navigation={navigation}
            completeData={workflowData}
          />
          <DeleteWorkFlowModal
            handleDeleteWorkFlowModal={() =>
              SetDeleteWorkFlowModalVisible(false)
            }
            handleDeleteWorkflowCloseModal={DeleteWorkFlowModalVisible}
            DeleteWorkFlowsFun={DeleteWorkFlows}
            navigation={navigation}
            workflow={delworkflowId}
            delobject={deleteobj}
            route={route}
          />
          <TagNameModal
            handleTagNameModal={() => setTagNameModalVisible(false)}
            handleTagNameCloseModal={TagNameModalVisible}
            navigation={navigation}
            tagfullname={TagFullName}
          />
          <DeleteTagModal
            handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
            handleDeleteTagCloseModal={DeleteTagModalVisible}
            navigation={navigation}
            tagname={DeleteTag}
            onHandleTagDeletePush={handleTagDeletePush}
            action={'workflow'}
          />
          <ErrorMsgModal
            props={() => setErrorMsgVisible(false)}
            props3={ErrorMsgVisible}
            message={ErrorMsg}
          />
        </View>
      )}
    </ScrollView>
  );
};

export default WorkFlow;
