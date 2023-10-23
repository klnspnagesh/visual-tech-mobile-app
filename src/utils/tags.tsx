import { WorkOrderscriptList } from '../utils/wolistscript.json';


// Define the Workorder and Attachments interfaces
export interface Workorder {
  id: string;
  description: string;
  request_date: string;
  problem_code: string;
  status: string;
  branch: string;
  equipment_count: number;
  library_count: number;
  workflow_count: number;
  Customer: {
    id: number;
    name: string;
    phone: string;
    email: string;
    longitude: string;
    latitude: string;
    address: {
      street_1: string;
      street_2: string;
      city: string;
      state: string;
      zip: string;
    };
  };
  attachments: Attachments[];
  tags: WoTags[];
}

export interface Attachments {
  id: number;
  attachment_type: string;
  file_type: string;
  customer_id: number;
  company_id: number;
  workorder_id: number;
  equipment_id: number;
  // workorder_workflowid: any;
  // workorder_stepid: any;
  woworkflowid:number;
  wostepid:number;
  // workorder_workflowid:number;
  // workorder_stepid:number;
  technician_id: number;
  attachment_name: string;
  thumbnail: any;
  thumbnail_name: string;
}

export interface WoTags {
  id: number,
  name: string,
  color: string
}

// Assign the data from the JSON files to the variables
export const workorder: Workorder[] = WorkOrderscriptList;
// export const attachments: Attachments[] = ;
