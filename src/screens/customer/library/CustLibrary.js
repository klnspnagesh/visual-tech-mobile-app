import React from 'react';
import {View, Text, ScrollView, TouchableOpacity, Image} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CustLibraryStyles from './CustLibraryStyles';
import Strings from '../../../utils/Strings';
import FileViewer from 'react-native-file-viewer';
import {IconSizes, IconNames} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {getWorkorderAttachments} from '../../../services/WorkOrderService';
import {LibraryCategories} from '../../../utils/Values';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {
  APPLICATIONSLASH,
  BASE64,
  Mediacenter_values,
  PDFVIEW,
  SMALLIMAGE,
  SMALLVIDEO,
  TEXTPLAIN,
  notesTagsTypes,
  PDF,
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import db from '../../../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../../components/FontSizeContext';
import PdfIcon from '../../../assets/Images/pdfimg.jpg';
import {EventRegister} from 'react-native-event-listeners';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';

const CustLibrary = ({route, navigation, data}) => {
  const {fontSize, iconSize} = useFontSize();
  const ContextData = WorkOrderUseContext();

  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);
  const [base64Image, setBase64Image] = React.useState(null);

  const [loading, setLoading] = React.useState(true);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState('');
  const [docAttachments, setDocAttachments] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [customerAttachments, setcustomerAttachments] = React.useState([]);
  const [base64Images, setBase64Images] = React.useState([]);

  const funExpand = item => {
    switch (item) {
      case LibraryCategories.GALLERY:
        setGalleryExpanded(!GalleryExpanded);
        break;
      case LibraryCategories.DOCS:
        setdExpanded(!dExpanded);
        break;
      default:
        break;
    }
  };

  const showPdfFun = async dataObj => {
    // const res = await getWorkorderAttachments(
    //   dataObj.id,
    //   dataObj.workorder_step_id,
    //   dataObj.workorder_workflow_id,
    //   dataObj.customer_id,
    //   dataObj.workorder_id,
    //   dataObj.equipment_id,
    //   dataObj.created_by,
    // );
    // if (res.success) {
    //   if (res.data.file_type.includes('pdf')) {
    //     SubNavigation({
    //       to: PDFVIEW,
    //       params: {
    //         uri: res.data?.attachment,
    //         file_type: res.data?.file_type,
    //       },
    //       navigation: navigation,
    //     });
    //   } else {
    if (dataObj.file_type.includes(PDF)) {
      FileViewer.open(dataObj?.original_file_path)
        .then(() => {})
        .catch(error => {});
      //   }
      // }
    }
    // FileViewer.open(dataObj?.path_url)
    //   .then(() => {})
    //   .catch(error => {});
    //   }
    // }
  };

  // const getCustomerAttachments = React.useCallback(() => {
  //   setLoading(true);

  //   db.transaction(tx => {
  //     tx.executeSql(
  //       `SELECT *
  //        FROM work_order wo
  //        INNER JOIN attachment at
  //        ON wo.work_order_id = at.work_order_id
  //        WHERE wo.customer_id = ?`,
  //       [route?.params?.custItem],
  //       (_, results) => {
  //         if (results.rows.length > 0) {
  //           let custAttachments = [];
  //           for (let i = 0; i < results.rows.length; i++) {
  //             let rowItem = results.rows.item(i);

  //             custAttachments.push({
  //               attachment_name: rowItem.filename,
  //               attachment_type: rowItem.file_type,
  //               company_id: rowItem.sponsor_id,
  //               customer_id: rowItem.reference_id,
  //               equipment_id: rowItem.equipment_id,
  //               file_type: rowItem.file_type,
  //               id: rowItem.id,
  //               technician_id: rowItem.technician_id,
  //               file_path: rowItem.path_url,
  //               original_file_path: rowItem.original_path_url,
  //               workorder_id: rowItem.workorder_id,
  //               workorder_step_id: rowItem.workorder_step_id,
  //               workorder_workflow_id: rowItem.workorder_workflow_id,
  //             });
  //           }

  //           setcustomerAttachments(custAttachments);
  //           setLoading(false);
  //         } else {
  //           setLoading(false);
  //         }
  //       },
  //       (_, error) => {
  //         console.error('SQL error:', error);
  //         setLoading(false);
  //       },
  //     );
  //   });
  // // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [route?.params?.custItem, route?.params?.wonum ,ContextData.attachmentTableUpdate]);

  const getCustomerAttachments = React.useCallback(() => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        `SELECT *
         FROM attachment
         WHERE reference_id = ?`,
        [route?.params?.custItem],
        (_, results) => {
          if (results.rows.length > 0) {
            let custAttachments = [];
            for (let i = 0; i < results.rows.length; i++) {
              let rowItem = results.rows.item(i);

              custAttachments.push({
                attachment_name: rowItem.filename,
                attachment_type: rowItem.file_type,
                company_id: rowItem.sponsor_id,
                customer_id: rowItem.reference_id,
                equipment_id: rowItem.equipment_id,
                file_type: rowItem.file_type,
                id: rowItem.id,
                technician_id: rowItem.technician_id,
                file_path: rowItem.path_url,
                original_file_path: rowItem.original_path_url,
                workorder_id: rowItem.work_order_id,
                workorder_step_id: rowItem.workorder_step_id,
                workorder_workflow_id: rowItem.workorder_workflow_id,
              });
            }

            setcustomerAttachments(custAttachments);
            setLoading(false);
          } else {
            setLoading(false);
          }
        },
        (_, error) => {
          console.error('SQL error:', error);
          setLoading(false);
        },
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    route?.params?.custItem,
    route?.params?.wonum,
    ContextData.attachmentTableUpdate,
  ]);

  React.useEffect(() => {
    getCustomerAttachments();
  }, [getCustomerAttachments, route, ContextData.attachmentTableUpdate]);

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

  // const NavigateToImage = (it, index) => {
  //   if (it.file_type?.startsWith('application/')) {
  //     showPdfFun(it);
  //   } else {
  //     setImageModalVisible(true);
  //     setImageindex(index);
  //     SetWoImage(it);
  //     setGalleryAttachments(customerAttachments);
  //   }
  // };

  const NavigateToImage = (attachment, fullIndex) => {
    if (attachment.file_type?.startsWith('application/')) {
      showPdfFun(attachment);
    } else {
      setImageModalVisible(true);
      setImageindex(fullIndex); // Set the exact index within `customerAttachments`
      SetWoImage(attachment);
      setGalleryAttachments(customerAttachments); // Keep the full attachments list
    }
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(customerAttachments[activeIndex]);
    setGalleryAttachments(customerAttachments);
  };

  // React.useEffect(() => {
  //   const getImageBase64 = async () => {
  //     const images = [];
  //     for (const attachment of customerAttachments) {
  //       const imagePath = attachment.original_path_url;
  //       try {
  //         const response = await RNFetchBlob.fs.readFile(imagePath, 'base64');
  //         attachment.thumbnail = response;
  //         images.push(response);
  //       } catch (error) {
  //         images.push(null);
  //       }
  //     }
  //     setBase64Images(images);
  //     setLoading(false);
  //   };

  //   getImageBase64();
  // }, [customerAttachments]);

  const galleryCount = customerAttachments.filter(
    attachment => !attachment.file_type.startsWith('application/'),
  ).length;

  const documentCount = customerAttachments.filter(attachment =>
    attachment.file_type.startsWith('application/'),
  ).length;

  return (
    <View style={CustLibraryStyles.mainView}>
      <View style={CustLibraryStyles.subView} />
      {/* {!loading ? ( */}
      <ScrollView>
        <Collapse
          isExpanded={GalleryExpanded}
          onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.GALLERY)}>
              <View style={CustLibraryStyles.mainIconTxt}>
                <View style={CustLibraryStyles.iconTxt}>
                  <Image
                    resizeMode="contain"
                    source={require('../../../assets/Images/GalleryLib.png')}
                    style={CustLibraryStyles.forwardIcon(iconSize)}
                  />
                  <Text style={CustLibraryStyles.typeText(fontSize)}>
                    {Strings.GALLERY} ({galleryCount})
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <View style={Workorderstyles.newViewTop}>
              <View>
                <View>
                  <ScrollView>
                    {chunkArray(customerAttachments, 6).map((row, rowIndex) => (
                      <View
                        key={rowIndex}
                        style={{
                          flexDirection: 'row',
                          marginBottom: 10,
                          paddingHorizontal: 10,
                        }}>
                        {row.map((attachment, colIndex) => (
                          <TouchableOpacity
                            key={colIndex}
                            onPress={() =>
                              NavigateToImage(
                                attachment,
                                rowIndex * 6 + colIndex,
                              )
                            }>
                            {!attachment.file_type.startsWith(
                              APPLICATIONSLASH,
                            ) && (
                              <View style={{flex: 1, paddingHorizontal: 3}}>
                                {attachment?.attachment_type.includes(
                                  'image',
                                ) ? (
                                  <Image
                                    source={{
                                      uri: attachment?.file_path?.includes(
                                        'storage',
                                      )
                                        ? `file://${attachment?.file_path}`
                                        : attachment?.file_path,
                                    }}
                                    style={Workorderstyles.mediaImageStyle(
                                      iconSize,
                                    )}
                                  />
                                ) : attachment?.attachment_type.includes(
                                    'video',
                                  ) ? (
                                  <Image
                                    source={require('../../../assets/Images/videoimage.png')}
                                    style={[
                                      Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                                      {
                                        transform: [
                                          {
                                            rotate:
                                              data?.attachment_name?.includes(
                                                'undefined',
                                              ) ||
                                              data?.attachment_name?.includes(
                                                'Screenshot',
                                              )
                                                ? '0deg'
                                                : '0deg',
                                          },
                                        ],
                                      },
                                    ]}
                                  />
                                ) : attachment?.attachment_type.includes(
                                    'audio',
                                  ) ? (
                                  <Image
                                    source={require('../../../assets/Images/audio.png')}
                                    style={[
                                      Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                                      {
                                        transform: [
                                          {
                                            rotate:
                                              data?.attachment_name?.includes(
                                                'undefined',
                                              ) ||
                                              data?.attachment_name?.includes(
                                                'Screenshot',
                                              )
                                                ? '0deg'
                                                : '0deg',
                                          },
                                        ],
                                      },
                                    ]}
                                  />
                                ) : (
                                  ''
                                )}
                              </View>
                            )}
                          </TouchableOpacity>
                        ))}
                      </View>
                    ))}

                    {/* {chunkArray(customerAttachments, 6).map((row, rowIndex) => (
                      <View
                        key={rowIndex}
                        style={{
                          flexDirection: 'row',
                          marginBottom: 10,
                          paddingHorizontal: 10,
                        }}>
                        {row.map((attachment, index) => (
                          <TouchableOpacity
                            key={index}
                            onPress={() => NavigateToImage(attachment, index)}>
                            {!attachment.file_type.startsWith(
                              APPLICATIONSLASH,
                            ) && (
                              <View style={{flex: 1, paddingHorizontal: 3}}>
                                <Image
                                  source={{
                                    uri: attachment?.file_path?.includes(
                                      'storage',
                                    )
                                      ? `file://${attachment?.file_path}`
                                      : attachment?.file_path,
                                  }}
                                  style={Workorderstyles.mediaImageStyle(
                                    iconSize,
                                  )}
                                />
                              </View>
                            )}
                          </TouchableOpacity>
                        ))}
                      </View>
                    ))} */}
                  </ScrollView>
                </View>
              </View>
              {/* {GalleryExpanded && (
                <View style={Workorderstyles.imagesView}>
                  {galleryAttachments?.length > 0 && (
                    <View style={Workorderstyles.apiImage}>
                      {galleryAttachments
                        ?.slice(0, 5)
                        .map((galleryAttachItem, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
                            <TouchableOpacity
                              onPress={() =>
                                NavigateToImage(galleryAttachItem, index)
                              }>
                              <Image
                                key={galleryAttachItem.id}
                                source={
                                  galleryAttachItem?.thumbnail.includes(BASE64)
                                    ? {uri: galleryAttachItem?.thumbnail}
                                    : {
                                        uri: `data:${galleryAttachItem.file_type};base64,${galleryAttachItem.thumbnail}`,
                                      }
                                }
                                style={Workorderstyles.mediaImageStyle}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                      <View>
                        {galleryAttachments?.length > 5 &&
                          !imageViewExpanded && (
                            <TouchableOpacity
                              onPress={() => setimageViewExpanded(true)}
                              style={Workorderstyles.newView}>
                              <Image
                                source={require('../../../assets/Images/elipsehorizontal.png')}
                                style={Workorderstyles.mediaimgthreedots}
                              />
                            </TouchableOpacity>
                          )}
                      </View>
                    </View>
                  )}
                </View>
              )}
              {imageViewExpanded && galleryAttachments?.length > 5 && (
                <View style={Workorderstyles.expandimagetagView}>
                  {chunkArray(galleryAttachments?.slice(5), 5).map(
                    (chunk, rowIndex) => (
                      <View
                        key={rowIndex}
                        style={Workorderstyles.secondimgExpanded}>
                        {chunk.map((it, index) => (
                          <View style={Workorderstyles.newSubView} key={it.ID}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(it, index)}>
                              <Image
                                source={
                                  it?.thumbnail.includes(BASE64)
                                    ? {uri: it?.thumbnail}
                                    : {
                                        uri: `data:${it.file_type};base64,${it.thumbnail}`,
                                      }
                                }
                                style={Workorderstyles.mediaImageStyle}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    ),
                  )}
                  {imageViewExpanded === true && (
                    <TouchableOpacity
                      onPress={() => setimageViewExpanded(false)}
                      style={Workorderstyles.newView}>
                      <Icon
                        name={IconNames.CHEVRONUPOUTLINE}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )} */}
            </View>
          </CollapseBody>
        </Collapse>

        <Collapse
          isExpanded={dExpanded}
          onToggle={isExpanded => setdExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity onPress={() => funExpand(LibraryCategories.DOCS)}>
              <View style={CustLibraryStyles.mainIconTxt}>
                <View style={CustLibraryStyles.iconTxt}>
                  <Image
                    source={require('../../../assets/Images/DocumentLib.png')}
                    style={CustLibraryStyles.forwardIcon(iconSize)}
                  />
                  <Text style={CustLibraryStyles.typeText(fontSize)}>
                    {Strings.DOCUMENTS} ({documentCount})
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <View style={Workorderstyles.newViewTop}>
              {customerAttachments?.length > 0 && (
                <View style={Workorderstyles.apiImage}>
                  {customerAttachments.map((docAttachItem, index) => (
                    <View style={Workorderstyles.mediaimageLeft} key={index}>
                      {docAttachItem.attachment_type.startsWith(
                        'application/pdf',
                      ) && (
                        <TouchableOpacity
                          onPress={() => NavigateToImage(docAttachItem, index)}>
                          <Image
                            key={docAttachItem.id}
                            source={PdfIcon}
                            style={Workorderstyles.mediaImageStyle(iconSize)}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {/* {dExpanded && (
                <View style={Workorderstyles.imagesView}>
             
                        {docAttachments?.length > 5 && !imageViewExpanded && (
                          <TouchableOpacity
                            onPress={() => setimageViewExpanded(true)}
                            style={Workorderstyles.newView}>
                            <Image
                              source={require('../../../assets/Images/elipsehorizontal.png')}
                              style={Workorderstyles.mediaimgthreedots}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  )}
                </View>
              )}
              {imageViewExpanded && docAttachments.length > 5 && (
                <View style={Workorderstyles.expandimagetagView}>
                  {chunkArray(docAttachments?.slice(3), 3).map(
                    (chunk, rowIndex) => (
                      <View
                        key={rowIndex}
                        style={Workorderstyles.secondimgExpanded}>
                        {chunk.map((it, index) => (
                          <View style={Workorderstyles.newSubView} key={it.ID}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(it, index)}>
                              <Image
                                source={{uri: it.thumbnail}}
                                style={Workorderstyles.mediaImageStyle}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    ),
                  )}
                  {imageViewExpanded === true && (
                    <TouchableOpacity
                      onPress={() => setimageViewExpanded(false)}
                      style={Workorderstyles.newView}>
                      <Icon
                        name={Mediacenter_values.chevron_up_outline}
                        size={IconSizes.MEDIUM}
                        color={Colors.black2}
                        style={Workorderstyles.imgLstIcon}
                      />
                    </TouchableOpacity>
                  )}
                </View>
              )} */}
            </View>
          </CollapseBody>
        </Collapse>

        <View style={CustLibraryStyles.bottomLineTop} />
      </ScrollView>
      {/* ) : (
        <WorkOrderSkeleton />
      )} */}
      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        workOrderAttachments={galleryAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
      />
      <View style={CustLibraryStyles.bottomLine} />
    </View>
  );
};

export default CustLibrary;
