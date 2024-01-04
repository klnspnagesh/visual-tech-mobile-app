import db from '../SqliteMainDb';
import {Op} from 'sequelize'; // Import Sequelize Op
// import {join} from 'path'; // React Native doesn't have 'path' from Node.js
import {Image} from 'react-native'; // Use React Native's Image component for handling images
import {FileSystem} from 'react-native-unimodules'; // Assuming you have 'react-native-unimodules' installed
import {ReadFilesFromLocalStorage} from '../../services/LocalDeviceStorage';

function fetchWorkOrders(workorder) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM work_order WHERE work_order_id=?',
          [workorder],
          async (_, res) => {
            console.log(res, 'line15');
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
        console.error(error);
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

function fetchCustomerDetails(customerId) {
  console.log(customerId, 'Custdetails');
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
            console.log(customerId, 'Custresp');
            resolve(customers[0]);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        console.error(error);
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

function fetchTagDetails(workorderId) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM tag WHERE work_order_id=?',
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
        console.error(error);
        reject(error);
      },
      () => {
        // Transaction completed successfully if needed
      },
    );
  });
}

function fetchEquipmentDetails(workorderId) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM equipment WHERE work_order_id=?',
          [workorderId],
          async (_, res) => {
            const equipments = [];
            for (let i = 0; res.rows.length; i++) {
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
        console.error(error);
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
        console.error(error);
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
          'SELECT * FROM attachment WHERE workorder_id = ?',
          [work_order_id],
          async (tx, results) => {
            if (results.rows.length > 0) {
              for (let i = 0; i < results.rows.length; i++) {
                const content_type_compressed = await ReadFilesFromLocalStorage(
                  results.rows.item(i).path_url,
                );
                const content_type_original = await ReadFilesFromLocalStorage(
                  results.rows.item(i).original_path_url,
                );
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
                    // thumbnail_name : results.rows.item(i).filename,

                    // thumbnail: `data:${
                    //   results.rows.item(i).file_type
                    // };base64,${content_type_compressed}`,
                    workorder_id: results.rows.item(i).workorder_id,
                    workorder_step_id: results.rows.item(i).workorder_step_id,
                    workorder_workflow_id:
                      results.rows.item(i).workorder_workflow_id,

                    thumbnail: content_type_compressed,
                    Original: content_type_original,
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
//         console.error(error);
//         reject(error);
//       },
//       () => {
//         // Transaction completed successfully if needed
//       },
//     );
//   });
// }
async function fetchWoListBasedOnTech(techcode) {
  console.log(techcode, 'line188');

  try {
    const results = await new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT technician_id,work_order_id,status FROM work_order WHERE technician_id = ?',
          [techcode],
          (tx, results) => {
            console.log(results, 'line194');
            const wolist = [];
            for (let i = 0; i < results.rows.length; i++) {
              wolist.push(results.rows.item(i));
            }
            console.log(wolist, 'line198');
            resolve(wolist);
          },
          error => {
            console.error('Error executing SELECT query:', error);
            reject(error); // Reject the promise if there's an error
          },
        );
      });
    });

    return results; // Return the result directly
  } catch (error) {
    console.error('Error in fetchWoListBasedOnTech:', error);
    throw error; // Rethrow the error to be caught by the caller
  }
}

async function fetchEquipAttachments(db, equipmentId, workorder) {
  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        tx.executeSql(
          'SELECT * FROM attachment WHERE equipment_id=? AND workorder_id=?',
          [equipmentId, workorder],
          async (_, {rows}) => {
            const attachmentsResponse = [];
            for (let i = 0; i < rows.length; i++) {
              attachmentsResponse.push(rows.item(i));
            }
            resolve(attachmentsResponse);
          },
          (_, error) => {
            reject(error);
          },
        );
      },
      error => {
        console.error(error);
        reject(error);
      },
    );
  });
}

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
//     console.log(err);
//   }
// }
export async function fetchWoList(techcode) {
  console.log(techcode, 'line389');

  try {
    const wolist = await fetchWoListBasedOnTech(techcode);
    const workorders = [];

    for (const wo of wolist) {
      try {
        console.log(techcode, wo.work_order_id, wo.customer_id, 'line465');
        const workorder = await fetchDetails(
          techcode,
          wo.work_order_id,
          wo.customer_id,
        );
        console.log(workorder, 'line411');
        workorders.push(workorder);
      } catch (error) {
        console.error('Error fetching details:', error);
        // Handle the error for this specific work order, if needed
      }
    }

    console.log(workorders, 'line407');
    // workOrderArr = res.WorkOrderList;
    return {WorkOrderList: workorders}; // Return the value after the complete execution of the for loop
  } catch (error) {
    // Handle errors related to the initial fetchWoListBasedOnTech call
    console.error('Error fetching work order list:', error);
    throw error; // Re-throw the error if needed
  }
}

