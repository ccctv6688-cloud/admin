import type { BasicUserInfo } from '@vben-core/typings';

interface UserPermissionItem {
  action: string;
  id: number;
  module: string;
  name: string;
}

interface UserPermissionModule {
  module: string;
  permissions: UserPermissionItem[];
}

/** 用户信息 */
interface UserInfo extends BasicUserInfo {
  /**
   * 用户描述
   */
  desc: string;
  /**
   * 首页地址
   */
  homePath?: string;

  /**
   * accessToken
   */
  token: string;

  /**
   * 当前用户拥有的权限
   */
  permissions?: string[] | UserPermissionModule[];
}

export type { UserInfo, UserPermissionItem, UserPermissionModule };
