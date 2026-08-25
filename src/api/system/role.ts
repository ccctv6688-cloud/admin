import type { Recordable } from '@vben/types';

import { requestClient } from '#/api/request';

export namespace SystemRoleApi {
  export type RoleStatus = 0 | 1;

  export interface SystemRole {
    id: number | string;
    code: string;
    name: string;
    permissions: number[];
    remark?: string;
    status: RoleStatus;
    createTime?: string;
  }

  export interface RoleListResult {
    items: SystemRole[];
    total: number;
  }

  export type RoleForm = Omit<SystemRole, 'createTime' | 'id'>;
  export type RoleUpdateForm = Partial<RoleForm>;
}

async function getRoleList(params: Recordable<any>) {
  return requestClient.get<SystemRoleApi.RoleListResult>('/system/role/list', {
    params,
  });
}

async function exportRoleList(params: Recordable<any>) {
  return requestClient.download<Blob>('/system/role/export', { params });
}

async function createRole(data: SystemRoleApi.RoleForm) {
  return requestClient.post<SystemRoleApi.SystemRole>('/system/role', data);
}

async function updateRole(
  id: number | string,
  data: SystemRoleApi.RoleUpdateForm,
) {
  return requestClient.put<SystemRoleApi.SystemRole>(
    `/system/role/${id}`,
    data,
  );
}

async function deleteRole(id: number | string) {
  return requestClient.delete<{ id: number }>(`/system/role/${id}`);
}

export { createRole, deleteRole, exportRoleList, getRoleList, updateRole };
