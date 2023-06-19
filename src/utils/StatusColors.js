import Colors from './Colors';
import {Status} from './constants';

export function getStatusColor(jobStatus) {
  if (jobStatus === Status.TO_DO) {
    return Colors.blue7;
  } else if (jobStatus === Status.COMPLETED) {
    return Colors.cmptdStatustxt;
  } else if (jobStatus === Status.HOLD) {
    return Colors.red2;
  } else {
    return Colors.inprgsStatustxt;
  }
}
