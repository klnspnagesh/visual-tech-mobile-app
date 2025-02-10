import db from '../SqliteMainDb';
import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';
import {getWoAdditionalFieldsAync} from '../../services/CreateWoService';
import {Alert} from 'react-native';
import {
  selectAllEquipmentTypes,
  selectAllManufactureTypes,
} from '../../screens/equipment/components/EquipDropDownAPI';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import {getDateRelativeToToday} from '../../services/AuthService';

function fetchWorkOrders(workorder) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM work_order WHERE work_order_id=?',
          [workorder],
          async (_, res) => {
            const woDetails = [];
            for (let i = 0; i < res.rows.length; i++) {
              woDetails.push(res.rows.item(i));
            }

            resolve(woDetails);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

function fetchCustomerDetails(customerId) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM customer WHERE customer_id=?',
          [customerId],
          async (_, res) => {
            const customers = [];
            for (let i = 0; i < res.rows.length; i++) {
              customers.push(res.rows.item(i));
            }
            resolve(customers[0]);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

function fetchDetailsPageNotes(workorder) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM note WHERE  reference_id=?',
          [workorder],
          (_, res) => {
            const detailsPageNotes = [];
            for (let i = 0; i < res.rows.length; i++) {
              detailsPageNotes.push(res.rows.item(i));
            }

            resolve(detailsPageNotes); // Resolve with the array of notes
          },
          (_, error) => {
            console.error('Error executing SQL query:', error);
            reject(error);
          },
        );
      },
      error => {
        console.error('Error in transaction:', error);
        reject(error);
      },
    );
  });
}

