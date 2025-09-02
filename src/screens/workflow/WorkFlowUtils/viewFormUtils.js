import db from "../../../sqlDatabase/SqliteMainDb";
import RNFS from 'react-native-fs';
import {PDFDocument, rgb} from 'pdf-lib';
import { Buffer } from 'buffer';


export const getSignFormMappings = async (
    workFlowId,
    workorder_workflow_id,
    currentAttachments,
    signatureBase64,
    sono) => {

    // 1. Fetch workOrderWorkflowStep
    const workOrderWorkflowStep = await new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                'SELECT * FROM work_order_workflow_step WHERE work_order_id = ? AND work_order_workflow_id = ?',
                [sono ? sono : 0, workorder_workflow_id ? workorder_workflow_id : 0],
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

    // 3. Fetch master_form mappings
    const mappings = await new Promise((resolve, reject) => {
        db.transaction(tx => {
            tx.executeSql(
                'SELECT * FROM master_form where workflow_id=?',
                [workFlowId],
                (_, result) => {
                    if (result.rows.length > 0) {
                        const rows = [];
                        for (let i = 0; i < result.rows.length; i++) {
                            rows.push(result.rows.item(i));
                        }
                        resolve(rows);
                    } else {
                        reject('No mapping found for the provided master_form_id');
                    }
                },
                (tx, error) => {
                    reject(error);
                    return false;
                }
            );
        });
    });

    const matchedWorkflowStep = workflowSteps?.find((step) =>
        step?.choice_attribute?.step_type === 'Complete Form'
    )
    const folderName = 'ninepack';

    const externalDir = RNFS.ExternalDirectoryPath;

    const folderPath = `${externalDir}/${folderName}`;

    const originalFileName = 'original_' + mappings[0].name;

    const originalFilePath = `${folderPath}/${originalFileName}`;

    const newFileName = 'original_' + `${matchedWorkflowStep?.woStepId}_${mappings[0].name}`;

    const newFilePath = `${folderPath}/${newFileName}`;

    const originalExists = await RNFS.exists(originalFilePath);

    if (!originalExists) {
        console.warn(`Original file does not exist: ${originalFilePath}`);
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
            const matchedStep = workflowSteps.find(
                step =>
                    step?.choice_attribute.master_form_field?.trim().toLowerCase() ===
                    fieldName?.trim().toLowerCase(),
            );
            if (matchedStep.choice_attribute.step_type === 'Signature') {
                if (!matchedStep) {
                    console.warn(
                        `Skipping field "${actual_name}" because matchedStep not found`,
                    );
                    return; // skip to next field
                }

                const stepId = matchedStep ? matchedStep?.choice_attribute.workflow_step_id : null;
                const woStep = workOrderWorkflowStep.find(
                    step => step?.workflow_step_id === stepId,
                );

                if (!woStep) {
                    console.warn(
                        `Skipping field "${actual_name}" because woStep not found`,
                    );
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
                            console.warn('Invalid coordinates structure in pdf_mappings:', coords);
                        }
                    } else {
                        // Fallback to extracting coordinates from PDF field
                        const acro = typeof field.getAcroField === 'function' ? field.getAcroField() : field.acroField;
                        if (acro && typeof acro.getWidgets === 'function') {
                            const widgets = acro.getWidgets();
                            if (widgets && widgets.length > 0) {
                                rect = widgets[0].getRectangle && widgets[0].getRectangle();
                                
                            } else {
                                console.warn('No widgets found for PDF field');
                            }
                        } else {
                            console.warn('Could not get AcroField from PDF field');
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
                                    console.warn('Empty signature data for step:', woStep?.work_order_workflow_step_id);
                                    return;
                                }

                                // Convert base64 to buffer
                                const signatureImageBuffer = Buffer.from(signatureBase64, 'base64');

                                // Validate buffer size
                                if (signatureImageBuffer.length === 0) {
                                    console.warn('Invalid signature image buffer for step:', woStep?.work_order_workflow_step_id);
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
                                            x: rect.x + 80,
                                            y: rect.y - 5,
                                            width: drawWidth * 2,
                                            height: drawY * 1.2,
                                            color: rgb(1, 1, 1),
                                        });
                                        page.drawImage(pngImage, {
                                            x: rect.x + 80,
                                            y: rect.y - 5,
                                            width: drawWidth * 2,
                                            height: drawY * 1.2,
                                        });
                                    } else {
                                        console.warn('Invalid coordinates for signature placement:', {
                                            x: rect.x + 4,
                                            y: rect.y,
                                            width: drawWidth,
                                            height: drawHeight * 4,
                                        });
                                    }
                                } else {
                                    console.warn('No pages found in PDF document');
                                }
                            } catch (signatureError) {
                                console.error('Error adding signature to PDF:', signatureError);
                            }
                        } else {
                            //empty
                        }
                    } else {
                        //empty
                    }
                } catch (coordErr) {
                    console.warn('Unable to read coordinates for', actual_name, coordErr?.message || coordErr);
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