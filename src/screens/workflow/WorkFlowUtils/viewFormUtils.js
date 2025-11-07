import db from "../../../sqlDatabase/SqliteMainDb";
import RNFS from 'react-native-fs';
import {PDFDocument, rgb} from 'pdf-lib';
import { Buffer } from 'buffer';
import { Platform } from "react-native";
import { MathTruncHandler } from "../../../components/MathTruncHandler";
import { getUserFromStorageAsync } from "../../../services/LocalStorage";
import Strings from "../../../utils/Strings";
import RNFetchBlob from "rn-fetch-blob";
import { SubNavigation } from "../../../navigation/SubNavigation";
import { PDFCOMVIEW } from "../../../utils/constants";


export const getSignFormMappings = async (
    currentAttachments,
    signatureBase64,
    sono,
    sinatureStep,
    viewFormStep,
) => {
    const {
        workflow_id: workFlowId,
        work_order_workflow_id: workorder_workflow_id,
        workorder_step_id,
    } = sinatureStep

    // 1. Fetch workOrderWorkflowStep
    const workOrderWorkflowStep = await new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
                [MathTruncHandler(sono) ? MathTruncHandler(sono) : 0, MathTruncHandler(workorder_workflow_id) ? MathTruncHandler(workorder_workflow_id) : 0],
                (_, results) => resolve(results.rows.raw()),
                (_, err) => reject(err)
            );
        });
    });
    // 2. Parse workflow steps
    const workflowSteps = workOrderWorkflowStep?.map(item => {
      
        try {
            return {
                choice_attribute: JSON.parse(item?.attribute)[0],
                woStepId: item?.work_order_workflow_step_id,
            };
        } catch {
            return null;
        }
    }).filter(Boolean);

    const matchedViewFormStep = workflowSteps?.find((step) =>
        String(step?.woStepId) === String(viewFormStep?.workorder_step_id)
    )
    const master_form = matchedViewFormStep?.choice_attribute['master_form']

    // 3. Fetch master_form mappings
    const mappings = await new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                'SELECT * FROM master_form WHERE master_form_id = ?',
                [master_form[0]?.master_form_id],
                (_, result) => {
                    if (result.rows.length > 0) {
                        resolve(result.rows.item(0));
                    } else {
                        reject('No mapping found for the provided master_form_id');
                    }
                },
                error => reject(error),
            );
        });
    });
    const signatureStep = workflowSteps.find(
        step => String(step?.woStepId) === String(workorder_step_id)
    );
    const folderName = 'ninepack';

    const externalDir = Platform.OS === 'android' ? RNFS.ExternalDirectoryPath : RNFS.DocumentDirectoryPath;

    const folderPath = `${externalDir}/${folderName}`;

    const originalFileName = 'original_' + mappings?.name;

    const originalFilePath = `${folderPath}/${originalFileName}`;

    const newFileName = 'original_' + `${MathTruncHandler(matchedViewFormStep?.woStepId)}_${mappings?.name}`;

    const newFilePath = `${folderPath}/${newFileName}`;

    const originalExists = await RNFS.exists(originalFilePath);

    if (!originalExists) {
        return;
    }
    const newFileExists = await RNFS.exists(newFilePath);

    if (!newFileExists) {
        const originalBase64 = await RNFS.readFile(
            originalFilePath,
            'base64',
        );
        await RNFS.writeFile(newFilePath, originalBase64, 'base64');
    }

    const existingPdfDoc = await PDFDocument.load(
        await RNFS.readFile(newFilePath, 'base64'),
    );
    const form = existingPdfDoc.getForm();
    form
        .getFields()
        .filter(field => field.getName()?.includes('.'))
        .forEach(async field => {
            const actual_name = field.getName();
            let fieldName = field.getName();
            let field_stepType;

            if (fieldName?.includes('.')) {
                const lastDotIndex = fieldName.lastIndexOf('.');
                const fieldBase = fieldName.substring(0, lastDotIndex);
                const fieldStepType = fieldName.substring(lastDotIndex + 1);

                fieldName = fieldBase;
                field_stepType = fieldStepType;
            } else {
                fieldName = fieldName;
            }
            // compare fieldname with master form field of the desired signature step
            const fieldNameMatched = signatureStep?.choice_attribute.master_form_field?.trim().toLowerCase() ===
                fieldName?.trim().toLowerCase();
            const matchedStep = fieldNameMatched ? signatureStep : null;
            if (!matchedStep) {
                return; // skip to next field
            }
            if (matchedStep.choice_attribute.step_type === 'Signature') {
                const stepId = matchedStep ? matchedStep?.choice_attribute.workflow_step_id : null;
                const woStep = workOrderWorkflowStep.find(
                    step => step?.workflow_step_id === stepId,
                );

                if (!woStep) {
                    return;
                }

                // Get signature coordinates from pdf_mappings and add signature to PDF
                try {
                    // Look for field coordinates in pdf_mappings
                    let fieldCoordinates = null;
                    // Use coordinates from pdf_mappings if available, otherwise fallback to PDF extraction
                    let rect = null;
                    if (fieldCoordinates && fieldCoordinates.coordinates) {
                        // Validate that coordinates have the required properties
                        const coords = fieldCoordinates.coordinates;
                        if (coords.x !== undefined && coords.y !== undefined &&
                            coords.width !== undefined && coords.height !== undefined) {
                            rect = coords;
                        } else {
                            //empty
                        }
                    } else {
                        // Fallback to extracting coordinates from PDF field
                        const acro = typeof field.getAcroField === 'function' ? field.getAcroField() : field.acroField;
                        if (acro && typeof acro.getWidgets === 'function') {
                            const widgets = acro.getWidgets();
                            if (widgets && widgets.length > 0) {
                                rect = widgets[0].getRectangle && widgets[0].getRectangle();
                                
                            } else {
                                //empty
                            }
                        } else {
                            //empty
                        }
                    }

                    if (rect) {

                        // Use signature base64 directly if provided, otherwise look for attachment
                        let signatureData = null;
                        let signatureImageBuffer = null;

                        if (signatureBase64) {
                            // Use the signature base64 directly
                            signatureData = signatureBase64;
                        } else {
                            // Fallback to looking for signature attachment
                            const signatureAttachment = currentAttachments?.find(
                                attachment =>
                                    attachment?.reference_id === woStep?.work_order_workflow_step_id &&
                                    attachment?.reference_type === notesTagsTypes.work_order_step &&
                                    (attachment?.filename?.toLowerCase().includes('signature') ||
                                        attachment?.attachment_name?.toLowerCase().includes('signature'))
                            );

                            if (signatureAttachment) {
                                // Read the signature image from attachment
                                const signatureImagePath = signatureAttachment.file_path || signatureAttachment.original_file_path;
                                if (signatureImagePath && await RNFS.exists(signatureImagePath)) {
                                    const signatureImageBytes = await RNFS.readFile(signatureImagePath, 'base64');
                                    signatureData = signatureImageBytes;
                                }
                            }
                        }

                        if (signatureData) {
                            try {
                                // Validate that we have valid image data
                                if (!signatureData || signatureData.length === 0) {
                                    return;
                                }

                                // Convert base64 to buffer
                                const signatureImageBuffer = Buffer.from(signatureBase64, 'base64');

                                // Validate buffer size
                                if (signatureImageBuffer.length === 0) {
                                    return;
                                }

                                // Embed the signature image in the PDF
                                const pngImage = await existingPdfDoc.embedPng(signatureImageBuffer);

                                // Get the first page (assuming single page form)
                                const pages = existingPdfDoc.getPages();
                                if (pages) {
                                    const pageIndex = Number(field.pageNumber) - 1;

                                    const page = pages[0];

                                    // Calculate signature dimensions and position
                                    const imgW = pngImage.width;
                                    const imgH = pngImage.height;
                                    const scaleByHeight = rect.height / imgH; // scale so image height == field height


                                    const drawWidth = (imgW * scaleByHeight) + 4;
                                    const drawHeight = rect.height;
                                    const drawY = rect.height; // Convert PDF coordinates

                                    // Validate coordinates
                                    if (drawWidth > 0 && drawHeight > 0 && rect.x >= 0 && drawY >= 0) {
                                        // Draw the signature image on the PDF
                                        page.drawRectangle({
                                            x: rect.x + 50,
                                            y: rect.y - 5,
                                            width: drawWidth * 2,
                                            height: drawY * 1.2,
                                            color: rgb(1, 1, 1),
                                        });
                                        page.drawImage(pngImage, {
                                            x: rect.x + 50,
                                            y: rect.y - 5,
                                            width: drawWidth * 2,
                                            height: drawY * 1.2,
                                        });
                                    } else {
                                       //empty
                                    }
                                } else {
                                    //empty
                                }
                            } catch (signatureError) {
                                //empty
                            }
                        } else {
                            //empty
                        }
                    } else {
                        //empty
                    }
                } catch (coordErr) {
                    //empty
                }

            }
        });

    // Save the PDF with embedded signatures
    try {
        const pdfBytes = await existingPdfDoc.save();
        const updatedPdfBase64 = Buffer.from(pdfBytes).toString('base64');

        // Write the updated PDF back to the file
        const finalPath = `${newFilePath}`;
        await RNFS.writeFile(finalPath, updatedPdfBase64, 'base64');

        // Return the updated PDF information for API upload
        return {
            success: true,
            filePath: finalPath,
            fileName: `${newFileName}`,
            base64Data: updatedPdfBase64,
        };

    } catch (saveError) {
        console.error('Error saving PDF with signatures:', saveError);
        return {
            success: false,
            error: saveError.message
        };
    }
}

