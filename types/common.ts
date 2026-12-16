export interface CommonKeyOption {
  public_id: string;
  code: string;
  nome: string;
  bloco: string | null;
  andar: string | null;
  block_public_id: string | null;
  block_has_floors?: boolean | null;
  floor_public_id: string | null;
}

export interface CommonLocationOption {
  public_id: string;
  nome: string;
  has_floors?: boolean | null;
}

export interface CommonFloorsParams {
  block_public_id?: string;
}

export interface BlockFloorAssignmentPayload {
  block_public_id: string;
  floor_public_ids: string[];
}

export interface CommonDepartmentOption {
  public_id: string;
  nome: string;
  has_subdepartments?: boolean | null;
}

export interface CommonSubdepartmentOption {
  public_id: string;
  nome: string;
  department_public_id?: string | null;
}

export interface CommonSubdepartmentsParams {
  department_public_id?: string;
}

export interface CommonStatusOption {
  public_id: string;
  code?: string | null;
  name: string;
  color?: string | null;
}

export interface CommonUserOption {
  public_id: string;
  registration_number: string;
  nome: string;
  document_number: string | null;
  user_type: string | null;
  department_name: string | null;
  job_name: string | null;
}

export interface CommonUsersParams {
  search?: string;
  user_type?: string;
}

export interface CommonJobOption {
  public_id: string;
  name: string;
}

export interface CommonJobsParams {
  search?: string;
}