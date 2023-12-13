import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import RNFetchBlob from 'rn-fetch-blob';

// export const getWorkFlowsAsync = async sono => {
//   try {
//     const token = await getUserFromStorageAsync(TOKEN);

//     const headers = {
//        'Content-Type': CONTENT_TYPE,
//       Accept: ACCEPT,
//       Authorization: `Bearer ${token}`,
//     };
//     const url = DEV_NINEPACK_URL + `/workorder_workflow/workorder/${sono}`;

//     const response = await fetch(url, {
//       method: APIMETHODS.GET,
//       headers: headers,
//     });
//     console.log(response, 'respo');
//     if (response.success === true) {
//       const resJson = await response.json();
//       console.log(resJson, 'hiii');
//       return resJson;
//     } else {
//       throw new Error('Request failed with status ' + response.status);
//     }
//   } catch (error) {}
// };

export const getWorkFlowsAsync = async sono => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/workorder_workflow/workorder/${sono}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'pppp');
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const PostWorkFlowsAsync = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/workorder_workflow',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const getSpecificWorkFlowsAsync = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/workorder_workflow/workflow';

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {}
};

export const PostAttachMediaAsync = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/attachment',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {
    console.log(error, 'errorvideouploading');
  }
};

export const UpdateWorkorderstep = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/workorder_workflow/workorder_step/update',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'line151');
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const deleteWorkFlowAsync = async (
  workflow_id,
  work_order_workflow_id,
  sono,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url =
      DEV_NINEPACK_URL +
      `/workorder_workflow/workflow/${workflow_id}/workorder_workflow/${work_order_workflow_id}/workorder_id/${sono}`;
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(APIMETHODS.DELETE, url, headers)
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});

    return res;
  } catch (error) {}
};

export const updateWorkFlowAsync = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.PUT,
        DEV_NINEPACK_URL + `/workorder_workflow/update/steps`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      })
      .catch(_err => {});
    return res;
  } catch (error) {}
};

export const getStepsSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/workorder_workflow/stepsSummary';

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {}
};

export const getStepChoiceSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);

    const headers = {
      'Content-Type': CONTENT_TYPE,
      Accept: ACCEPT,
      Authorization: `Bearer ${token}`,
    };
    const url = DEV_NINEPACK_URL + '/workorder_workflow/stepsChoiceSummary';

    const response = await fetch(url, {
      method: APIMETHODS.GET,
      headers: headers,
    });

    if (response.ok) {
      const resJson = await response.json();
      return resJson;
    } else {
      throw new Error('Request failed with status ' + response.status);
    }
  } catch (error) {}
};

export const getwoWorkflowSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + '/workorder_workflow/woWorkflowSummary',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'pppp');
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const getwoWorkflowStepSummary = async () => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + '/workorder_workflow/woWorkflowStepSummary',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'pppp');
        return resJson;
      });
    return res;
  } catch (error) {}
};
export const InsertWorkorderWorkFlow = async inpObj => {
  console.log(inpObj, 'line311');
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/workorder_workflow/AddWoWorkflow',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'line328');
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const InsertWorkorderstep = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.POST,
        DEV_NINEPACK_URL + '/workorder_workflow/AddWoWorkflowSteps',
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
        JSON.stringify(inpObj),
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const getworkFlowsAttachments = async (
  sono,
  workorder_workflow_id,
  work_order_step_id,
) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/workorder_workflow/getAttachmentsByStepID/${sono}/${workorder_workflow_id}/${work_order_step_id}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        console.log(resJson, 'lilne389');
        return resJson;
      });
    return res;
  } catch (error) {}
};

// export const getworkFlowsAttachments = async (
//   sono,
//   workorder_workflow_id,
//   work_order_step_id,
// ) => {
//   try {
//     const token = await getUserFromStorageAsync(TOKEN);
//     const res = await RNFetchBlob.config({
//       trusty: true,
//     })
//       .fetch(
//         APIMETHODS.GET,
//         DEV_NINEPACK_URL +
//           `/workorder_workflow/getAttachmentsByStepID/${sono}/${workorder_workflow_id}/${work_order_step_id}`,
//         {
//           'Content-Type': CONTENT_TYPE,
//           Accept: ACCEPT,
//           Authorization: `Bearer ${token}`,
//         },
//       )
//       .then(resJson => {
//         console.log(resJson, 'getwflowattachline380');
//         return resJson;
//       })
//       .catch(_err => {});
//     return res;
//   } catch (error) {}
// };

// export const getworkFlowsAttachments = async (sono,
//  workorder_workflow_id,
//  work_order_step_id,) => {
//   try {
//     const token = await getUserFromStorageAsync(TOKEN);

//     const headers = {
//       'Content-Type': CONTENT_TYPE,
//       Accept: ACCEPT,
//       Authorization: `Bearer ${token}`,
//     };
//     const url = DEV_NINEPACK_URL + '/attachment?step=0&workflow=0&customer=138&workorder=1798&equipment=0&technician=124&company=1001';

//     const response = await fetch(url, {
//       method: APIMETHODS.GET,
//       headers: headers,
//     });

//     if (response.ok) {
//       const resJson = await response.json();
//       return resJson;
//     } else {
//       throw new Error('Request failed with status ' + response.status);
//     }
//   } catch (error) {}
// };
