import type { UserInfo, UserPermissionModule } from '@vben/types';

import { requestClient } from '#/api/request';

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

export { normalizeAccessCodes };
