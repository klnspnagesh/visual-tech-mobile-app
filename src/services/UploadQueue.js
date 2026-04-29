import AsyncStorage from '@react-native-async-storage/async-storage';

const QUEUE_KEY = '@attachment_upload_queue';

export const enqueueUpload = async (localUri, meta) => {
  try {
    const queue = await getUploadQueue();
    if (queue.some(item => item.meta?.uuid_uuid === meta?.uuid_uuid)) return;
    queue.push({ localUri, meta });
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error('[UploadQueue] enqueue error:', e);
  }
};

export const getUploadQueue = async () => {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const removeFromQueue = async (uuid) => {
  try {
    const queue = await getUploadQueue();
    await AsyncStorage.setItem(
      QUEUE_KEY,
      JSON.stringify(queue.filter(item => item.meta?.uuid_uuid !== uuid)),
    );
  } catch (e) {
    console.error('[UploadQueue] remove error:', e);
  }
};
