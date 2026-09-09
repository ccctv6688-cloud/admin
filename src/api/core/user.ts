import type { UserInfo, UserPermissionModule } from '@vben/types';

import { requestClient } from '#/api/request';

export namespace CoreUserApi {
  /** 当前用户个人中心资料。 */
  export interface UserProfile {
    avatar?: string;
    createTime?: string;
    email?: string;
    homePath?: string;
    id: number | string;
    lastLoginAt?: string;
    nickname?: string;
    phone?: string;
    remark?: string;
    roleNames?: string[];
    roles?: string[];
    status?: 0 | 1;
    updateTime?: string;
    userId: string;
    username: string;
  }

  /** 当前用户个人资料编辑表单。 */
  export interface UserProfileForm {
    avatar?: string;
    email?: string;
    homePath?: string;
    nickname?: string;
    phone?: string;
    remark?: string;
  }

  /** 当前用户修改密码表单。 */
  export interface UserPasswordForm {
    confirmPassword: string;
    newPassword: string;
    oldPassword: string;
  }

  /** 当前用户头像上传结果。 */
  export interface UserAvatar {
    avatar: string;
    url: string;
  }
}

function normalizeAccessCodes(permissions?: string[] | UserPermissionModule[]) {
  if (!permissions?.length) {
    return [];
  }

  if (permissions.every((item) => typeof item === 'string')) {
    return [...new Set(permissions.filter(Boolean))];
  }

  const codes = permissions.flatMap((item) => {
    return item.permissions.map((permission) => permission.name);
  });

  return [...new Set(codes.filter(Boolean))];
}

/**
 * 获取用户信息
 */
export async function getUserInfoApi() {
  return requestClient.get<UserInfo>('/user/info');
}

/**
 * 获取个人中心资料
 */
export async function getUserProfileApi() {
  return requestClient.get<CoreUserApi.UserProfile>('/user/profile');
}

/**
 * 修改个人中心资料
 */
export async function updateUserProfileApi(data: CoreUserApi.UserProfileForm) {
  return requestClient.put<CoreUserApi.UserProfile>('/user/profile', data);
}

/**
 * 修改当前用户密码
 */
export async function updateUserPasswordApi(
  data: CoreUserApi.UserPasswordForm,
) {
  return requestClient.put('/user/password', data);
}

/**
 * 上传当前用户头像
 */
export async function uploadUserAvatarApi(file: File) {
  return requestClient.upload<CoreUserApi.UserAvatar>('/user/avatar', { file });
}

export { normalizeAccessCodes };
