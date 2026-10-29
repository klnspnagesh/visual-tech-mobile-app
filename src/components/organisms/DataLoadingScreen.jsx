import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import React, { useCallback, useEffect, useRef, useState, memo } from 'react'
import RNShare from 'react-native-share'
import Icon from 'react-native-vector-icons/Ionicons'
import Loginstyles from '../../screens/login/LoginStyles'
import Colors from '../../utils/Colors'
import Strings from '../../utils/Strings'
import { loadingMessages } from '../../utils/constants'
import {theme} from '../../theme';
import { getCurrentLogs, useApiLogStore } from '../../store/ApiLogStore'
import { generateApiLogsPdf } from './generateApiLogsPdf'
import { data_loading_screen_test_ids } from '../../utils/AutomationTestId'

const VIEW_MODES = { LIST: 'list', TABLE: 'table' };

const statusStyle = (status) => {
    if (status === 'PENDING') return styles.statusPending;
    if (status === 'ERR' || (typeof status === 'number' && status >= 400)) return styles.statusError;
    return styles.statusOk;
};

const RadioOption = ({ label, selected, onPress, testID }) => (
    <Pressable
        testID={testID}
        accessible={true}
        accessibilityLabel={testID}
        style={styles.radioRow}
        onPress={onPress}
        hitSlop={8}>
        <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
            {selected && <View style={styles.radioInner} />}
        </View>
        <Text style={styles.radioLabel}>{label}</Text>
    </Pressable>
);

const ListRow = memo(({ log }) => (
    <View style={styles.listCard}>
        <Text style={styles.listCardTitle}>{log.id} / {log.method}</Text>
        <Text style={styles.listCardLine}>
            {log.method === 'STEP' ? 'Step' : 'Request Url'} : {log.endpoint}
        </Text>
        <Text style={styles.listCardLine}>Status : <Text style={statusStyle(log.status)}>{log.status}</Text></Text>
    </View>
));

// The id and status columns are narrow fixed widths holding short codes: they
// shrink to stay on one line at a large text size rather than wrapping.
const FIXED_CELL_TEXT_PROPS = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5 };

const TableRow = memo(({ log }) => (
    <View style={styles.tableRow}>
        <Text {...FIXED_CELL_TEXT_PROPS} style={[styles.tableCell, styles.colId, styles.tableCellLink]}>{log.id}</Text>
        <Text {...FIXED_CELL_TEXT_PROPS} style={[styles.tableCell, styles.colStatus, statusStyle(log.status)]}>{log.status}</Text>
        <Text style={[styles.tableCell, styles.colEndpoint]} numberOfLines={1}>{log.endpoint}</Text>
    </View>
));

const TableHeader = () => (
    <View style={styles.tableHeaderRow}>
        <Text {...FIXED_CELL_TEXT_PROPS} style={[styles.tableHeaderCell, styles.colId]}>ID:</Text>
        <Text {...FIXED_CELL_TEXT_PROPS} style={[styles.tableHeaderCell, styles.colStatus]}>Status:</Text>
        <Text style={[styles.tableHeaderCell, styles.colEndpoint]}>Endpoint:</Text>
    </View>
);

const keyExtractor = (log) => String(log.id);