export async function fetchDetails(techcode, workorder, customer) {
  console.log(techcode, workorder, 'line429');
  try {
    const woDetails = await fetchWorkOrders(workorder);

    const customers = await fetchCustomerDetails(customer);
    const tags = await fetchTagDetails(workorder);
    const equipments = await fetchEquipmentDetails(workorder);
    const woWorkflowResponse = await fetchWorkOrderWorkflowDetails(workorder);
    const attachmentsResponse = await getwoAttachmentDetails(workorder);

    console.log(
      'wodetails',
      woDetails ? woDetails : [],
      'tags',
      tags ? tags : [],
      'woWorkflowResponse',
      woWorkflowResponse ? woWorkflowResponse : [],
      'attachments',
      attachmentsResponse ? attachmentsResponse : [],
      'line438',
    );

    let equipments_no = equipments.length || 0;
    let library_no = attachmentsResponse.length || 0;
    let workoflow_no = woWorkflowResponse.length || 0;
    let attachmentContent = [];

    // if (attachmentsResponse) {
    //   for (const attach of attachmentsResponse) {
    //     let folder_name;
    //     let assigned = 0;

    //     if (attach.type === 'WorkOrder') {
    //       folder_name = `./files/${customer}/workorder/`;
    //       assigned = parseInt(workorder);
    //     }

    //     if (attach.type === 'Workflow') {
    //       assigned = attach.workorder_workflow_id;
    //       folder_name = `./files/${customer}/workflow/${attach.workorder_workflow_id}/`;
    //     }

    //     let attachment = await getEachAttachment(
    //       folder_name,
    //       attach.id,
    //       attach.filename,
    //       attach.type,
    //       attach.file_type,
    //       assigned,
    //       attach.created_date,
    //       attach.thumbnail,
    //       attach,
    //     );
    //     attachmentContent.push(attachment);
    //   }
    // }

    let ids = [];

    // This we can do later !important
    // for (const equip of equipments) {

    //         let equipmentAttachment = await this.getEquipAttachments(equip['equipment_id'], customer, parseInt(workorder)).then()
    //         if (equipmentAttachment.length > 0) {
    //             if (equipmentAttachment[0]['id'] != ids.find(element => element == equipmentAttachment[0]['id'])) {
    //                 ids.push(equipmentAttachment[0]['id'])
    //                 equipmentAttachment.forEach(element => {
    //                     attachmentContent.push(element)
    //                 });
    //             }
    //         }
    //     }

    let serviceOrder = woDetails.map(details => ({
      id: details.work_order_id,
      description: details.note || '',
      name: details.name || '',
      request_date: details.work_order_date || '',
      problem_code: details.reason || '',
      status: `${details.status.replace('Open', 'In Progress')}` || '',
      branch: customers?.city || '',
      equipment_count: equipments_no || 0,
      library_count: library_no || 0,
      workflow_count: workoflow_no || 0,
      Customer: {
        id: details.customer_id || '',
        name: customers?.name || '',
        phone: customers?.telephone || '',
        email: customers?.email || '',
        longitude: customers?.longitude || '',
        latitude: customers?.latitude || '',
        address: {
          street_1: customers?.address || '',
          street_2: customers?.address2 || '',
          city: customers?.city || '',
          state: customers?.country || '',
          zip: customers?.postal_code || '',
        },
      },
      attachments: attachmentsResponse,
      tags: tags?.map(tagdetail => ({
        id: tagdetail.tag_id,
        name: tagdetail.tag_data,
        color: tagdetail.color,
      })),
      equipments: [],
      additional_fields: [],
    }));
    console.log(serviceOrder, 'line521');
    return serviceOrder[0];
  } catch (error) {
    console.error('Error:', error);
    // Handle the error as needed
    throw error; // Rethrow the error to be caught by the caller if necessary
  } finally {
    // Perform cleanup or finalization steps if needed
    // This block will execute whether an error occurred or not
  }
}