function fetchTagDetails(workorderId) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM tag WHERE reference_type = 100 and reference_id=?',
          [workorderId],
          async (_, res) => {
            const tags = [];
            for (let i = 0; i < res.rows.length; i++) {
              tags.push(res.rows.item(i));
            }
            resolve(tags);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

function fetchTechnicians(techId, workorder) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM assignment where work_order_id=?',
          [workorder],
          async (_, res) => {
            const techs = [];
            for (let i = 0; i < res.rows.length; i++) {
              techs.push(res.rows.item(i));
            }
            const uniqueArray = techs.filter(
              (value, index, self) =>
                index ===
                self.findIndex(
                  t => t.technician_code === value.technician_code,
                ),
            );

            resolve(techs);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

export function fetchEquipmentDetails(workorderId) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM work_order_equipment woEquip inner join equipment equip on woEquip.equipment_id =equip.equipment_id Where woEquip.work_order_id=?',
          [workorderId],
          async (_, res) => {
            const equipments = [];
            for (let i = 0; i < res.rows.length; i++) {
              equipments.push(res.rows.item(i));
            }

            resolve(equipments);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

function fetchWorkOrderWorkflowDetails(workorderId) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM work_order_workflow WHERE work_order_id=?',
          [workorderId],
          async (_, res) => {
            const woWorkflowResponse = [];
            for (let i = 0; i < res.rows.length; i++) {
              woWorkflowResponse.push(res.rows.item(i));
            }

            resolve(woWorkflowResponse);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}
export const getwoAttachmentDetails = async work_order_id => {
  return new Promise((resolve, reject) => {
    try {
      db.transaction(tx => {
        let attachmentArray = [];

        tx.executeSql(
          'SELECT * FROM attachment WHERE work_order_id = ? AND reference_type NOT IN (10, 11)',
          [work_order_id],
          async (innertx, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                // const content_type_compressed = await ReadFilesFromLocalStorage(
                //   results.rows.item(i).path_url,
                // );
                // const content_type_original = await ReadFilesFromLocalStorage(
                //   results.rows.item(i).original_path_url,
                // );

                if (results.rows.item(i).path_url !== null) {
                  attachmentArray.push({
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
                }
              }
            }

            resolve(attachmentArray);
          },
          error => {
            reject(error);
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
};
//code is required for future use
// function fetchAttachmentDetails(workorderId) {
//   return new Promise((resolve, reject) => {
//     db.transaction(
//       tx => {
//         tx.executeSql(
//           'SELECT * FROM attachment WHERE workorder_id=?',
//           [workorderId],
//           async (_, res) => {
//             const attachmentsResponse = [];
//             for (let i = 0; i < res.rows.length; i++) {
//               attachmentsResponse.push(res.rows.item(i));
//             }
//             resolve(attachmentsResponse);
//           },
//           (_, error) => {
//             reject(error);
//           },
//         );
//       },
//       error => {

//         reject(error);
//       },
//       () => {
//         // Transaction completed successfully if needed
//       },
//     );
//   });
// }

// async function findByUserName(userName) {
//   try {
//     const res = await new Promise((resolve, reject) => {
//       db.transaction(tx => {
//         tx.executeSql(
//           'SELECT user_id FROM users WHERE user_name = ?',
//           [userName],
//           (txn, results) => {
//             if (results.rows.length > 0) {
//               const userId = results.rows.item(0).user_id;
//               resolve(userId);
//             } else {
//               resolve(null); // Resolve with null if no results found
//             }
//           },
//           error => {
//             reject(error);
//           },
//         );
//       });
//     });
//     return res;
//   } catch (error) {
//     throw error;
//   }
// }

function formatDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  return `${year}-${month}-${day}`;
  // return `${month}-${day}-${year}`;
}

export async function fetchWoListBasedOnTech(techcode) {
  try {
    const viewLimit = await getUserFromStorageAsync(Strings.VIEWLIMIT);
    const Tech_Id = await getUserFromStorageAsync(Strings.TECH_ID);
    // Determine tech_date based on viewLimit
    const TechncianDate = getDateRelativeToToday(viewLimit);
    const presentDateRange = getDateRange(TechncianDate); // Get start & end dates
    console.log(
      presentDateRange.startDate,
      presentDateRange.endDate,
      Tech_Id,
      'presentDateRangepresentDateRange',
    );

    const results = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT DISTINCT wo.* 
           FROM work_order wo 
           INNER JOIN assignment assi 
           ON wo.work_order_id = assi.work_order_id 
           WHERE assi.scheduled >= ? AND assi.scheduled <= ? 
           AND assi.technician_code = ? 
           ORDER BY wo.work_order_id DESC`,
          [presentDateRange.startDate, presentDateRange.endDate, Tech_Id],
          (techtx, woresults) => {
            console.log(woresults, 'ashfwoeifh');
            const wolist = [];
            for (let i = 0; i < woresults.rows.length; i++) {
              wolist.push(woresults.rows.item(i));
            }
            console.log(wolist, 'wolistwolist');
            resolve(wolist);
          },
          error => reject(error),
        );
      });
    });

    return results;
  } catch (error) {
    throw error;
  }
}

const getDateRange = tech_date => {
  console.log(tech_date, 'askdjfioweouttech_date');
  const today = new Date();
  let startDate, endDate;

  switch (tech_date.toLowerCase()) {
    case 'today':
      startDate = formatDate(today);
      endDate = formatDate(today);
      break;
    case 'today and future':
      startDate = formatDate(today);
      endDate = formatDate(
        new Date(today.setFullYear(today.getFullYear() + 1)),
      ); // 1 year ahead
      break;
    case 'today and tomorrow':
      startDate = formatDate(today);
      endDate = formatDate(new Date(today.setDate(today.getDate() + 1)));
      break;
    case 'today and next call':
      startDate = formatDate(today);
      endDate = formatDate(new Date(today.setDate(today.getDate() + 1))); // Tomorrow
      break;
    case 'today and next two upcoming calls':
      startDate = formatDate(today);
      endDate = formatDate(new Date(today.setDate(today.getDate() + 2))); // +2 days
      break;
    case 'today and next three upcoming calls':
      startDate = formatDate(today);
      endDate = formatDate(new Date(today.setDate(today.getDate() + 3))); // +3 days
      break;
    default:
      startDate = formatDate(new Date(tech_date));
      endDate = formatDate(
        new Date(
          new Date(tech_date).setDate(new Date(tech_date).getDate() + 1),
        ),
      );
      break;
  }

  return {startDate, endDate};
};

// async function fetchWoListBasedOnTech(techcode, userId) {
//   try {
//     const results = await new Promise((resolve, reject) => {
//       db.transaction(tx => {
//         tx.executeSql(
//           //remove techId it will work
//           'SELECT * FROM work_order  ORDER BY work_order_id DESC',
//           // 'SELECT * FROM work_order',
//           [],
//           (techtx, woresults) => {
//             const wolist = [];
//             for (let i = 0; i < woresults.rows.length; i++) {
//               wolist.push(woresults.rows.item(i));
//             }

//             resolve(wolist);
//           },
//           error => {
//             reject(error);
//           },
//         );
//       });
//     });

//     return results;
//   } catch (error) {
//     throw error;
//   }
// }
//further functionality need to be implemented
// async function fetchEquipAttachments(db, equipmentId, workorder) {
//   return new Promise((resolve, reject) => {
//     db.transaction(
//       tx => {
//         tx.executeSql(
//           'SELECT * FROM attachment WHERE equipment_id=? AND workorder_id=?',
//           [equipmentId, workorder],
//           async (_, {rows}) => {
//             const attachmentsResponse = [];
//             for (let i = 0; i < rows.length; i++) {
//               attachmentsResponse.push(rows.item(i));
//             }
//             resolve(attachmentsResponse);
//           },
//           (_, error) => {
//             reject(error);
//           },
//         );
//       },
//       error => {
//         reject(error);
//       },
//     );
//   });
// }

// async function getEachAttachment(
//   folder,
//   id,
//   filename,
//   type,
//   file_type,
//   assigned,
//   created,
//   thumbnail,
//   attach,
// ) {
//   try {
//     let path = join(FileSystem.documentDirectory, folder, thumbnail); // Use react-native-unimodules' FileSystem

//     let video_format = [
//       'mp4',
//       'mov',
//       'avi',
//       'mkv',
//       'flv',
//       'wmv',
//       'divx',
//       'h.264',
//       'xvid',
//       'rm',
//     ];
//     let audio_format = [
//       'mp3',
//       'wav',
//       'aiff',
//       'au',
//       'flac',
//       'mpeg-4',
//       'shorten',
//       'tta',
//       'atrac',
//       'wma',
//       'opus',
//     ];
//     let document_format = ['pdf'];
//     let word_format = ['docx'];
//     let excel_format = ['xlsx'];

//     if (video_format.includes(file_type)) {
//       path = join(
//         FileSystem.documentDirectory,
//         'aux_files',
//         'video-thumbnail.png',
//       );
//     } else {
//       if (audio_format.includes(file_type)) {
//         path = join(
//           FileSystem.documentDirectory,
//           'aux_files',
//           'audio-thumbnail.png',
//         );
//       } else {
//         if (document_format.includes(file_type)) {
//           path = join(
//             FileSystem.documentDirectory,
//             'aux_files',
//             'documents-thumbnail.png',
//           );
//         } else {
//           if (word_format.includes(file_type)) {
//             path = join(
//               FileSystem.documentDirectory,
//               'aux_files',
//               'word-thumbnail.png',
//             );
//           } else {
//             if (excel_format.includes(file_type)) {
//               path = join(
//                 FileSystem.documentDirectory,
//                 'aux_files',
//                 'excel-thumbnail.png',
//               );
//             } else {
//               path = join(
//                 FileSystem.documentDirectory,
//                 'aux_files',
//                 'file-thumbnail.png',
//               );
//             }
//           }
//         }
//       }
//     }

//     let base64Thumbnail = await FileSystem.readAsStringAsync(path, {
//       encoding: FileSystem.EncodingType.Base64,
//     });

//     let attachs = {};

//     if (attach.type === 'Equipment') {
//       attachs = {
//         id: id || '',
//         attachment_type: attach.type || '',
//         file_type: file_type || '',
//         customer_id: attach.customer_id || '',
//         company_id: attach.company_id || '',
//         equipment_id: attach.equipment_id || '',
//         workorder_id: attach.workorder_id || '',
//         technician_id: attach.created_by || '',
//         attachment_name: filename || '',
//         thumbnail: `data:${file_type};base64,${base64Thumbnail}`,
//         'thumbnail-name': thumbnail,
//       };
//     } else {
//       if (attach.type === 'WorkOrder') {
//         attachs = {
//           id: id || '',
//           attachment_type: attach.type || '',
//           file_type: file_type || '',
//           customer_id: attach.customer_id || '',
//           company_id: attach.company_id || '',
//           workorder_id: attach.workorder_id || '',
//           equipment_id: 0,
//           technician_id: attach.created_by || '',
//           attachment_name: filename || '',
//           thumbnail: `data:${file_type};base64,${base64Thumbnail}`,
//           'thumbnail-name': thumbnail,
//         };
//       } else {
//         if (attach.type === 'Workflow') {
//           attachs = {
//             id: id || '',
//             attachment_type: attach.type || '',
//             file_type: file_type || '',
//             customer_id: attach.customer_id || 0,
//             company_id: attach.company_id || '',
//             workorder_id: attach.workorder_id || 0,
//             equipment_id: 0,
//             workorder_workflow_id: attach.workorder_workflow_id || 0,
//             workorder_step_id: attach.workorder_step_id || 0,
//             technician_id: attach.created_by || 0,
//             attachment_name: filename || '',
//             thumbnail: `data:${file_type};base64,${base64Thumbnail}`,
//             'thumbnail-name': thumbnail,
//           };
//         }
//       }
//     }

//     return attachs;
//   } catch (err) {

//   }
// }
// export async function fetchWoList(techcode, userId) {
//   try {
//     const wolist = await fetchWoListBasedOnTech(techcode, userId);

//     const workorders = [];

//     for (const wo of wolist) {
//       try {
//         const workorder = await fetchDetails(
//           techcode,
//           wo.work_order_id,
//           wo.customer_id,
//         );

//         await selectAllEquipmentTypes();
//         await selectAllManufactureTypes();
//         workorders.push(workorder);
//       } catch (error) {}
//     }

//     return {WorkOrderList: workorders};
//   } catch (error) {
//     throw error;
//   }
// }

export async function fetchWoList(techcode, date) {
  try {
    const wolist = await fetchWoListBasedOnTech(techcode, date);

    // Run all work order fetches in parallel
    const workorders = await Promise.all(
      wolist.map(async wo => {
        
        try {
          const workorder = await fetchDetails(
            techcode,
            Math.trunc(wo.work_order_id),
            wo.customer_id,
          );

          return workorder; // Return the work order detail object
        } catch (error) {
          return null; // Skip failed work order details
        }
      }),
    );

    // Run selectAll functions concurrently
    await Promise.all([selectAllEquipmentTypes(), selectAllManufactureTypes()]);

    // Filter out null work orders in case of any fetch failures
    return {WorkOrderList: workorders.filter(Boolean)};
  } catch (error) {
    throw error;
  }
}

// Helper function to format date as MM-DD-YYYY

export const getadditionalFields = (wono, additionalFields) => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order WHERE work_order_id = ?',
        [wono],
        (_tx, results) => {
          if (results.rows.length > 0) {
            const workOrderDetails = results.rows.item(0);

            const updatedFields = additionalFields?.map((field, i) => {
              const fieldName = 'extra_field_' + (i + 1);
              const updatedValue = workOrderDetails[fieldName] || field.value;

              return {...field, value: updatedValue};
            });

            resolve(updatedFields); // Resolve with the updated fields
          } else {
            // No work order found with the given ID
            resolve([]); // Resolve with an empty array
          }
        },
        error => {
          reject(error); // Reject with the error message
        },
      );
    });
  });
};

const customerContactDetail = contactId => {
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM contact where contact_id=?',
        [contactId],
        (_, {rows}) => {
          const data = [];
          for (let i = 0; i < rows.length; i++) {
            data.push(rows.item(i));
          }

          resolve(data);
        },
        (_, error) => {
          reject(error);
        },
      );
    });
  });
};

export async function fetchDetails(techcode, workorder, customer) {
  try {
    const [
      woDetails,
      customers,
      tags,
      equipments,
      notesres,
      woWorkflowResponse,
      attachmentsResponse,
      resAddFields,
    ] = await Promise.all([
      fetchWorkOrders(workorder),
      fetchCustomerDetails(customer),
      fetchTagDetails(workorder),
      fetchEquipmentDetails(workorder),
      fetchDetailsPageNotes(workorder),
      fetchWorkOrderWorkflowDetails(workorder),
      getwoAttachmentDetails(workorder),
      getWoAdditionalFieldsAync(workorder),
    ]);

    const wotechnician =
      // woDetails.length > 0 && woDetails[0].technician_code
      woDetails.length > 0
        ? await fetchTechnicians(woDetails[0].technician_code, workorder)
        : [];

    const contactDetailItem =
      woDetails[0]?.contact_id > 0
        ? await customerContactDetail(woDetails[0]?.contact_id)
            .then(Contactitem => [Contactitem[0]])
            .catch(() => [])
        : [];

    const resAdditional = await getadditionalFields(workorder, resAddFields);

    const serviceOrder = {
      id: Math.trunc(woDetails[0]?.work_order_id) || '',
      interfacenumber: woDetails[0]?.interface_number || '',
      contact_id: woDetails[0]?.contact_id || '',
      description: woDetails[0]?.description || '',
      reason: woDetails[0]?.reason || '',
      name: woDetails[0]?.name || '',
      request_date: woDetails[0]?.work_order_date || '',
      problem_code: woDetails[0]?.reason || '',
      status: woDetails[0]?.status?.replace('Open', 'In Progress') || '',
      branch: woDetails[0]?.customers?.city || '',
      equipment_count: equipments.length,
      library_count: attachmentsResponse.length,
      workflow_count: woWorkflowResponse.length,
      Customer: {
        id: woDetails[0]?.customer_id || '',
        name: customers?.name || '',
        phone: customers?.telephone || '',
        email: customers?.email || '',
        longitude: customers?.longitude || '',
        latitude: customers?.latitude || '',
        address: {
          street_1: customers?.address || '',
          street_2: customers?.address2 || '',
          city: customers?.city || '',
          state: customers?.state || '',
          zip: customers?.zip_code || '',
        },
      },
      attachments: attachmentsResponse,
      tags: tags?.map(tagdetail => ({
        id: tagdetail.tag_id,
        name: tagdetail.tag_data,
        color: tagdetail.color,
      })),
      equipments,
      notes: notesres,
      Technician: wotechnician,
      additional_fields: resAdditional,
      contact: contactDetailItem[0] || [],
      work_order_type: woDetails[0]?.work_order_type || '',
    };
    return serviceOrder;
  } catch (error) {
    console.error('Error in fetchDetails:', error);
    throw error;
  }
}

// export async function fetchDetails(techcode, workorder, customer) {
//   try {
//     const woDetails = await fetchWorkOrders(workorder);

//     const customers = await fetchCustomerDetails(customer);

//     const tags = await fetchTagDetails(workorder);
//     let equipments = [];
//     equipments = await fetchEquipmentDetails(workorder);

//     let wotechnician = []; // Declare using let instead of const
//     if (woDetails.length > 0) {
//       wotechnician = await fetchTechnicians(
//         woDetails[0].technician_code,
//         workorder,
//       );
//     }
//     const notesres = await fetchDetailsPageNotes(workorder);
//     const woWorkflowResponse = await fetchWorkOrderWorkflowDetails(workorder);
//     const attachmentsResponse = await getwoAttachmentDetails(workorder);

//     //need to get from select
//     // const additionalFields = await getadditionalFields(workorder);
//     const resAddFields = await getWoAdditionalFieldsAync(workorder);
//     // const res = await getWoAdditionalFieldsAync();
//     const resAdditional = await getadditionalFields(workorder, resAddFields);
//     let equipments_no = equipments.length || 0;
//     let library_no = attachmentsResponse.length || 0;
//     let workoflow_no = woWorkflowResponse.length || 0;
//     let contactDetailItem = []; // Change from "contactDetailItem" to "contactDetailItem"
//     if (woDetails[0].contact_id > 0) {
//       await customerContactDetail(woDetails[0].contact_id)
//         .then(Contactitem => {
//           contactDetailItem.push(Contactitem[0]); // Change "Push" to "push"
//         })
//         .catch(error => {});
//     }

//     // let attachmentContent = [];

//     // if (attachmentsResponse) {
//     //   for (const attach of attachmentsResponse) {
//     //     let folder_name;
//     //     let assigned = 0;

//     //     if (attach.type === 'WorkOrder') {
//     //       folder_name = `./files/${customer}/workorder/`;
//     //       assigned = parseInt(workorder);
//     //     }

//     //     if (attach.type === 'Workflow') {
//     //       assigned = attach.workorder_workflow_id;
//     //       folder_name = `./files/${customer}/workflow/${attach.workorder_workflow_id}/`;
//     //     }

//     //     let attachment = await getEachAttachment(
//     //       folder_name,
//     //       attach.id,
//     //       attach.filename,
//     //       attach.type,
//     //       attach.file_type,
//     //       assigned,
//     //       attach.created_date,
//     //       attach.thumbnail,
//     //       attach,
//     //     );
//     //     attachmentContent.push(attachment);
//     //   }
//     // }

//     // let ids = [];

//     // This we can do later !important
//     // for (const equip of equipments) {

//     //         let equipmentAttachment = await this.getEquipAttachments(equip['equipment_id'], customer, parseInt(workorder)).then()
//     //         if (equipmentAttachment.length > 0) {
//     //             if (equipmentAttachment[0]['id'] != ids.find(element => element == equipmentAttachment[0]['id'])) {
//     //                 ids.push(equipmentAttachment[0]['id'])
//     //                 equipmentAttachment.forEach(element => {
//     //                     attachmentContent.push(element)
//     //                 });
//     //             }
//     //         }
//     //     }

//     let serviceOrder = woDetails.map(details => ({
//       id: details.work_order_id,
//       interfacenumber: details.interface_number,
//       contact_id: details.contact_id,
//       description: details.description || '',
//       reason: details.reason || '',
//       name: details.name || '',
//       request_date: details.work_order_date || '',
//       problem_code: details.reason || '',
//       status: `${details.status.replace('Open', 'In Progress')}` || '',
//       branch: details?.customers?.city || '',
//       equipment_count: equipments_no || 0,
//       library_count: library_no || 0,
//       workflow_count: workoflow_no || 0,
//       Customer: {
//         id: details.customer_id || '',
//         name: customers?.name || '',
//         phone: customers?.telephone || '',
//         email: customers?.email || '',
//         longitude: customers?.longitude || '',
//         latitude: customers?.latitude || '',
//         address: {
//           street_1: customers?.address || '',
//           street_2: customers?.address2 || '',
//           city: customers?.city || '',
//           state: customers?.country || '',
//           zip: customers?.postal_code || '',
//         },
//       },
//       attachments: attachmentsResponse,

//       tags: tags?.map(tagdetail => ({
//         id: tagdetail.tag_id,
//         name: tagdetail.tag_data,
//         color: tagdetail.color,
//       })),
//       equipments: equipments,
//       notes: notesres,
//       Technician: wotechnician,
//       additional_fields: resAdditional,
//       contact: contactDetailItem.length > 0 ? contactDetailItem[0] : [],
//       work_order_type: details.work_order_type,
//       // additional_fields: woDetails.additional_fields?.map(it => ({
//       //   name: it.name,
//       //   value: it.value,
//       // })),
//     }));

//     return serviceOrder[0];
//   } catch (error) {
//     console.error('Error in fetchDetails:', error);
//     throw error;
//   } finally {
//   }
// }

// export async function fetchDetails(techcode, workorder, customer) {

//   try {
//     const woDetails = await fetchWorkOrders(workorder);

//     const customers = await fetchCustomerDetails(customer);
//     const tags = await fetchTagDetails(workorder);

//     const equipments = await fetchEquipmentDetails(workorder);

//     const wotechnician = await fetchTechnicians(woDetails[0].technician_id);

//     const notesres = await fetchDetailsPageNotes(workorder);

//     const woWorkflowResponse = await fetchWorkOrderWorkflowDetails(workorder);
//     const attachmentsResponse = await getwoAttachmentDetails(workorder);

//     //need to get from select
//     // const additionalFields = await getadditionalFields(workorder);
//     const resAddFields = await getWoAdditionalFieldsAync(workorder);

//     // const res = await getWoAdditionalFieldsAync();
//     const resAdditional = await getadditionalFields(workorder, resAddFields);

//     let equipments_no = equipments.length || 0;
//     let library_no = attachmentsResponse.length || 0;
//     let workoflow_no = woWorkflowResponse.length || 0;
//     // let attachmentContent = [];

//     // if (attachmentsResponse) {
//     //   for (const attach of attachmentsResponse) {
//     //     let folder_name;
//     //     let assigned = 0;

//     //     if (attach.type === 'WorkOrder') {
//     //       folder_name = `./files/${customer}/workorder/`;
//     //       assigned = parseInt(workorder);
//     //     }

//     //     if (attach.type === 'Workflow') {
//     //       assigned = attach.workorder_workflow_id;
//     //       folder_name = `./files/${customer}/workflow/${attach.workorder_workflow_id}/`;
//     //     }

//     //     let attachment = await getEachAttachment(
//     //       folder_name,
//     //       attach.id,
//     //       attach.filename,
//     //       attach.type,
//     //       attach.file_type,
//     //       assigned,
//     //       attach.created_date,
//     //       attach.thumbnail,
//     //       attach,
//     //     );
//     //     attachmentContent.push(attachment);
//     //   }
//     // }

//     // let ids = [];

//     // This we can do later !important
//     // for (const equip of equipments) {

//     //         let equipmentAttachment = await this.getEquipAttachments(equip['equipment_id'], customer, parseInt(workorder)).then()
//     //         if (equipmentAttachment.length > 0) {
//     //             if (equipmentAttachment[0]['id'] != ids.find(element => element == equipmentAttachment[0]['id'])) {
//     //                 ids.push(equipmentAttachment[0]['id'])
//     //                 equipmentAttachment.forEach(element => {
//     //                     attachmentContent.push(element)
//     //                 });
//     //             }
//     //         }
//     //     }
//     let serviceOrder = woDetails.map(details => ({
//       id: details.work_order_id,
//       description: details.note || '',
//       reason: details.reason || '',
//       name: details.name || '',
//       request_date: details.work_order_date || '',
//       problem_code: details.reason || '',
//       status: `${details.status.replace('Open', 'In Progress')}` || '',
//       branch: details?.customers?.city || '',
//       equipment_count: equipments_no || 0,
//       library_count: library_no || 0,
//       workflow_count: workoflow_no || 0,
//       Customer: {
//         id: details.customer_id || '',
//         name: customers?.name || '',
//         phone: customers?.telephone || '',
//         email: customers?.email || '',
//         longitude: details?.customers?.longitude || '',
//         latitude: details?.customers?.latitude || '',
//         address: {
//           street_1: customers?.address || '',
//           street_2: customers?.address2 || '',
//           city: customers?.city || '',
//           state: customers?.country || '',
//           zip: customers?.postal_code || '',
//         },
//       },
//       attachments: attachmentsResponse,

//       tags: tags?.map(tagdetail => ({
//         id: tagdetail.tag_id,
//         name: tagdetail.tag_data,
//         color: tagdetail.color,
//       })),
//       equipments: equipments,
//       notes: notesres,
//       Technician: wotechnician,
//       additional_fields: resAdditional,
//       // additional_fields: woDetails.additional_fields?.map(it => ({
//       //   name: it.name,
//       //   value: it.value,
//       // })),
//     }));

//     return serviceOrder[0];
//   } catch (error) {
//     throw error;
//   } finally {
//   }
// }
