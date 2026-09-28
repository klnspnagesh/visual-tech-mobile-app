import { create } from 'zustand';
import { dedupeAttachmentList } from '../../../utils/attachmentIdentity';

const useEquipmentAttachmentStore = create(set => ({
  galleryAttachments: [],

  /**
   * Replace the full attachment list (used after DB fetch).
   */
  setGalleryAttachments: (attachments) =>
    set({ galleryAttachments: attachments }),

  /**
   * Add a new attachment or update an existing one.
   * Matches first by local_id (optimistic temp → server update),
   * then falls back to uuid_uuid, then appends as new.
   */
  addOrUpdateAttachment: (inpObj) =>
    set(state => {
      const prevState = state.galleryAttachments;

      // Priority: match by local_id (temp → server update)
      if (inpObj?.local_id) {
        const exists = prevState.some(item => item.local_id === inpObj.local_id);
        if (exists) {
          return {
            galleryAttachments: prevState.map(item =>
              item.local_id === inpObj.local_id ? inpObj : item
            ),
          };
        }
      }

      // Fallback: match by uuid_uuid (older / DB items)
      if (inpObj?.uuid_uuid) {
        const exists = prevState.some(item => item.uuid_uuid === inpObj.uuid_uuid);
        if (exists) {
          return {
            galleryAttachments: prevState.map(item =>
              item.uuid_uuid === inpObj.uuid_uuid ? inpObj : item
            ),
          };
        }
      }

      // New item — append.
      //
      // Deduped on the way in: neither branch above compares ids, so a server row
      // that arrived from the DB (socket triggerSync refetches and REPLACES the
      // list, dropping the optimistic placeholder) and the same row arriving from
      // the upload's API response match on nothing — no shared local_id, no uuid —
      // and the append put the same image in the list twice. They do share a server
      // id, once "47386.0" from SQLite and 47386 from the API are normalized.
      return { galleryAttachments: dedupeAttachmentList([...prevState, inpObj]) };
    }),

  /**
   * Remove an attachment by local_id (e.g. after a failed upload).
   */
  removeAttachment: (local_id) =>
    set(state => ({
      galleryAttachments: state.galleryAttachments.filter(
        item => item.local_id !== local_id,
      ),
    })),

  /**
   * Clear all attachments (e.g. on equipment change / unmount).
   */
  clearAttachments: () => set({ galleryAttachments: [] }),

  /**
   * Trigger to signal attachment sync - forces refetch from DB.
   * EquipmentLibrary watches this to re-fetch attachments in real-time.
   */
  syncTrigger: 0,
  triggerSync: () => set(state => ({ syncTrigger: state.syncTrigger + 1 })),
}));

export default useEquipmentAttachmentStore;
