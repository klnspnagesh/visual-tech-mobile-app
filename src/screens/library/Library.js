import React, {useState} from 'react';
import {View, TextInput, Text, Alert, StyleSheet} from 'react-native';

const Library = () => {
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState(false);
  const maxLength = 200;

  const handleChange = text => {
    if (text.length > maxLength) {
      text = text.slice(0, maxLength);
      if (!descriptionError) {
        Alert.alert(
          'Character Limit Exceeded',
          `You can only enter up to ${maxLength} characters.`,
        );
      }
      setDescriptionError(true);
    } else {
      setDescriptionError(false);
    }
    setDescription(text);
  };

  return (
    <View style={LibraryStyles.mainView}>
      <View style={LibraryStyles.subView} />
      {!loading ? (
        <ScrollView>
          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View>
                  <View style={LibraryStyles.iconTxt}>
                    <View style={styles.funLnline}>
                      <Image
                        source={ImageFilled}
                        resizeMode="contain"
                        style={LibraryStyles.forwardIcon(iconSize)}
                      />
                      <Text style={LibraryStyles.typeText(fontSize)}>
                        {Strings.GALLERY} ({galleryAttachments?.length})
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {galleryAttachments?.map((data, index) => (
                      <View style={Workorderstyles.mediaimageLeft} key={index}>
                        <TouchableOpacity
                          onPress={() => NavigateToImage(data, index)}
                          onLongPress={() => HandleAttachmentDeleteModal(data)}>
                          {data?.file_type?.startsWith('image/') ? (
                            <Image
                              key={data.id}
                              source={
                                data?.thumbnail.includes(Strings.BASE64)
                                  ? {uri: data?.thumbnail}
                                  : {
                                      uri: `data:${data?.file_type};base64,${data?.thumbnail}`,
                                    }
                              }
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
                          ) : data.file_type.startsWith('audio/') ? (
                            <Image
                              key={data.id}
                              source={require('../../assets/Images/audio.png')}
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
                            <Image
                              source={require('../../assets/Images/videoimage.png')}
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
                          )}
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
                {imageViewExpanded && galleryAttachments?.length > 5 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(galleryAttachments?.slice(5), 5).map(
                      (chunk, rowIndex) => {
                        const startIndex = 5 + rowIndex * 5;

                        return (
                          <View
                            key={rowIndex}
                            style={Workorderstyles.secondimgExpanded}>
                            {chunk.map((it, index) => (
                              <View
                                style={Workorderstyles.newSubView}
                                key={it.ID}>
                                <TouchableOpacity
                                  onPress={() =>
                                    NavigateToImage(it, startIndex + index)
                                  }
                                  onLongPress={() =>
                                    HandleAttachmentDeleteModal(it)
                                  }>
                                  {it.file_type.startsWith('image/') ? ( // Check if the file type starts with 'image/'
                                    <Image
                                      key={it.id}
                                      source={
                                        it?.thumbnail.includes(Strings.BASE64)
                                          ? {uri: it?.thumbnail}
                                          : {
                                              uri: `data:${it.file_type};base64,${it.thumbnail}`,
                                            }
                                      }
                                      style={Workorderstyles.mediaImageStyle(
                                        iconSize,
                                      )}
                                    />
                                  ) : (
                                    <Image
                                      source={require('../../assets/Images/videoimage.png')}
                                      style={Workorderstyles.mediaImageStyle(
                                        iconSize,
                                      )}
                                    />
                                  )}
                                </TouchableOpacity>
                              </View>
                            ))}
                          </View>
                        );
                      },
                    )}

                    {imageViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}
                        style={Workorderstyles.newView}
                        hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                        <Icon
                          name={IconNames.CHEVRONUPOUTLINE}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>

          <Collapse
            isExpanded={dExpanded}
            onToggle={isExpanded => setdExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={LibraryStyles.mainIconTxt}>
                  <View style={LibraryStyles.iconTxt}>
                    <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                      <Image
                        source={DocFilled}
                        resizeMode="contain"
                        style={LibraryStyles.forwardIconDocs(iconSize)}
                      />
                      <Text style={LibraryStyles.typeText(fontSize)}>
                        {Strings.DOCUMENTS} ({docAttachments?.length})
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {dExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {docAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {docAttachments.map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(data, index)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(data)
                              }>
                              <Image
                                source={PdfIcon}
                                style={Workorderstyles.mediaImageStyle(
                                  iconSize,
                                )}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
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
                            <View
                              style={Workorderstyles.newSubView}
                              key={it.ID}>
                              <TouchableOpacity
                                onPress={() => NavigateToImage(it, index)}
                                onLongPress={() =>
                                  HandleAttachmentDeleteModal(it)
                                }>
                                <Image
                                  source={{uri: it.thumbnail}}
                                  style={Workorderstyles.mediaImageStyle(
                                    iconSize,
                                  )}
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
                        style={Workorderstyles.newView}
                        hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                        <Icon
                          name={Strings.UPARROW}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>
          <View style={LibraryStyles.bottomLineTop} />
        </ScrollView>
      ) : (
        <Loader />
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
      <View style={styles.footer}>
        {descriptionError && (
          <Text style={styles.errorText}>Max 200 characters allowed</Text>
        )}
        <Text
          style={styles.charCount}>{`${description.length}/${maxLength}`}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    minHeight: 100,
    padding: 10,
    textAlignVertical: 'top',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  charCount: {
    fontSize: 12,
    color: '#888',
  },
  errorText: {
    fontSize: 12,
    color: 'red',
  },
});

export default Library;
