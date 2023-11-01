export const checkStepRules = (stepRules, stepRequest) => {
  const keysToMatch = [
    'work_order_step_id',
    'workflow_id',
    'work_order_workflow_id',
  ];
  // Check if all the specified keys in stepRules match with stepRequest
  const isMatch = keysToMatch.every(key => stepRules[key] === stepRequest[key]);
  const additionalProps = ['allowNote', 'allowAttachment', 'allowCustomerView'];
  const mismatchedProps = additionalProps.filter(
    prop => stepRules[prop] !== stepRequest[prop],
  );

  const response = {};
  // If there are mismatched additional properties, set transaction to false and store the reason
  if (mismatchedProps.length > 0) {
    response.transaction = false;
    response.reason = mismatchedProps.join(', ');
  } else {
    // Set the transaction state to true if all keys match
    response.transaction =
      isMatch &&
      stepRules.allowNote === stepRequest.allowNote &&
      stepRules.allowAttachment === stepRequest.allowAttachment &&
      stepRules.allowCustomerView === stepRequest.allowCustomerView;
    response.reason = response.transaction
      ? 'N/A'
      : 'Mismatched keys or properties';
  }
  return response;
};