const DataLoadingScreen = ({ isLoading, title }) => {

    const [loadingTextIndex, setLoadingTextIndex] = useState(0);
    const [showLogs, setShowLogs] = useState(true);
    const [viewMode, setViewMode] = useState(VIEW_MODES.LIST);
    const logs = useApiLogStore(state => state.logs);
    const logsListRef = useRef(null);
    const [isExportingLogs, setIsExportingLogs] = useState(false);

    useEffect(() => {
        if (!isLoading) return; // exit early if not loading
        const interval = setInterval(() => {
            setLoadingTextIndex(prev => (prev + 1) % loadingMessages.length);
        }, 3000); // change text every 3 seconds
        return () => clearInterval(interval); // clean up on unmount or when isLoading changes
    }, [isLoading]);

    const renderItem = useCallback(({ item }) => (
        viewMode === VIEW_MODES.LIST ? <ListRow log={item} /> : <TableRow log={item} />
    ), [viewMode]);

    const handleDownloadLogs = async () => {
        if (isExportingLogs) return;
        setIsExportingLogs(true);
        try {
            const filePath = await generateApiLogsPdf(getCurrentLogs());
            await RNShare.open({
                url: `file://${filePath}`,
                type: 'application/pdf',
                failOnCancel: false,
            });
        } catch (err) {
        } finally {
            setIsExportingLogs(false);
        }
    };

    return (
        <View style={Loginstyles.overlay} pointerEvents="auto">
            <ActivityIndicator animating={true} size={48} color={Colors.blue7} />

            {title ? (
                <Text style={styles.title}>{title}</Text>
            ) : (
                <Text style={Loginstyles.loadingTextt}>
                    {loadingMessages[loadingTextIndex]}
                </Text>
            )}

            {logs.length > 0 && (
                <View style={styles.logsSection}>
                    <View style={styles.logsHeaderRow}>
                        <Pressable
                            testID={data_loading_screen_test_ids.toggle_logs}
                            accessible={true}
                            accessibilityLabel={data_loading_screen_test_ids.toggle_logs}
                            onPress={() => setShowLogs(prev => !prev)}
                            hitSlop={8}>
                            <Text style={styles.toggleText}>
                                {showLogs ? 'Hide Logs ▲' : 'Show Logs ▼'}
                            </Text>
                        </Pressable>
                        <Pressable
                            testID={data_loading_screen_test_ids.download_logs}
                            accessible={true}
                            accessibilityLabel={data_loading_screen_test_ids.download_logs}
                            onPress={handleDownloadLogs}
                            disabled={isExportingLogs}
                            style={({ pressed }) => [
                                styles.downloadButton,
                                (pressed || isExportingLogs) && styles.downloadButtonPressed,
                            ]}
                        >
                            {isExportingLogs ? (
                                <ActivityIndicator size="small" color={Colors.white} />
                            ) : (
                                <Icon name="download-outline" size={theme.iconSize.px15} color={Colors.white} />
                            )}
                            <Text style={styles.downloadButtonText}>
                                {isExportingLogs ? 'Preparing…' : 'Download PDF'}
                            </Text>
                        </Pressable>
                    </View>

                    {showLogs && (
                        <>
                            <View style={styles.viewModeRow}>
                                <RadioOption
                                    label="List"
                                    testID={data_loading_screen_test_ids.view_mode(VIEW_MODES.LIST)}
                                    selected={viewMode === VIEW_MODES.LIST}
                                    onPress={() => setViewMode(VIEW_MODES.LIST)}
                                />
                                <RadioOption
                                    label="Table"
                                    testID={data_loading_screen_test_ids.view_mode(VIEW_MODES.TABLE)}
                                    selected={viewMode === VIEW_MODES.TABLE}
                                    onPress={() => setViewMode(VIEW_MODES.TABLE)}
                                />
                            </View>

                            <FlatList
                                ref={logsListRef}
                                style={[styles.logsScroll, viewMode === VIEW_MODES.TABLE && styles.table]}
                                data={logs}
                                keyExtractor={keyExtractor}
                                renderItem={renderItem}
                                extraData={viewMode}
                                showsVerticalScrollIndicator={false}
                                ListHeaderComponent={viewMode === VIEW_MODES.TABLE ? TableHeader : null}
                                onContentSizeChange={() => logsListRef.current?.scrollToEnd({ animated: false })}
                            />
                        </>
                    )}
                </View>
            )}

            <View style={styles.overlayFooter}>
                <Text style={styles.overlayFooterText}>
                    {Strings.COPYRIGHT}
                </Text>
            </View>
        </View>
    )
}

export default memo(DataLoadingScreen)

