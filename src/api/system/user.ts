import type { Recordable } from '@vben/types';

import { requestClient } from '#/api/request';

export namespace SystemUserApi {
  export type UserStatus = 0 | 1;

  export interface SystemUser {
    avatar?: string;
    createTime?: string;
    email?: string;
    homePath?: string;
    id: number | string;
    lastLoginAt?: null | string;
    nickname?: string;
    phone?: string;
    remark?: string;
    roleCodes?: string[];
    roleIds: number[];
    roleNames?: string[];
    roles: number[];
    status: UserStatus;
    username: string;
  }

  export interface UserListResult {
    items: SystemUser[];
    total: number;
  }

  export interface UserForm {
    avatar?: string;
    email?: string;
    homePath?: string;
    nickname?: string;
    password?: string;
    phone?: string;
    remark?: string;
    roleIds?: Array<number | string>;
    roles?: Array<number | string>;
    status?: UserStatus;
    username?: string;
  }

  export interface UserRolesResult {
    roleCodes: string[];
    roleIds: number[];
    roleNames: string[];
    roles: number[];
    userId: number;
  }
}

/**
 * 获取用户列表数据
 */
async function getUserList(params: Recordable<any>) {
  return requestClient.get<SystemUserApi.UserListResult>('/system/user/list', {
    params,
  });
}

/**
 * 创建用户
 */
async function createUser(data: SystemUserApi.UserForm) {
  return requestClient.post<SystemUserApi.SystemUser>('/system/user', data);
}

/**
 * 更新用户
 */
async function updateUser(id: number | string, data: SystemUserApi.UserForm) {
  return requestClient.put<SystemUserApi.SystemUser>(
    `/system/user/${id}`,
    data,
  );
}

/**
 * 删除用户
 */
async function deleteUser(id: number | string) {
  return requestClient.delete<{ id: number }>(`/system/user/${id}`);
}

/**
 * 获取用户角色
 */
async function getUserRoles(id: number | string) {
  return requestClient.get<SystemUserApi.UserRolesResult>(
    `/system/user/${id}/roles`,
  );
}

/**
 * 保存用户角色
 */
async function updateUserRoles(
  id: number | string,
  data: Pick<SystemUserApi.UserForm, 'roleIds' | 'roles'>,
) {
  return requestClient.put<SystemUserApi.UserRolesResult>(
    `/system/user/${id}/roles`,
    data,
  );
}

export {
  createUser,
  deleteUser,
  getUserList,
  getUserRoles,
  updateUser,
  updateUserRoles,
};
