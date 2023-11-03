import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {TOP_TABS_NAVIGATION} from '../../../utils/constants';

import {
  InserWorkorderWorkFlow,
  InsertWorkorderWorkFlow,
  InsertWorkorderstep,
  PostWorkFlowsAsync,
  getSpecificWorkFlowsAsync,
} from '../../../services/WorkFlowService';
import Strings from '../../../utils/Strings';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  ModalPositions,
} from '../../../utils/Values';
import NetInfo from '@react-native-community/netinfo';
import db from '../../../sqlDatabase/SqliteMainDb';
import insertWorkFlowlistFn from '../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {insertTransactionFun} from '../../../sqlDatabase/LocalDbComponents/CommonTransaction';

const AddWorkFlowModal = ({
  handleAddWorkFlowModal,
  handleAddWorkFlowCloseModal,
  handleWorkFlowHeaderModal,
  route,
  navigation,
}) => {
  console.log(route, 'pigeon');
  const {sono} = route;
  console.log(route, 'tesingworkflows');

  const [selectedOptions, setSelectedOptions] = React.useState([]);
  const [specificWorkFlow, setspecificWorkFlow] = React.useState([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filteredWorkflows, setFilteredWorkflows] = React.useState([]);
  const [internetConnection, setinternetConnection] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  NetInfo.fetch().then(state => {
    console.log('line47?', state.isConnected);
    setinternetConnection(state.isConnected);
  });

  const localdbaddWorkFlows = () => {
    setLoading(true);
    console.log('localdb workflows');
    try {
      db.transaction(function (txn) {
        txn.executeSql(
          'SELECT * from work_Flows',
          [],
          async function (tx, res) {
            console.log(res, 'line57workflows');
            if (res.rows.length === 0) {
              const woflowArr = await insertWorkFlowlistFn(tx);
              console.log(woflowArr, 'line62afterinsert');
            } else {
              tx.executeSql('SELECT * FROM work_Flows', [], (_, results) => {
                const rows = results.rows;
                const data = [];
                console.log(results, 'line66');
                for (let i = 0; i < rows.length; i++) {
                  console.log(rows.item(i), 'test82');
                  data.push(rows.item(i));
                  console.log(data, 'ttt');
                  setspecificWorkFlow(data);
                }
              });
            }
          },
        );
      });
    } catch (error) {
      console.log(error, 'error at line305');
    }
  };
  const getSpecificWorkFlows = React.useCallback(async () => {
    const res = await getSpecificWorkFlowsAsync();

    setspecificWorkFlow(res.data.workflow);
  }, []);

  React.useEffect(() => {
    internetConnection ? getSpecificWorkFlows() : localdbaddWorkFlows();
  }, [getSpecificWorkFlows, internetConnection]);

  const sortWorkflows = React.useCallback(
    order => {
      let sortedWorkflows = [...specificWorkFlow];
      if (order === 'asc') {
        sortedWorkflows = sortedWorkflows.sort((a, b) =>
          a.workflow_name.localeCompare(b.workflow_name),
        );
      } else {
        sortedWorkflows = sortedWorkflows.sort((a, b) =>
          b.workflow_name.localeCompare(a.workflow_name),
        );
      }
      setspecificWorkFlow(sortedWorkflows);
    },
    [specificWorkFlow],
  );

  const PostWorkFlows = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    console.log(user, 'user');
    let workFlowArr = [];
    await selectedOptions.forEach(async option => {
      const workflowObj = {
        workflow: option.workflow_id,
        note: option.workflow_name,
        label: option.workflow_name,
      };
      workFlowArr = [...workFlowArr, workflowObj];
    });
    console.log(selectedOptions, 'line125');
    const inpObj = {
      workorder_id: sono,
      workflows: [...workFlowArr],
    };

    const Today = new Date();
    console.log(Today);

    // Usage:
    insertData(selectedOptions, sono, user, Today).then(() => {
      // All data has been inserted successfully.
      console.log('All data inserted successfully.');
      // navigation.navigate(TOP_TABS_NAVIGATION, {
      //   sono: route.sono,
      //   custNo: route.custNo,
      //   customerName: route.customerName,
      //   jobStatus: route.jobStatus,
      //   screenName: Strings.WORKFLOW,
      // });

      setSelectedOptions([]);
      handleAddWorkFlowModal();
      handleWorkFlowHeaderModal();
    }, [
      handleAddWorkFlowModal,
      handleWorkFlowHeaderModal,
      navigation,
      route.custNo,
      route.customerName,
      route.jobStatus,
      route.sono,
      selectedOptions,
      sono,
    ]);
  };
  // .catch(error => {
  //   // Handle the error here.
  //   console.error('Error:', error);
  // });

  // await selectedOptions.map((it, index) => {
  //   console.log(index, 'ui');
  //   try {
  //     db.transaction(tx => {
  //       tx.executeSql(
  //         'INSERT INTO work_order_workflow(workflow_id,work_order_id,sponsor_id,label,notes,created_by,created_date) VALUES (?,?,?,?,?,?,?)',
  //         [it.workflow_id, sono, 1, it.label, it.note, user, Today],

  //         (tx, woworkflow) => {
  //           console.log(sono, 'line141');

  //           tx.executeSql(
  //             'SELECT * FROM workflow_step WHERE  workflow_id=?',
  //             [it.workflow_id],
  //             (tx, workflowstepresults) => {
  //               console.log(workflowstepresults, 'resultswflowstep');
  //               const workflowsteparray = [];
  //               for (let i = 0; i < workflowstepresults.rows.length; i++) {
  //                 // console.log('LINE199' + i + ':', RES.rows.item(i));
  //                 workflowsteparray.push(workflowstepresults.rows.item(i));
  //                 console.log(workflowstepresults, 'WOSTEPRESULTS');
  //               }
  //               console.log(workflowsteparray, 'worksarray');
  //               workflowsteparray.map(workflowstepitem => {
  //                 tx.executeSql(
  //                   'INSERT INTO work_order_step(sponsor_id,work_order_id,workflow_id,step_id,content_note,attachment_list,workorder_workflow_id,created_by,created_date) VALUES (?,?,?,?,?,?,?,?,?)',
  //                   [
  //                     1,
  //                     sono,
  //                     workflowstepitem.workflow_id,
  //                     workflowstepitem.step_id,
  //                     '',
  //                     0,
  //                     woworkflow.work_order_workflow_id,
  //                     user,
  //                     Today,
  //                   ],
  //                   (tx, wostep) => {
  //                     console.log(wostep, 'line167');
  //                   },
  //                 );
  //               });
  //             },
  //           );
  //         },
  //         error => {
  //           console.log('Error inserting tag', error);
  //           // reject(error);
  //         },
  //       );
  //     });
  //   } catch (error) {
  //     console.log(error);
  //   }
  // });

  // const res = await PostWorkFlowsAsync(inpObj);

  const insertworkorderstep = async (
    workorder_step_id,
    workflowstepitem,
    workorder_workflow_id,
    user,
    Today,
  ) => {
    console.log(
      workorder_step_id,
      // workflowstepitem,
      // workorder_workflow_id,
      // user,
      // Today,
      'line246',
    );
    console.log(
      // workorder_step_id,
      workflowstepitem,
      // workorder_workflow_id,
      // user,
      // Today,
      'line253',
    );
    console.log(
      // workorder_step_id,
      // workflowstepitem,
      workorder_workflow_id,
      // user,
      // Today,
      'line261',
    );
    console.log(
      // workorder_step_id,
      // workflowstepitem,
      // workorder_workflow_id,
      user,
      Today,
      'line269',
    );
    try {
      db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO work_order_step(sponsor_id, work_order_step_id, work_order_id, workflow_id, step_id, content_note, attachment_list, workorder_workflow_id, created_by, created_date) VALUES (?,?,?,?,?,?,?,?,?,?)',
          [
            1,
            workorder_step_id,
            sono,
            workflowstepitem.workflow_id,
            workflowstepitem.step_id,
            '',
            0,
            workorder_workflow_id,
            user,
            Today,
          ],
          (tx, wostep) => {
            console.log(wostep, 'line264');
            tx.executeSql(
              'SELECT * FROM work_order_step',
              [],
              (tx, wostepsselection) => {
                const woflowsteparray = [];
                for (let i = 0; i < wostepsselection.rows.length; i++) {
                  woflowsteparray.push(wostepsselection.rows.item(i));
                  console.log(woflowsteparray, 'line296forloop');
                }
              },
            );

            if (wostep.rowsAffected > 0) {
              if (internetConnection) {
                insertTransactionFun(
                  'work_order_step',
                  'add',
                  workorder_step_id,
                  true,
                  workorder_step_id,
                );
              }
              //offline task
              // else{

              // }
            }
          },
          error => {
            console.log('Error inserting tag', error);
          },
        );
      });
    } catch (error) {
      console.log(error, 'errorline390');
    }
  };
  function insertData(selectedOptions, sono, user, Today) {
    return new Promise((resolve, reject) => {
      const promises = [];

      selectedOptions.forEach(async (it, index) => {
        console.log(index, it, 'uiline237');
        let workorder_workflow_id = 0;
        console.log(
          internetConnection,
          sono,
          it.workflow_name,
          it.workflow_name,
          it.workflow_id,
          'internetConnectionline245',
        );
        if (internetConnection) {
          const res = await InsertWorkorderWorkFlow({
            work_order_id: sono,
            label: it.workflow_name,
            notes: it.workflow_name,
            workflow_id: it.workflow_id,
          });

          if (res.success) {
            workorder_workflow_id = res.data.woworkflowId;
            console.log(
              it.workflow_id,
              workorder_workflow_id,
              sono,
              1,
              it.workflow_name,
              it.workflow_name,
              user,
              Today,
              'workorder_workflow_idline257',
            );
            try {
              db.transaction(tx => {
                tx.executeSql(
                  'INSERT INTO work_order_workflow(workflow_id,work_order_workflow_id, work_order_id, sponsor_id, label, notes, created_by, created_date) VALUES (?,?,?,?,?,?,?,?)',
                  [
                    it.workflow_id,
                    workorder_workflow_id,
                    sono,
                    1,
                    it.workflow_name,
                    it.workflow_name,
                    user,
                    Today,
                  ],
                  (tx, woworkflow) => {
                    console.log(woworkflow, 'line141');
                    //online offline condition check

                    if (woworkflow.rowsAffected > 0) {
                      if (internetConnection) {
                        insertTransactionFun(
                          'work_order_workflow',
                          'add',
                          workorder_workflow_id,
                          true,
                          workorder_workflow_id,
                        );
                      }
                      //offline task
                      // else
                      // {
                      //   insertTransactionFun('work_order_workflow', it.workflow_id)
                      // }
                    }
                    // tx.executeSql(
                    //   'SELECT * FROM work_order_workflow',
                    //   [],
                    //   (tx, workflow) => {
                    //     console.log(workflow, 'line241');
                    //     const selectwoflowarray = [];
                    //     for (let i = 0; i < workflow.rows.length; i++) {
                    //       selectwoflowarray.push(workflow.rows.item(i));
                    //       console.log(selectwoflowarray, 'line245sel');
                    //     }
                    //   },
                    // );

                    tx.executeSql(
                      'SELECT * FROM workflow_step WHERE workflow_id=?',
                      [it.workflow_id],
                      (tx, workflowstepresults) => {
                        console.log(workflowstepresults, 'resultswflowstep');
                        const workflowsteparray = [];
                        for (
                          let i = 0;
                          i < workflowstepresults.rows.length;
                          i++
                        ) {
                          workflowsteparray.push(
                            workflowstepresults.rows.item(i),
                          );
                          console.log(workflowstepresults, 'WOSTEPRESULTS');
                        }
                        console.log(workflowsteparray, 'worksarray');

                        const promises = workflowsteparray.map(
                          async workflowstepitem => {
                            let workorder_step_id = 0;

                            let responseforwflowstep = [];
                            if (internetConnection) {
                              try {
                                const response = await InsertWorkorderstep({
                                  work_order_id: sono,
                                  workflow_id: workflowstepitem.workflow_id,
                                  step_id: workflowstepitem.step_id,
                                  attachment_list: 0,
                                  content_note: '',
                                  workorder_workflow_id: workorder_workflow_id,
                                });

                                if (response.success) {
                                  workorder_step_id =
                                    response.data.woworkflowstepId;
                                  console.log(
                                    workorder_step_id,
                                    'workorder_step_idline347',
                                  );

                                  const resultwostep =
                                    await insertworkorderstep(
                                      workorder_step_id,
                                      workflowstepitem,
                                      workorder_workflow_id,
                                      user,
                                      Today,
                                    );
                                  console.log(resultwostep, 'line459return');
                                  return resultwostep;
                                }
                              } catch (error) {
                                // Handle any errors that occurred during the asynchronous operations.
                                throw error; // Propagate the error to be caught later.
                              }
                            }
                            // Return undefined for cases where internetConnection is not available.
                            // return undefined;
                          },
                        );

                        Promise.all(promises)
                          .then(results => {
                            console.log(results, 'line457');

                            navigation.navigate(TOP_TABS_NAVIGATION, {
                              sono: route.sono,
                              custNo: route.custNo,
                              customerName: route.customerName,
                              jobStatus: route.jobStatus,
                              screenName: Strings.WORKFLOW,
                            });

                            // `results` will contain the results of all successful insertWorkOrderStep calls.
                            // You can process the results here.
                          })
                          .catch(error => {
                            console.error(error); // Handle any errors that occurred during the promise execution.
                          });

                        resolve(); // Resolve the main promise here.
                      },
                    );
                  },
                  error => {
                    console.log('Error inserting tag', error);
                    reject(error); // Reject the main promise on error.
                  },
                );
              });
            } catch (error) {
              console.log(error, 'errorline390');
              reject(error);
            }
          }
        }
        console.log(workorder_workflow_id, 'workorder_workflow_idline260');
        //offline task

        // else {
        //   db.transaction(tx => {
        //   tx.executeSql(
        //     'select * from '
        //   )})
        // }
      });
    });
  }
  //   const PostWorkFlows = async () => {
  //     const user = await getUserFromStorageAsync(Strings.EMPID);
  //     console.log(user, 'user');
  //     let workFlowArr = [];
  //   let result = await   selectedOptions.forEach(async option => {
  //       const workflowObj = {
  //         workflow: option.workflow_id,
  //         note: option.workflow_name,
  //         label: option.workflow_name,
  //       };
  //       workFlowArr = [...workFlowArr, workflowObj];
  //     });

  //     const inpObj = {
  //       workorder_id: sono,
  //       workflows: [...workFlowArr],
  //     };

  //     // const res = await PostWorkFlowsAsync(inpObj);

  //     // const Date = moment.currentdate;
  //     // console.log(Date);

  //     const Today = new Date();
  //     console.log(Today);
  //    let res = await selectedOptions.map((it, index) => {
  //       console.log(index, 'ui');
  //       try {
  //         db.transaction(tx => {
  //           tx.executeSql(
  //             'INSERT INTO work_order_workflow(workflow_id,work_order_id,sponsor_id,label,notes,created_by,created_date) VALUES (?,?,?,?,?,?,?)',
  //             [it.workflow_id, sono, 1, it.label, it.note, user, Today],
  //             (tx, woworkflow) => {
  //               tx.executeSql(
  //                 'SELECT * FROM workflow_step WHERE  workflow_id=?',
  //                 [it.workflow_id],
  //                 (tx, workflowstepresults) => {
  //                   console.log(workflowstepresults, 'resultswflowstep');
  //                   const workflowsteparray = [];
  //                   for (let i = 0; i < workflowstepresults.rows.length; i++) {
  //                     // console.log('LINE199' + i + ':', RES.rows.item(i));
  //                     workflowsteparray.push(workflowstepresults.rows.item(i));
  //                     console.log(workflowstepresults, 'WOSTEPRESULTS');
  //                   }
  //                   console.log(workflowsteparray, 'worksarray');
  //                   workflowsteparray.map(it => {
  //                     tx.executeSql(
  //                       'INSERT INTO work_order_step(sponsor_id,work_order_id,workflow_id,step_id,content_note,attachment_list,workorder_workflow_id,created_by,created_date) VALUES (?,?,?,?,?,?,?,?,?)',
  //                       [
  //                         1,
  //                         sono,
  //                         it.workflow_id,
  //                         it.step_id,
  //                         '',
  //                         0,
  //                         woworkflow.work_order_workflow_id,
  //                         user,
  //                         Today,
  //                       ],
  //                       (tx, wostep) => {
  //                         console.log(wostep, 'testing');
  //                       },
  //                     );
  //                   });
  //                 },
  //               );
  //             },
  //             error => {
  //               console.log('Error inserting tag', error);
  //               // reject(error);
  //             },
  //           );
  //         });
  //       } catch (error) {
  //         console.log(error);
  //       }
  //     });

  //   if (res.success) {
  //     navigation.navigate(TOP_TABS_NAVIGATION, {
  //       sono: route.sono,
  //       custNo: route.custNo,
  //       customerName: route.customerName,
  //       jobStatus: route.jobStatus,
  //       screenName: Strings.WORKFLOW,
  //     });
  //   }
  //     setSelectedOptions([]);
  //     handleAddWorkFlowModal();
  //     handleWorkFlowHeaderModal();
  //   }, [
  //     handleAddWorkFlowModal,
  //     handleWorkFlowHeaderModal,
  //     navigation,
  //     route.custNo,
  //     route.customerName,
  //     route.jobStatus,
  //     route.sono,
  //     selectedOptions,
  //     sono
  //   ]
  // };

  const handleButtonClick = async () => {
    if (selectedOptions.length === 0) {
      Alert.alert(Strings.SELECTWORKFLOW);
      return;
    }
    // PostWorkFlows();

    const workflowres = await PostWorkFlows();
    const res = await getdbdata();
    console.log(res, 'japan');
  };

  const getdbdata = async () => {
    db.transaction(function (tx) {
      tx.executeSql('SELECT * FROM work_Flows', [], (tx, workflows) => {
        // console.log(RES, 'RES');
        const workflowsarray = [];
        for (let i = 0; i < workflows.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workflowsarray.push(workflows.rows.item(i));
          // console.log(RES, 'WOSTEPRESULTS');
        }
        console.log(workflowsarray, 'workflowsarray');
      });
    });
    db.transaction(function (tx) {
      tx.executeSql('SELECT * FROM workflow_step', [], (tx, workflowstep) => {
        const workflowsteparray = [];
        for (let i = 0; i < workflowstep.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workflowsteparray.push(workflowstep.rows.item(i));
          // console.log(RES, 'WOSTEPRESULTS');
        }
        console.log(workflowsteparray, 'workflowsteparray');
      });
    });
    db.transaction(function (tx) {
      tx.executeSql('SELECT * FROM work_order_step', [], (tx, RES) => {
        // console.log(RES, 'RES');
        const workordersteparray = [];
        for (let i = 0; i < RES.rows.length; i++) {
          // console.log('LINE199' + i + ':', RES.rows.item(i));
          workordersteparray.push(RES.rows.item(i));
          // console.log(RES, 'WOSTEPRESULTS');
        }
        console.log(workordersteparray, 'workordersteparray');
      });
    });
    db.transaction(function (tx) {
      tx.executeSql(
        'SELECT * FROM work_order_workflow',
        [],
        (tx, workordworkflow) => {
          // console.log(RES, 'RES');
          const workordworkflowarray = [];
          for (let i = 0; i < workordworkflow.rows.length; i++) {
            // console.log('LINE199' + i + ':', RES.rows.item(i));
            workordworkflowarray.push(workordworkflow.rows.item(i));
            // console.log(RES, 'WOSTEPRESULTS');
          }
          console.log(workordworkflowarray, 'workordworkflowarray');
        },
      );
    });
  };

  const handleOptionSelect = option => {
    const isSelected = selectedOptions.some(
      selectedOption => selectedOption.workflow_id === option.workflow_id,
    );

    if (isSelected) {
      setSelectedOptions(prevOptions =>
        prevOptions.filter(
          selectedOption => selectedOption.workflow_id !== option.workflow_id,
        ),
      );
    } else {
      setSelectedOptions(prevOptions => [...prevOptions, option]);
    }
  };

  const handleSearchQueryChange = query => {
    setSearchQuery(query);
    const filteredOptions = specificWorkFlow.filter(option =>
      option.workflow_name.toLowerCase().includes(query.toLowerCase()),
    );
    setFilteredWorkflows(filteredOptions);
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleAddWorkFlowCloseModal}>
        <TouchableOpacity
          onPress={handleAddWorkFlowModal}
          style={WorkFlowModalStyles.wfaddHeadermodalfirst}>
          <View style={WorkFlowModalStyles.AddworkflowcenteredView}>
            {/* <View style={WorkFlowModalStyles.smallModalView}>
              <Text style={WorkFlowModalStyles.smallModalTxt}>
                {Strings.ADDWORKFLOWMODALDESC}
              </Text>
              <Icon name={'chevron-down'} size={IconSizes.VERYSMALL} />
            </View> */}
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.addworkflowHeadermodalView}>
              <View style={WorkFlowModalStyles.addworkflowHeadermodalView}>
                <View style={WorkFlowModalStyles.sortingViews}>
                  {/* <TouchableOpacity onPress={() => sortWorkflows('asc')}>
                    <View style={WorkFlowModalStyles.sortAtoZView}>
                      <Image
                        source={require('../../../assets/Images/SortAtoZ.png')}
                        style={WorkFlowModalStyles.sortImg}
                      />
                      <Text style={WorkFlowModalStyles.sortTxtView}>
                        {Strings.ATOZ}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => sortWorkflows('desc')}>
                    <View style={WorkFlowModalStyles.sortAtoZView}>
                      <Image
                        source={require('../../../assets/Images/SortZtoA.png')}
                        style={WorkFlowModalStyles.sortImg}
                      />
                      <Text style={WorkFlowModalStyles.sortTxtView}>
                        {Strings.ZTOA}
                      </Text>
                    </View>
                  </TouchableOpacity> */}

                  <View>
                    <Text
                      style={{
                        fontSize: 16,
                        marginTop: 4,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        color: 'black',
                      }}>
                      Please choose the workflow you prefer.
                    </Text>
                  </View>

                  <View style={WorkFlowModalStyles.searchworkflownameView}>
                    <Icon
                      name={'search'}
                      size={IconSizes.SMALL}
                      style={WorkFlowModalStyles.searchIcon}
                    />
                    <TextInput
                      style={WorkFlowModalStyles.searchInput}
                      value={searchQuery}
                      onChangeText={handleSearchQueryChange}
                      placeholder={Strings.ENTERSEARCH}
                      placeholderTextColor={Colors.black}
                    />
                  </View>
                </View>

                <View style={WorkFlowModalStyles.scrollMain}>
                  <ScrollView
                    scrollEnabled={true}
                    contentContainerStyle={WorkFlowModalStyles.scrollPadding}>
                    {(searchQuery !== '' ? filteredWorkflows : specificWorkFlow)
                      .length > 0 ? (
                      (searchQuery !== ''
                        ? filteredWorkflows
                        : specificWorkFlow
                      ).map(option => (
                        <TouchableOpacity
                          key={option.workflow_name}
                          style={WorkFlowModalStyles.checkboxContainer}
                          onPress={() => handleOptionSelect(option)}>
                          <View style={WorkFlowModalStyles.nameandcheckBoxView}>
                            <View>
                              <Text style={WorkFlowModalStyles.flowname}>
                                {option?.workflow_name}
                              </Text>
                            </View>

                            <View style={WorkFlowModalStyles.checkboxTop}>
                              <View
                                style={[
                                  WorkFlowModalStyles.checkbox,
                                  selectedOptions.some(
                                    selectedOption =>
                                      selectedOption.workflow_id ===
                                      option.workflow_id,
                                  ) && WorkFlowModalStyles.checkboxSelected,
                                ]}>
                                {selectedOptions.some(
                                  selectedOption =>
                                    selectedOption.workflow_id ===
                                    option.workflow_id,
                                ) && (
                                  <Icon
                                    name={Strings.CHECKMARK}
                                    size={IconSizes.SMALL}
                                    color={Colors.white}
                                    style={WorkFlowModalStyles.tickmark}
                                  />
                                )}
                              </View>
                            </View>
                          </View>
                        </TouchableOpacity>
                      ))
                    ) : (
                      <Text style={WorkFlowModalStyles.noMatchesFoundText}>
                        {Strings.NOMATCHESFOUND}
                      </Text>
                    )}
                  </ScrollView>
                  {(searchQuery !== '' ? filteredWorkflows : specificWorkFlow)
                    .length > 0 && (
                    <View style={{marginBottom: 10}}>
                      <View style={WorkFlowModalStyles.AddCancelBtnView}>
                        <TouchableOpacity onPress={handleButtonClick}>
                          <View style={WorkFlowModalStyles.AddView}>
                            <Text style={WorkFlowModalStyles.buttonTxt}>
                              {Strings.ADDWORKFLOW}
                            </Text>
                          </View>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={handleAddWorkFlowModal}>
                          <View style={WorkFlowModalStyles.cancelView}>
                            <Text style={WorkFlowModalStyles.buttonTxt}>
                              {Strings.CANCEL}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default AddWorkFlowModal;
