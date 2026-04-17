import React, { createContext, useCallback, useContext, useState } from 'react';
import LunchUpdateModal from '../screens/workflow/WorkFlowModals/LunchUpdateModal';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';
import { getCurrentStartedTimesheetWoAndAssignment } from '../services/StatusChangeService';
import { fetchDetails } from '../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { SubNavigation } from '../navigation/SubNavigation';
import { TOP_TABS_NAVIGATION } from '../utils/constants';
import Strings from '../utils/Strings';

const TimesheetGuardContext = createContext(null);


export const TimesheetGuardProvider = ({
  assignmentId,
  workOrderId,
  interfaceNumber,
  navigation,
  children,
}) => {

  const [lunchUpdate, setLunchUpdate] = useState(false);
  const [prevAssignment, setPrevAssignment] = useState({});
  const { subscribedPackages } = UseAppContext();

  const checkStartedTimesheetOrShowModal = useCallback(async () => {
    const latestStartedTimesheet = await getCurrentStartedTimesheetWoAndAssignment(
      assignmentId,
      workOrderId,
    );
    if (latestStartedTimesheet?.work_order_id && latestStartedTimesheet?.assignment_id) {
      if (latestStartedTimesheet.assignment_id != assignmentId) {
        setLunchUpdate(true);
        setPrevAssignment({
          work_order_id: latestStartedTimesheet.work_order_id,
          assignment_id: latestStartedTimesheet.assignment_id,
          interfaceNumber: latestStartedTimesheet.interface_number,
          customerId: latestStartedTimesheet.customer_id,
          currentWoId: workOrderId,
        });
        return { blocked: true };
      }
    }
    return { blocked: false };
  }, [assignmentId, workOrderId]);

  const runWithTimesheetGuard = useCallback(
    action => async (...args) => {
      try {
        if (subscribedPackages?.hasVisualTechLabor) {
          const { blocked } = await checkStartedTimesheetOrShowModal();
          if (blocked) return;
        }
        await action?.(...args);
      } catch (e) {
        console.error('Timesheet guard error', e);
      }
    },
    [subscribedPackages, checkStartedTimesheetOrShowModal],
  );

  const handleLunchStatusPush = useCallback(
    async prevAssign => {
      try {
        const navWoData = await fetchDetails(
          prevAssign?.work_order_id,
          prevAssign?.customerId,
          interfaceNumber,
          prevAssign?.status || '',
          prevAssign?.assignment_id,
          prevAssign?.reference_type,
        );
        SubNavigation({
          to: TOP_TABS_NAVIGATION,
          params: {
            sono: navWoData?.id,
            interfacenumber: navWoData?.interfacenumber,
            custNo: prevAssign?.customerId,
            customerName: navWoData?.Customer?.name,
            customerDesc: navWoData?.Customer?.description || '',
            cookies: '',
            attachment: navWoData?.attachments,
            woObject: navWoData,
            woName: navWoData?.name || '',
            screen: Strings.DETAILS,
            assignmentId: navWoData?.assignmentId,
          },
          navigation,
        });
      } catch (error) {
        console.error('Error navigating to previous assignment:', error);
      } finally {
        setLunchUpdate(false);
        setPrevAssignment({});
      }
    },
    [interfaceNumber, navigation],
  );

  return (
    <TimesheetGuardContext.Provider value={{ runWithTimesheetGuard }}>
      {children}
      {lunchUpdate && (
        <LunchUpdateModal
          modalVisible={lunchUpdate}
          handleModal={() => setLunchUpdate(false)}
          title="Work Order in Progress"
          actions={[{ key: 'NAVIGATE', label: 'Navigate to' }]}
          onSelectStatus={handleLunchStatusPush}
          isPrevAssignment={prevAssignment}
        />
      )}
    </TimesheetGuardContext.Provider>
  );
};

export const useTimesheetGuard = () => {
  const ctx = useContext(TimesheetGuardContext);
  if (!ctx) {
    throw new Error('useTimesheetGuard must be used inside TimesheetGuardProvider');
  }
  return ctx;
};
