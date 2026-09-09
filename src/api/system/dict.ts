import type { Recordable } from '@vben/types';

import { requestClient } from '#/api/request';

export namespace SystemDictApi {
  export type DictStatus = 0 | 1;

  /** 字典类型，例如：用户状态、菜单类型、日志动作。 */
  export interface DictType {
    code: string;
    createTime?: string;
    id: number | string;
    name: string;
    remark?: string;
    status: DictStatus;
    updateTime?: string;
  }

  /** 字典数据项，例如：启用=1、禁用=0。 */
  export interface DictItem {
    color?: string;
    createTime?: string;
    dictCode: string;
    dictId?: number | string;
    id: number | string;
    label: string;
    remark?: string;
    sort?: number;
    status: DictStatus;
    updateTime?: string;
    value: string;
  }

  export interface DictTypeListResult {
    items: DictType[];
    total: number;
  }

  export interface DictItemListResult {
    items: DictItem[];
    total: number;
  }

  export interface DictOption {
    color?: string;
    label: string;
    value: string;
  }

  export type DictTypeForm = Omit<DictType, 'createTime' | 'id' | 'updateTime'>;
  export type DictTypeUpdateForm = Partial<DictTypeForm>;
  export type DictItemForm = Omit<DictItem, 'createTime' | 'id' | 'updateTime'>;
  export type DictItemUpdateForm = Partial<DictItemForm>;
}

async function getDictTypeList(params: Recordable<any>) {
  return requestClient.get<SystemDictApi.DictTypeListResult>(
    '/system/dict/list',
    { params },
  );
}

async function createDictType(data: SystemDictApi.DictTypeForm) {
  return requestClient.post<SystemDictApi.DictType>('/system/dict', data);
}

async function updateDictType(
  id: number | string,
  data: SystemDictApi.DictTypeUpdateForm,
) {
  return requestClient.put<SystemDictApi.DictType>(`/system/dict/${id}`, data);
}

async function deleteDictType(id: number | string) {
  return requestClient.delete<{ id: number | string }>(`/system/dict/${id}`);
}

async function getDictItemList(params: Recordable<any>) {
  return requestClient.get<SystemDictApi.DictItemListResult>(
    '/system/dict/item/list',
    { params },
  );
}

async function createDictItem(data: SystemDictApi.DictItemForm) {
  return requestClient.post<SystemDictApi.DictItem>('/system/dict/item', data);
}

async function updateDictItem(
  id: number | string,
  data: SystemDictApi.DictItemUpdateForm,
) {
  return requestClient.put<SystemDictApi.DictItem>(
    `/system/dict/item/${id}`,
    data,
  );
}

async function deleteDictItem(id: number | string) {
  return requestClient.delete<{ id: number | string }>(
    `/system/dict/item/${id}`,
  );
}

async function getDictOptions(dictCode: string) {
  return requestClient.get<SystemDictApi.DictOption[]>(
    `/system/dict/options/${encodeURIComponent(dictCode)}`,
  );
}

export {
  createDictItem,
  createDictType,
  deleteDictItem,
  deleteDictType,
  getDictItemList,
  getDictOptions,
  getDictTypeList,
  updateDictItem,
  updateDictType,
};
