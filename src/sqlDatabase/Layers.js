function layersFunction(responseData) {
  console.log(responseData, 'line29');

  const wolistlayer = {
    id: responseData.wrk_ord_nbr || responseData.id,
    description: responseData.comment || responseData.description,
    request_date: responseData.date_enter || responseData.request_date,
    //    problem_code: ,
    status: responseData.wrk_status || responseData.status,
    // branch: string,
    equipment_count: '0' || responseData.equipment_count,
    library_count: '0' || responseData.library_count,
    workflow_count: '0' || responseData.workflow_count,

    Customer: {
      id: responseData.customer_id || responseData.Customer.id,
      name: responseData.customer_name || responseData.Customer.name,
      phone: responseData.telephone || responseData.Customer.phone,
      //   email: responseData.email || responseData.Customer.email,
      //   longitude: responseData.longitude || responseData.Customer.longitude,
      //   latitude: responseData.latitude || responseData.Customer.latitude,
      //   address: {
      //     street_1:
      //       responseData.address || responseData.Customer.address.street_1,
      //     street_2:
      //       responseData.address2 || responseData.Customer.address.street_2,
      //     city: responseData.city || responseData.Customer.address.city,
      //     state: responseData.state || responseData.Customer.address.state,
      //     zip: responseData.zip || responseData.Customer.address.zip,
      //   },
    },
    tags: [
      {
        id: responseData.tag_id || responseData.id,
        name: responseData.tag_data || responseData.name,
        color: responseData.color || responseData.tags.color,
      },
    ],
    attachments: [
      {
        id: responseData.attach_id || responseData.id,
        attachment_type:
          responseData.attachment_type || responseData.attachment_type,
        file_type: responseData.file_type || responseData.file_type,
        customer_id: responseData.customer_id || responseData.customer_id,
        company_id: responseData.company_id || responseData.company_id,
        workorder_id: responseData.workorder_id || responseData.workorder_id,
        equipment_id: responseData.equipment_id || responseData.equipment_id,
        woworkflowid: responseData.woworkflowid || responseData.woworkflowid,
        wostepid: responseData.wostepid || responseData.wostepid,
        technician_id: responseData.technician_id || responseData.technician_id,
        attachment_name:
          responseData.attachment_name || responseData.attachment_name,
        thumbnail: responseData.path_url || responseData.thumbnail,
        thumbnail_name: responseData.thumbnail || responseData.thumbnail_name,
      },
    ],
  };

  return wolistlayer;
}

export default layersFunction;