const styles = StyleSheet.create({
    title: {
        marginTop: 16,
        textAlign: 'center',
        fontSize: theme.fontSize.base,
        color: Colors.blue7,
        fontFamily: theme.fontFamily.medium,
    },

    overlayFooter: {
        position: 'absolute',
        bottom: '8%',
        width: '100%',
        alignItems: 'center',
    },

    overlayFooterText: {
        textAlign: 'center',
        fontFamily: theme.fontFamily.regular,
        color: Colors.grey12,
        fontSize: theme.fontSize.px11,
    },

    logsSection: {
        width: '100%',
        marginTop: 24,
        alignItems: 'center',
    },
    logsHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: 4,
    },
    toggleText: {
        color: Colors.blue7,
        fontFamily: theme.fontFamily.regular,
        fontSize: theme.fontSize.sm,
        fontWeight: '600',
    },
    downloadButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.blue7,
        borderRadius: 16,
        paddingVertical: 6,
        paddingHorizontal: 12,
        gap: 6,
        elevation: 2,
        shadowColor: Colors.shadow,
        shadowOpacity: 0.15,
        shadowOffset: { width: 0, height: 1 },
        shadowRadius: 2,
    },
    downloadButtonPressed: {
        opacity: 0.7,
    },
    downloadButtonText: {
        color: Colors.white,
        fontFamily: theme.fontFamily.regular,
        fontSize: theme.fontSize.xs,
        fontWeight: '600',
    },
    statusOk: {
        color: Colors.green,
    },
    statusPending: {
        color: Colors.orange,
    },
    statusError: {
        color: Colors.red,
    },
    viewModeRow: {
        flexDirection: 'row',
        marginTop: 10,
        marginBottom: 10,
    },
    radioRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 12,
    },
    radioOuter: {
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 1.5,
        borderColor: Colors.gray4,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 6,
    },
    radioOuterSelected: {
        borderColor: Colors.blue7,
    },
    radioInner: {
        width: 9,
        height: 9,
        borderRadius: 4.5,
        backgroundColor: Colors.blue7,
    },
    radioLabel: {
        fontFamily: theme.fontFamily.regular,
        color: Colors.gray1,
        fontSize: theme.fontSize.px13,
    },

    logsScroll: {
        width: '100%',
        maxHeight: 220,
        overflow: 'hidden',
    },

    // List view
    listCard: {
        borderWidth: 1,
        borderColor: Colors.gray5,
        borderStyle: 'dashed',
        borderRadius: 8,
        padding: 10,
        marginBottom: 8,
    },
    listCardTitle: {
        color: Colors.blue7,
        fontFamily: theme.fontFamily.regular,
        fontWeight: '700',
        fontSize: theme.fontSize.px13,
        marginBottom: 4,
    },
    listCardLine: {
        fontFamily: theme.fontFamily.regular,
        color: Colors.gray1,
        fontSize: theme.fontSize.xs,
        marginBottom: 2,
    },

    // Table view
    table: {
        borderWidth: 1,
        borderColor: Colors.gray5,
        borderRadius: 6,
        overflow: 'hidden',
    },
    tableHeaderRow: {
        flexDirection: 'row',
        backgroundColor: Colors.gray6_5,
        paddingVertical: 8,
        paddingHorizontal: 8,
    },
    tableHeaderCell: {
        fontFamily: theme.fontFamily.regular,
        fontWeight: '700',
        fontSize: theme.fontSize.xs,
        color: Colors.gray1,
    },
    tableRow: {
        flexDirection: 'row',
        paddingVertical: 8,
        paddingHorizontal: 8,
        borderTopWidth: 1,
        borderTopColor: Colors.gray5,
    },
    tableCell: {
        fontFamily: theme.fontFamily.regular,
        fontSize: theme.fontSize.xs,
        color: Colors.gray1,
    },
    tableCellLink: {
        color: Colors.blue7,
    },
    colId: {
        width: 40,
    },
    colStatus: {
        width: 55,
    },
    colEndpoint: {
        flex: 1,
    },
})
