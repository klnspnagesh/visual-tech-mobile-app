import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    FlatList,
    TextInput,
    Pressable,
    Animated,
    Easing,
    StyleSheet,
    useWindowDimensions,
} from 'react-native';
import DynamicButton from '../components/DynamicButton';
import { alignProps, FlexProps, increaseIconSize, JustifyContentProps } from '../utils/Values';
import { useFontSize } from '../components/FontSizeContext';
import Colors from '../utils/Colors';


const PartsFilterModal = ({ filterModal, setFilterModal }) => {
    const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = useWindowDimensions();
    const isLandscape = SCREEN_WIDTH > SCREEN_HEIGHT;
    const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
    const { iconSize } = useFontSize();
    const btnSizeValue = increaseIconSize(20, iconSize);

    const [sortOptions, setSortOptions] = useState({
        partName: true,
        model: false,
        manufacturer: false,
        unitPrice: false,
        inStock: false,
    });

    const [filterValues, setFilterValues] = useState({
        name: '',
        category: '',
        sku: '',
        partNumber: '',
    });


    // Animation on open/close
    useEffect(() => {
        if (filterModal) {
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 300,
                easing: Easing.out(Easing.ease),
                useNativeDriver: false,
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: SCREEN_HEIGHT,
                duration: 200,
                useNativeDriver: false,
            }).start();
        }
    }, [filterModal]);

    const toggleSort = (key) => {
        setSortOptions((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };


    return (
        <Modal
            animationType="none"
            transparent
            visible={filterModal}
            onRequestClose={() => setFilterModal(false)}
            supportedOrientations={['portrait', 'landscape']}
        >
            {/* Backdrop */}
            <Pressable style={styles.overlay} onPress={() => setFilterModal(false)} />

            {/* Animated Bottom Sheet */}
            <Animated.View
                style={[
                    styles.bottomSheet(isLandscape),
                    { transform: [{ translateY: slideAnim }] },
                ]}
            >
                {/* Handle Bar */}
                <View style={styles.handleBar} />

                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Catalog filters</Text>
                    <TouchableOpacity>
                        <Text style={styles.clearAll}>Clear All</Text>
                    </TouchableOpacity>
                </View>

                {/* Scrollable Content */}
                <FlatList
                    data={[]}
                    keyExtractor={() => 'empty'}
                    ListHeaderComponent={
                        <>
                            {/* Sort By Section */}
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Sort by:</Text>
                                {[
                                    { key: 'partName', label: 'Part name' },
                                    { key: 'model', label: 'Model' },
                                    { key: 'manufacturer', label: 'Manufacturer' },
                                    { key: 'unitPrice', label: 'Unit Price' },
                                    { key: 'inStock', label: '(Inventory Status) In Stock' },
                                ].map((item) => (
                                    <TouchableOpacity
                                        key={item.key}
                                        style={styles.checkboxRow}
                                        onPress={() => toggleSort(item.key)}
                                        activeOpacity={0.7}
                                    >
                                        <View
                                            style={[
                                                styles.checkbox,
                                                sortOptions[item.key] && styles.checkboxSelected,
                                            ]}
                                        >
                                            {sortOptions[item.key] && (
                                                <View style={styles.checkboxIcon} />
                                            )}
                                        </View>
                                        <Text style={styles.checkboxLabel}>{item.label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Filter By Section */}
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Filter By</Text>
                                <View style={styles.inputRow}>
                                    <Text style={styles.inputLabel}>Name</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Enter a name"
                                        value={filterValues.name}
                                        onChangeText={(text) =>
                                            setFilterValues((prev) => ({ ...prev, name: text }))
                                        }
                                        placeholderTextColor="#999"
                                    />
                                </View>
                                <View style={styles.inputRow}>
                                    <Text style={styles.inputLabel}>Category</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Enter a category"
                                        value={filterValues.category}
                                        onChangeText={(text) =>
                                            setFilterValues((prev) => ({ ...prev, category: text }))
                                        }
                                        placeholderTextColor="#999"
                                    />
                                </View>
                                <View style={styles.inputRow}>
                                    <Text style={styles.inputLabel}>SKU</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Enter SKU"
                                        value={filterValues.sku}
                                        onChangeText={(text) =>
                                            setFilterValues((prev) => ({ ...prev, sku: text }))
                                        }
                                        placeholderTextColor="#999"
                                    />
                                </View>
                                <View style={styles.inputRow}>
                                    <Text style={styles.inputLabel}>Part number</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Enter part number"
                                        value={filterValues.partNumber}
                                        onChangeText={(text) =>
                                            setFilterValues((prev) => ({ ...prev, partNumber: text }))
                                        }
                                        placeholderTextColor="#999"
                                    />
                                </View>
                            </View>

                            {/* Tags Section */}

                        </>
                    }
                    ListEmptyComponent={<View />}
                    contentContainerStyle={styles.listContainer}
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                />

                {/* Sticky Footer Buttons */}
                <View style={styles.footer}>
                    <DynamicButton
                        title={'Cancel'}
                        // Icon={LaborIcon}
                        btnSizeValue={btnSizeValue}
                        onPress={() => console.log('Add Labour pressed')}
                        style={{
                            container: styles.cancelButton,
                            text: styles.buttonText2,
                            icon: { marginLeft: 8 },
                        }}
                    />

                    <DynamicButton
                        title={'Save'}
                        // Icon={MiscIcon}
                        btnSizeValue={btnSizeValue}
                        onPress={() => console.log('Misc pressed')}
                        style={{
                            container: styles.cancelButton,
                            text: styles.buttonText2,
                            icon: { marginLeft: 8 },
                        }}
                    />
                </View>
            </Animated.View>
        </Modal>
    );
};

export default PartsFilterModal;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    bottomSheet: (isLandscape) => ({
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: isLandscape ? '100%' : '80%',
        backgroundColor: '#fff',
        borderTopLeftRadius: isLandscape ? 0 : 16,
        borderTopRightRadius: isLandscape ? 0 : 16,
        paddingHorizontal: 20,
        paddingVertical: 16,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 10,
    }),
    handleBar: {
        alignSelf: 'center',
        width: 60,
        height: 5,
        backgroundColor: '#ccc',
        borderRadius: 3,
        // marginVertical: 8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
         marginBottom: 12,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    clearAll: {
        fontSize: 14,
        color: '#999',
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 8,
    },
    checkboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    checkbox: {
        height: 20,
        width: 20,
        borderRadius: 3,
        borderWidth: 2,
        marginRight: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxSelected: {
        backgroundColor: '#007AFF',
    },
    checkboxIcon: {
        height: 10,
        width: 10,
        backgroundColor: '#fff',
        borderRadius: 2,
    },
    checkboxLabel: {
        fontSize: 16,
        color: '#000',
    },
    inputRow: {
        marginBottom: 12,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#555',
        marginBottom: 4,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: '#f9f9f9',
    },
    listContainer: {
        paddingBottom: 10,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
        paddingBottom: 20,
    },
    cancelButton: {
        width: '45%',
        backgroundColor: Colors.white,
        height: 37,
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
        borderRadius: 8,
        borderColor: Colors.gray4,
        borderWidth: 1,
        flexDirection: FlexProps.DIRECTIONROW,
        borderBottomWidth: 3,
    },
});