import {
  DEV_NINEPACK_URL,
  CONTENT_TYPE,
  ACCEPT,
  APIMETHODS,
  TOKEN,
} from '../utils/constants';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import RNFetchBlob from 'rn-fetch-blob';
import {
  insertTransactionFun,
  UpdateTransactionFun,
} from '../sqlDatabase/LocalDbComponents/CommonTransaction';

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
  } catch (error) {}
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
        DEV_NINEPACK_URL + '/workorder_workflow/update/steps',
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
        return resJson;
      });
    return res;
  } catch (error) {}
};
export const InsertWorkorderWorkFlow = async inpObj => {
  try {
    const requestUrl = DEV_NINEPACK_URL + '/workorder_workflow/AddWoWorkflow';

    await insertTransactionFun(
      'work_order_workflow',
      'add',
      0,
      false,
      inpObj?.uuid_id,
      requestUrl,
      JSON.stringify(inpObj),
      inpObj?.isConnected,
    );

    const token = await getUserFromStorageAsync(TOKEN);

    if (inpObj?.isConnected === true) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },
          JSON.stringify(inpObj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await UpdateTransactionFun(
              resJson?.data != null ? true : false,
              resJson?.data != null && resJson?.data.woworkflowId != null
                ? Number(resJson?.data.woworkflowId)
                : 0, // zero
              inpObj?.uuid_id, // Client-TransactionId
              resJson?.data ? JSON.stringify(resJson?.data) : null,
            );
          }
          return resJson;
        });
      return res;
    } else {
      return {
        success: true,
        data: {woworkflowId: inpObj?.uuid_id},
        reason: '',
      };
    }
  } catch (error) {}
};

export const InsertWorkorderstep = async inpObj => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const requestUrl =
      DEV_NINEPACK_URL + '/workorder_workflow/AddWoWorkflowSteps';
    await insertTransactionFun(
      'work_order_workflow_steps',
      'add',
      0,
      false,
      inpObj?.uuid_id,
      requestUrl,
      JSON.stringify(inpObj),
      inpObj?.isConnected,
    );
    if (inpObj?.isConnected === true) {
      const res = await RNFetchBlob.config({
        trusty: true,
      })
        .fetch(
          APIMETHODS.POST,
          requestUrl,
          {
            'Content-Type': CONTENT_TYPE,
            Accept: ACCEPT,
            Authorization: `Bearer ${token}`,
          },
          JSON.stringify(inpObj),
        )
        .then(resp => resp.json())
        .then(async resJson => {
          if (resJson.success) {
            await UpdateTransactionFun(
              resJson?.data != null ? true : false,
              resJson?.data != null && resJson?.data.woworkflowstepId != null
                ? Number(resJson?.data.woworkflowstepId)
                : 0, // zero
              inpObj?.uuid_id, // Client-TransactionId
              resJson?.data ? JSON.stringify(resJson?.data) : null,
            );
          }
          return resJson;
        });
      return res;
    } else {
      return {
        success: true,
        data: {woworkflowstepId: inpObj?.uuid_id},
        reason: '',
      };
    }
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
        return resJson;
      });
    return res;
  } catch (error) {}
};

export const getEquipmentWorkFlows = async equipmentId => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/workorder_workflow/equipment/${equipmentId}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {
    throw error;
  }
};

export const getEquipmentLibrary = async equipmentId => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL + `/attachment/library/equipment/${equipmentId}`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {
    throw error;
  }
};

export const workflowUpDateStep = async (woWorkflowid, wostepId, type) => {
  try {
    const token = await getUserFromStorageAsync(TOKEN);
    const res = await RNFetchBlob.config({
      trusty: true,
    })
      .fetch(
        APIMETHODS.GET,
        DEV_NINEPACK_URL +
          `/workorder_workflow/upDateStep/${woWorkflowid}/${wostepId}/${
            type ? type : 0
          }`,
        {
          'Content-Type': CONTENT_TYPE,
          Accept: ACCEPT,
          Authorization: `Bearer ${token}`,
        },
      )
      .then(resp => resp.json())
      .then(resJson => {
        return resJson;
      });
    return res;
  } catch (error) {}
};
