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
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import db from '../../../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';

const CustLibrary = ({route, navigation, data}) => {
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
    FileViewer.open(dataObj?.path_url)
      .then(() => {})
      .catch(error => {});
    //   }
    // }
  };

  const getCustomerAttachments = React.useCallback(async () => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM attachment WHERE customer_id=?',
        [route.params.custItem.Customer.id],
        (_, results) => {
          if (results.rows.length > 0) {
            let custAttachments = [];
            for (let i = 0; i < results.rows.length; i++) {
              custAttachments.push({
                attachment_name: results.rows.item(i).filename,
                attachment_type: results.rows.item(i).file_type,
                company_id: results.rows.item(i).sponsor_id,
                customer_id: results.rows.item(i).customer_id,
                equipment_id: results.rows.item(i).equipment_id,
                file_type: results.rows.item(i).file_type,
                id: results.rows.item(i).id,
                technician_id: results.rows.item(i).technician_id,
                file_path: results.rows.item(i).path_url,
                original_file_path: results.rows.item(i).original_path_url,
                // thumbnail_name : results.rows.item(i).filename,
                // thumbnail: `data:${
                //   results.rows.item(i).file_type
                // };base64,${content_type_compressed}`,
                workorder_id: results.rows.item(i).workorder_id,
                workorder_step_id: results.rows.item(i).workorder_step_id,
                workorder_workflow_id:
                  results.rows.item(i).workorder_workflow_id,

                // thumbnail: content_type_compressed,
                // Original: content_type_original,
              });
              // custAttachments.push(results.rows.item(i));
            }

            setcustomerAttachments(custAttachments);
            setLoading(false);
          } else {
          }
        },
        (_, error) => {
          setLoading(false);
        },
      );
    });
  }, [route.params.custItem.Customer.id]);

  React.useEffect(() => {
    getCustomerAttachments();
  }, [getCustomerAttachments]);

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

  const NavigateToImage = (it, index) => {
    if (it.file_type?.startsWith('application/')) {
      showPdfFun(it);
    } else {
      setImageModalVisible(true);
      setImageindex(index);
      SetWoImage(it);
      setGalleryAttachments(customerAttachments);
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

  return (
    <View style={CustLibraryStyles.mainView}>
      <View style={CustLibraryStyles.subView} />
      {!loading ? (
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
                      style={CustLibraryStyles.forwardIcon}
                    />
                    <Text style={CustLibraryStyles.typeText}>
                      {Strings.GALLERY}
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
                      {chunkArray(customerAttachments, 6).map(
                        (row, rowIndex) => (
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
                                onPress={() =>
                                  NavigateToImage(attachment, index)
                                }>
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
                                      style={Workorderstyles.mediaImageStyle}
                                    />
                                  </View>
                                )}
                              </TouchableOpacity>
                            ))}
                          </View>
                        ),
                      )}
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
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={CustLibraryStyles.mainIconTxt}>
                  <View style={CustLibraryStyles.iconTxt}>
                    <Image
                      source={require('../../../assets/Images/DocumentLib.png')}
                      style={CustLibraryStyles.forwardIcon}
                    />
                    <Text style={CustLibraryStyles.typeText}>
                      {Strings.DOCUMENTS}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {customerAttachments?.length > 0 && (
                  <View style={Workorderstyles.apiImage}>
                    {customerAttachments
                      .slice(0, 5)
                      .map((docAttachItem, index) => (
                        <View
                          style={Workorderstyles.mediaimageLeft}
                          key={index}>
                          {docAttachItem.file_type.startsWith(
                            APPLICATIONSLASH,
                          ) && (
                            <TouchableOpacity
                              onPress={() =>
                                NavigateToImage(docAttachItem, index)
                              }>
                              <Image
                                key={docAttachItem.id}
                                source={require('../../../assets/Images/pdfIcon.png')}
                                style={Workorderstyles.mediaImageStyle}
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
      ) : (
        <WorkOrderSkeleton />
      )}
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
