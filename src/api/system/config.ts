import type { Recordable } from '@vben/types';

import { requestClient } from '#/api/request';

export namespace SystemConfigApi {
  export type ConfigStatus = 0 | 1;
  export type ConfigType = 'boolean' | 'json' | 'number' | 'string';

  /** 系统运行时参数配置，例如登录安全、Token 有效期、上传限制。 */
  export interface SystemConfig {
    createTime?: string;
    group: string;
    id: number | string;
    key: string;
    name: string;
    remark?: string;
    status: ConfigStatus;
    type: ConfigType;
    updateTime?: string;
    value: string;
  }

  export interface ConfigListResult {
    items: SystemConfig[];
    total: number;
  }

  export interface ConfigValue {
    type: ConfigType;
    value: string;
  }

  export type ConfigForm = Omit<
    SystemConfig,
    'createTime' | 'id' | 'updateTime'
  >;
  export type ConfigUpdateForm = Partial<ConfigForm>;
}

async function getConfigList(params: Recordable<any>) {
  return requestClient.get<SystemConfigApi.ConfigListResult>(
    '/system/config/list',
    { params },
  );
}

async function createConfig(data: SystemConfigApi.ConfigForm) {
  return requestClient.post<SystemConfigApi.SystemConfig>(
    '/system/config',
    data,
  );
}

async function updateConfig(
  id: number | string,
  data: SystemConfigApi.ConfigUpdateForm,
) {
  return requestClient.put<SystemConfigApi.SystemConfig>(
    `/system/config/${id}`,
    data,
  );
}

async function deleteConfig(id: number | string) {
  return requestClient.delete<{ id: number | string }>(`/system/config/${id}`);
}

async function getConfigValue(key: string) {
  return requestClient.get<SystemConfigApi.ConfigValue>(
    `/system/config/value/${encodeURIComponent(key)}`,
  );
}

async function getPublicConfig() {
  return requestClient.get<Recordable<any>>('/system/config/public');
}

export {
  createConfig,
  deleteConfig,
  getConfigList,
  getConfigValue,
  getPublicConfig,
  updateConfig,
};
