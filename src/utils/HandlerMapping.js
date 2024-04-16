export function convertOfflineToOnline(offlineResponse) {
  // Map to hold the conversion of 1 and 0 to true and false respectively
  const conversionMap = {
    1: true,
    0: false,
  };

  return offlineResponse.map(item => {
    // Convert image_required and note_required fields to true/false based on the conversion map
    const updatedSteps = item.Workflows_steps.map(step => ({
      ...step,
      image_required: conversionMap[step.image_required],
      note_required: conversionMap[step.note_required],
    }));

    return {
      ...item,
      Workflows_steps: updatedSteps,
    };
  });
}