export const formatIfDate = (value) => {
  if (!value) return value;

  if (value instanceof Date && !isNaN(value.getTime())) {
    return formatToMMDDYY(value);
  }

  if (typeof value === "string") {
    value = value.trim();

    // Only treat as ISO if it matches YYYY-MM-DDT... pattern
    if (/^\d{1,4}-\d{1,4}-\d{1,4}T/.test(value)) {
      value = value.split('T')[0]; // take date part only
    }

    // YYYY-MM-DD
    const isoDashMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
    if (isoDashMatch) return parseManualDate(isoDashMatch[2], isoDashMatch[3], isoDashMatch[1]);

    // MM-DD-YY or DD-MM-YY / DD-MM-YYYY
    const dashMatch = /^(\d{1,2})-(\d{1,2})-(\d{2}|\d{4})$/.exec(value);
    if (dashMatch) return parseManualDate(dashMatch[1], dashMatch[2], dashMatch[3]);

    // MM/DD/YY or DD/MM/YY
    const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(value);
    if (slashMatch) return parseManualDate(slashMatch[1], slashMatch[2], slashMatch[3]);

    // YYYY/MM/DD or YY/MM/DD
    const ymdMatch = /^(\d{2}|\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(value);
    if (ymdMatch) return parseManualDate(ymdMatch[2], ymdMatch[3], ymdMatch[1]);
  }

  return value;
};

// Parse manually and build Date safely
const parseManualDate = (p1, p2, yearStr) => {
  const n1 = parseInt(p1, 10);
  const n2 = parseInt(p2, 10);
  const year = parseInt(yearStr.length === 2 ? (parseInt(yearStr) < 50 ? '20'+yearStr : '19'+yearStr) : yearStr, 10);

  // Heuristic: if part >12 → it must be day
  let month, day;
  if (n1 > 12 && n2 <= 12) { day = n1; month = n2; }
  else if (n2 > 12 && n1 <= 12) { month = n1; day = n2; }
  else { month = n1; day = n2; } // ambiguous → assume MM-DD

  const date = new Date(year, month - 1, day);
  if (!isNaN(date.getTime())) return formatToMMDDYY(date);

  return `${pad2(month)}-${pad2(day)}-${String(year).slice(-2)}`;
};

// Format Date to MM-DD-YY
const formatToMMDDYY = (date) => {
  const month = String(date.getMonth()+1).padStart(2,'0');
  const day = String(date.getDate()).padStart(2,'0');
  const year = String(date.getFullYear());
  return `${month}-${day}-${year}`;
};

const pad2 = (n) => String(n).padStart(2,'0');

const HandleUpdateFields = async (
    textObj,
    woStep,
    field_stepType,
    noteSummary,
    wowfstepId,
) => {
    const constructorName = textObj?.constructor?.name;

    const isValidField =
        constructorName === 'PDFTextField' || constructorName === 't';

    if (!isValidField) {
        console.warn('Invalid field type. Skipping update.');
        return;
    }

    // 👇 Use woStep.content_note or fallback to empty string
    const updatedText = woStep?.content_note ?? '';
    textObj.setFontSize(15.7);
    if (field_stepType !== 'Note') {
        textObj.setText(updatedText);
    } else {
        const notes_item = noteSummary?.find(
            it => it?.reference_id === wowfstepId,
        );

        if (notes_item) {
            textObj.setText(notes_item?.note);
        } else {
            textObj.setText('');
        }
    }

    // textObj.enableEditing();
};

const HandleUpdateCheckBox = (checkBoxObj, value, fieldName) => {
    if (!checkBoxObj) return;

    const isValidCheckBox =
        checkBoxObj.constructor?.name === 'PDFCheckBox' ||
        checkBoxObj.constructor?.name === 't';

    if (!isValidCheckBox) return;

    if (value === true) {
        checkBoxObj.check(); // Check the checkbox
    } else {
        checkBoxObj.uncheck(); // Uncheck if not checked
    }

    // Ensure the checkbox remains editable
    // checkBoxObj.enableEditing();
};

const Handledropdown = (dropdown, value) => {
    if (!dropdown) return;

    const isValiddropdown =
        dropdown.constructor?.name === 'PDFDropdown' ||
        dropdown.constructor?.name === 't';

    if (!isValiddropdown) return;

    // const matchedItem = field_values?.find(
    //   item => item?.uuid === checkBoxName,
    // );

    dropdown.select(value);
};

export const getPdfmapping_fields = async(
    workorderId,
    step,
    workorder_workflow_id,
    workflow_id,
    wostepid,
    selectedstep,
    caliculation_data,
    localFields,
    calculationFields,
    remoteFields,
    navigation,
    replaceWorkflowStep,
    it,
  ) => {
    const sponsor_id = await getUserFromStorageAsync(Strings.SPONSOR);
    const techCode = await getUserFromStorageAsync(Strings.TECH_ID);
    const division_id = await getUserFromStorageAsync(Strings.DIVISION_ID);
    try {
      // Execute main database fetches in parallel
      const [
        workOrder,
        workOrderWorkflowStep,
        workflowStepDetails,
        assignmentData,
        sponsorData,
      ] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order WHERE work_order_id = ?',
              [Number(workorderId)],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
              [
                Number(workorderId) ? Number(workorderId) : 0,
                Number(workorder_workflow_id)
                  ? Number(workorder_workflow_id)
                  : 0,
              ],
              (_, results) => resolve(results.rows.raw()),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM workflow_step WHERE workflow_step_id = ?',
              [step ? step : 0],
              (_, results) => resolve(results.rows.item(0)),
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM assignment WHERE technician_code = ?',
              [techCode ? techCode : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              (_, err) => reject(err),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM sponsor WHERE sponsor_id = ?',
              [sponsor_id ? sponsor_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              (_, err) => reject(err),
            );
          });
        }),
      ]);

      const workflowSteps = workOrderWorkflowStep?.map(item => {
        const attribute = JSON.parse(item?.attribute);
        return attribute[0];
      });

      // Fetch customer and contact data in parallel
      const [customerData, contactData] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM customer WHERE customer_id = ?',
              [workOrder.customer_id ? workOrder.customer_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0)); // Contact found
                } else {
                  resolve(null); // No contact found, resolve with null instead of rejecting
                }
              },
              error => reject(error),
            );
          });
        }),
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM contact WHERE contact_id = ?',
              [workOrder.contact_id ? workOrder.contact_id : 0],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0));
                } else {
                  resolve(null);
                }
              },
              error => reject(error),
            );
          });
        }),
      ]);

      const [noteSummary] = await Promise.all([
        new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT * FROM note WHERE work_order_id = ?',
              [Number(workorderId) ? Number(workorderId) : 0],
              (_, results) => {
                const rows = [];
                for (let i = 0; i < results.rows.length; i++) {
                  rows.push(results.rows.item(i));
                }
                resolve(rows);
              },
              (_, err) => reject(err),
            );
          });
        }),
      ]);
      const choicesRes = workOrderWorkflowStep?.flatMap(item => {
        try {
          const parsed = JSON.parse(item?.choice_attribute || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
          console.error('Error parsing choice_attribute:', error);
          return [];
        }
      });

      const equipmentData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT e.*
             FROM work_order_workflow wow
             INNER JOIN equipment e ON wow.equipment_id = e.equipment_id
             WHERE wow.work_order_workflow_id = ? 
             LIMIT 1`,
            [Number(workorder_workflow_id)],
            (_, result) => {
              if (result.rows.length > 0) {
                resolve(result.rows.item(0));
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      const manufacturerData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM manufacturer where manufacturer_code = ?`,
            [equipmentData?.manufacturer_code],
            (_, result) => {
              if (result.rows.length > 0) {
                resolve(result.rows.item(0));
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      const technicianData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM technician WHERE technician_code = ?`,
            [techCode],
            (_, result) => {
              if (result.rows.length > 0) {
                resolve(result.rows.item(0));
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      const divisionData = await new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM division WHERE division_id = ?`,
            [division_id],
            (_, result) => {
              if (result.rows.length > 0) {
                const data = {
                  ...result.rows.item(0),
                  name : result.rows.item(0)?.division_name
                }
                resolve(data);
              } else {
                resolve(null);
              }
            },
            error => reject(error),
          );
        });
      });

      let stepp = workflowSteps.find(item => item.workflow_step_id === step);
      let master_form = stepp['master_form'];
      let masterformArr = master_form;

      const mappingsFields = [];
      let pdfContent;
      let newFileName;
      let newFilePath;
      for (let master_form_id of masterformArr) {
        const mappings = await new Promise((resolve, reject) => {
          db.transaction(tx => {
            tx.executeSql(
              'SELECT pdf_mapping_fields, original_path_url,name FROM master_form WHERE master_form_id = ?',
              [master_form_id.master_form_id],
              (_, result) => {
                if (result.rows.length > 0) {
                  resolve(result.rows.item(0));
                } else {
                //   setShowMessage('No master form is tied to this workflow. Please contact your administrator or check the workflow in Maintenance.');
                //   setMessageModalVisible(true);
                  reject('No mapping found for the provided master_form_id');
                }
              },
              error => reject(error),
            );
          });
        });
        if (!mappings) {
          return {
            success: false,
            data: {},
            reason: `Mapping for sponsor ${sponsor_id} not found`,
          };
        }

        let pdfMappingFields;
        try {
          pdfMappingFields =
            typeof mappings.pdf_mapping_fields === 'string'
              ? JSON.parse(mappings.pdf_mapping_fields)
              : mappings.pdf_mapping_fields;
        } catch (error) {
          return {
            success: false,
            data: {},
            reason: 'Invalid JSON format in pdf_mapping_fields.',
          };
        }

        const folderName = 'ninepack';

        const externalDir =
          Platform.OS === 'android'
            ? RNFS.ExternalDirectoryPath
            : RNFS.DocumentDirectoryPath;
        const folderPath = `${externalDir}/${folderName}`;
        const originalFileName = 'original_' + mappings.name;
        const originalFilePath = `${folderPath}/${originalFileName}`;


        newFileName = 'original_' + `${MathTruncHandler(wostepid)}_${mappings.name}`;
        newFilePath = `${folderPath}/${newFileName}`;

        const originalExists = await RNFS.exists(originalFilePath);
        if (!originalExists) {

          return;
        }
        const newFileExists = await RNFS.exists(newFilePath);
        if (!newFileExists) {
          const originalBase64 = await RNFS.readFile(
            originalFilePath,
            'base64',
          );
          await RNFS.writeFile(newFilePath, originalBase64, 'base64');
        }
        const existingPdfDoc = await PDFDocument.load(
          await RNFS.readFile(newFilePath, 'base64'),
        );
        const form = existingPdfDoc.getForm();
        form
          .getFields()
          .filter(field => !field.getName()?.includes('.'))
          .forEach(async field => {
            const fieldName = field.getName();
            const textObj = form.getTextField(fieldName);
            if (!textObj) {
              console.warn(`No text field found for ${fieldName}`);
              return;
            }
            textObj.enableReadOnly();
            const matchedLocalField = localFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );
            const matchedCalculationField = calculationFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );
            const matchedRemoteField = remoteFields?.find(
              item => item?.pdf_field.toLowerCase() === fieldName.toLowerCase(),
            );
            const masterData = JSON.parse(workOrder?.master_data)

            // If local field matched, get data based on table
            if (matchedLocalField) {
              let fieldValue;
              const sourceFieldName = matchedLocalField.field_name;
              switch (matchedLocalField?.table_name) {
                case 'customer':
                  fieldValue = customerData?.[sourceFieldName];
                  break;
                case 'work_order':
                  fieldValue = workOrder?.[sourceFieldName];
                  break;
                case 'contact':
                  fieldValue = contactData?.[sourceFieldName];
                  break;
                case 'assignment':
                  fieldValue = assignmentData?.[sourceFieldName];
                  break;
                case 'sponsor':
                  fieldValue = sponsorData?.[sourceFieldName];
                  break;
                case 'equipment':
                  fieldValue = equipmentData?.[sourceFieldName];
                  break;
                case 'technician':
                  fieldValue = technicianData?.[sourceFieldName];
                  break;
                case 'division':
                  fieldValue = divisionData?.[sourceFieldName];
                  break;
                case 'manufacturer':
                  fieldValue = manufacturerData?.[sourceFieldName];
                  break;
                default:
                  console.warn(
                    `Unhandled table name: ${matchedLocalField?.table_name} for field: ${fieldName}`,
                  );
                  break;
              }

              if (fieldValue !== undefined && fieldValue !== null) {
                const formattedLocalValue = formatIfDate(fieldValue);
                textObj.setText(String(formattedLocalValue));
              }else{
                textObj.setText('');
              }
              return;
            }
            // If calculation field matched, use its value
            if (matchedCalculationField) {
              const calcValue =
                caliculation_data?.[matchedCalculationField?.field_name];
              if (calcValue !== undefined && calcValue !== null) {
                const formattedCalcValue = formatIfDate(calcValue);
                textObj.setText(String(formattedCalcValue));
              }else{
                textObj.setText('');
              }
              return;
            }
            // If remote field matched, get data from maste_data in workorder
            if (matchedRemoteField) {
              const remoteValue =
                masterData?.[matchedRemoteField?.pdf_field];
              if (remoteValue !== undefined && remoteValue !== null) {
                const formattedRemoteValue = formatIfDate(remoteValue);
                textObj.setText(String(formattedRemoteValue));
              }else{
                textObj.setText('');
              }
              return;
            }
            
          });

        form
          .getFields()
          .filter(field => field.getName()?.includes('.'))
          .forEach(async field => {
            const actual_name = field.getName();
            let fieldName = field.getName();
            let field_stepType;

            if (fieldName?.includes('.')) {
              const lastDotIndex = fieldName.lastIndexOf('.');
              const fieldBase = fieldName.substring(0, lastDotIndex);
              const fieldStepType = fieldName.substring(lastDotIndex + 1);

              fieldName = fieldBase;
              field_stepType = fieldStepType;
            } else {
              fieldName = fieldName;
            }
            const matchedStep = workflowSteps?.find(
              step =>
                step?.master_form_field?.trim().toLowerCase() ===
                fieldName?.trim().toLowerCase(),
            );

            if (!matchedStep) {
              console.warn(
                `Skipping field "${actual_name}" because matchedStep not found`,
              );
              return; // skip to next field
            }

            const stepId = matchedStep ? matchedStep?.workflow_step_id : null;

            const woStep = workOrderWorkflowStep.find(
              step => step?.workflow_step_id === stepId,
            );

            if (!woStep) {
              console.warn(
                `Skipping field "${actual_name}" because woStep not found`,
              );
              return;
            }

            const fieldType = field.constructor.name;

            try {
              if (fieldType === 'PDFTextField') {
                const textField = form.getTextField(actual_name);
                if (textField) {
                  await HandleUpdateFields(
                    textField,
                    woStep,
                    field_stepType,
                    noteSummary,
                    woStep?.work_order_workflow_step_id,
                  );
                } else {
                  console.warn(`Missing text field for ${actual_name}`);
                }
              } else if (fieldType === 'PDFCheckBox') {
                const checkBoxObj = form.getCheckBox(actual_name);
                let stepCompl;
                let matched_choice = [];
                if (field_stepType === 'CheckBox') {
                  stepCompl = String(woStep?.step_complete) === '1';
                } else {
                  const parsedChoiceResult = JSON.parse(woStep?.choice_result);
                  matched_choice = choicesRes?.filter(
                    item =>
                      Number(item.workflow_step_choice_id) ===
                      Number(parsedChoiceResult?.choice_result) &&
                      item?.response?.toLowerCase() ===
                      field_stepType?.toLowerCase(),
                  );
                }
                if (checkBoxObj) {
                  await HandleUpdateCheckBox(
                    checkBoxObj,
                    matched_choice.length > 0 || stepCompl,
                    fieldName,
                  );
                } else {
                  console.warn(`Missing checkbox for ${actual_name}`);
                }
              } else if (fieldType === 'PDFDropdown') {
                const parsedChoiceResult = JSON.parse(woStep?.choice_result);
                const dropdown = form.getDropdown(actual_name);
                const matched_choice = choicesRes?.filter(
                  item =>
                    Number(item.workflow_step_choice_id) ===
                    Number(parsedChoiceResult?.choice_result),
                );
                if (
                  dropdown &&
                  matched_choice?.length > 0 &&
                  matched_choice[0].response
                ) {
                  await Handledropdown(dropdown, matched_choice[0].response);
                } else {
                  console.warn(`Missing dropdown for ${actual_name}`);
                }
              }

              if (typeof field.getAcroField === 'function') {
                const acroField = field.getAcroField();
                if (acroField && typeof acroField.setFlag === 'function') {
                  acroField.setFlag('ReadOnly', false);
                } else {
                  console.warn(
                    `AcroField missing or invalid for field ${field.getName()}`,
                  );
                }
              } else {
                console.warn(
                  `field.getAcroField() is not a function for field ${field.getName()}`,
                );
              }
            } catch (error) {
              // Handle field errors if needed
            }
          });

        const updatedPdfBytes = await existingPdfDoc.save({
          useObjectStreams: false,
          defaultUpdateAppearances: true,
        });

        const updatedPdfBase64 =
          Buffer.from(updatedPdfBytes).toString('base64');
        pdfContent = updatedPdfBase64;
        await RNFetchBlob.fs.writeFile(newFilePath, updatedPdfBase64, 'base64');
        SubNavigation({
          to: PDFCOMVIEW,
          /////////////////////////////
          navigation: navigation,
          params: {
            fileName: mappings?.name,
            filePath: newFilePath,
            // pdfMappingFields: pdfMappingFields,
            // mappingPdf: mappings.pdf,
            ////////////////
            workorder: workorderId,
            replaceWorkflowStep: replaceWorkflowStep,
            it: it,
            workflow_step_id: step,
            workorder_workflow: workorder_workflow_id,
            workflow_id: workflow_id,
            item: selectedstep,
          },
        });
      }
      // return true;
      mappingsFields.push({
        workflows: workflowStepDetails,
        name: newFileName,
        path: newFilePath,
        pdf: pdfContent,
        // field_values: pdfMappingFields,
      });
      return {success: true, data: mappingsFields};
    } catch (error) {
      // return false;
      return {success: false, data: {}, reason: error.message};
    }
  }