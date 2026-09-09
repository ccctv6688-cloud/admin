import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeTableGridColumns } from '#/adapter/vxe-table';
import type { SystemDictApi } from '#/api/system/dict';

import { useAccess } from '@vben/access';

import { $t } from '#/locales';

function getStatusOptions() {
  return [
    { color: 'success', label: $t('common.enabled'), value: 1 },
    { color: 'error', label: $t('common.disabled'), value: 0 },
  ];
}

function getColorOptions() {
  return [
    {
      color: 'default',
      label: $t('system.dict.colorDefault'),
      value: 'default',
    },
    {
      color: 'success',
      label: $t('system.dict.colorSuccess'),
      value: 'success',
    },
    {
      color: 'processing',
      label: $t('system.dict.colorProcessing'),
      value: 'processing',
    },
    {
      color: 'warning',
      label: $t('system.dict.colorWarning'),
      value: 'warning',
    },
    { color: 'error', label: $t('system.dict.colorError'), value: 'error' },
    { color: 'blue', label: 'blue', value: 'blue' },
    { color: 'green', label: 'green', value: 'green' },
    { color: 'red', label: 'red', value: 'red' },
    { color: 'purple', label: 'purple', value: 'purple' },
  ];
}

export function useDictTypeFormSchema(): VbenFormSchema<SystemDictApi.DictTypeForm>[] {
  return [
    {
      component: 'Input',
      fieldName: 'name',
      label: $t('system.dict.typeName'),
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: 'sys_user_status',
      },
      fieldName: 'code',
      label: $t('system.dict.typeCode'),
      rules: 'required',
    },
    {
      component: 'RadioGroup',
      componentProps: {
        buttonStyle: 'solid',
        options: getStatusOptions(),
        optionType: 'button',
      },
      defaultValue: 1,
      fieldName: 'status',
      label: $t('system.dict.status'),
    },
    {
      component: 'Textarea',
      fieldName: 'remark',
      label: $t('system.dict.remark'),
    },
  ];
}

export function useDictItemFormSchema(): VbenFormSchema<SystemDictApi.DictItemForm>[] {
  return [
    {
      component: 'Input',
      fieldName: 'label',
      label: $t('system.dict.itemLabel'),
      rules: 'required',
    },
    {
      component: 'Input',
      fieldName: 'value',
      label: $t('system.dict.itemValue'),
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getColorOptions(),
      },
      fieldName: 'color',
      label: $t('system.dict.color'),
    },
    {
      component: 'InputNumber',
      componentProps: {
        min: 0,
        precision: 0,
      },
      defaultValue: 0,
      fieldName: 'sort',
      label: $t('system.dict.sort'),
    },
    {
      component: 'RadioGroup',
      componentProps: {
        buttonStyle: 'solid',
        options: getStatusOptions(),
        optionType: 'button',
      },
      defaultValue: 1,
      fieldName: 'status',
      label: $t('system.dict.status'),
    },
    {
      component: 'Textarea',
      fieldName: 'remark',
      label: $t('system.dict.remark'),
    },
  ];
}

export function useDictTypeGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'name',
      label: $t('system.dict.typeName'),
    },
    {
      component: 'Input',
      fieldName: 'code',
      label: $t('system.dict.typeCode'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getStatusOptions(),
      },
      fieldName: 'status',
      label: $t('system.dict.status'),
    },
  ];
}

export function useDictItemGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'label',
      label: $t('system.dict.itemLabel'),
    },
    {
      component: 'Input',
      fieldName: 'value',
      label: $t('system.dict.itemValue'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getStatusOptions(),
      },
      fieldName: 'status',
      label: $t('system.dict.status'),
    },
  ];
}

export function useDictTypeColumns<T = SystemDictApi.DictType>(
  onActionClick: OnActionClickFn<T>,
  onStatusChange?: (newStatus: any, row: T) => PromiseLike<boolean | undefined>,
): VxeTableGridColumns<T> {
  const { hasAccessByCodes } = useAccess();

  return [
    {
      field: 'name',
      fixed: 'left',
      title: $t('system.dict.typeName'),
      width: 140,
    },
    {
      field: 'code',
      title: $t('system.dict.typeCode'),
      width: 180,
    },
    {
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: onStatusChange ? 'CellSwitch' : 'CellTag',
        options: getStatusOptions(),
      },
      field: 'status',
      title: $t('system.dict.status'),
      width: 100,
    },
    {
      field: 'remark',
      minWidth: 160,
      title: $t('system.dict.remark'),
    },
    {
      field: 'createTime',
      title: $t('system.dict.createTime'),
      width: 170,
    },
    {
      align: 'center',
      cellRender: {
        attrs: {
          hasPermission: hasAccessByCodes,
          nameField: 'name',
          onClick: onActionClick,
        },
        name: 'CellOperation',
        options: [
          {
            auth: 'READ_SYSTEM_DICT',
            code: 'items',
            text: $t('system.dict.items'),
          },
          {
            auth: 'UPDATE_SYSTEM_DICT',
            code: 'edit',
            text: $t('common.edit'),
          },
          {
            auth: 'DELETE_SYSTEM_DICT',
            code: 'delete',
            danger: true,
            text: $t('common.delete'),
          },
        ],
      },
      field: 'operation',
      fixed: 'right',
      title: $t('system.dict.operation'),
      width: 170,
    },
  ];
}

export function useDictItemColumns<T = SystemDictApi.DictItem>(
  onActionClick: OnActionClickFn<T>,
  onStatusChange?: (newStatus: any, row: T) => PromiseLike<boolean | undefined>,
): VxeTableGridColumns<T> {
  const { hasAccessByCodes } = useAccess();

  return [
    {
      field: 'label',
      fixed: 'left',
      title: $t('system.dict.itemLabel'),
      width: 140,
    },
    {
      field: 'value',
      title: $t('system.dict.itemValue'),
      width: 140,
    },
    {
      cellRender: {
        name: 'CellTag',
        options: getColorOptions(),
      },
      field: 'color',
      title: $t('system.dict.color'),
      width: 110,
    },
    {
      field: 'sort',
      title: $t('system.dict.sort'),
      width: 90,
    },
    {
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: onStatusChange ? 'CellSwitch' : 'CellTag',
        options: getStatusOptions(),
      },
      field: 'status',
      title: $t('system.dict.status'),
      width: 100,
    },
    {
      field: 'remark',
      minWidth: 160,
      title: $t('system.dict.remark'),
    },
    {
      field: 'createTime',
      title: $t('system.dict.createTime'),
      width: 170,
    },
    {
      align: 'center',
      cellRender: {
        attrs: {
          hasPermission: hasAccessByCodes,
          nameField: 'label',
          onClick: onActionClick,
        },
        name: 'CellOperation',
        options: [
          {
            auth: 'UPDATE_SYSTEM_DICT',
            code: 'edit',
            text: $t('common.edit'),
          },
          {
            auth: 'DELETE_SYSTEM_DICT',
            code: 'delete',
            danger: true,
            text: $t('common.delete'),
          },
        ],
      },
      field: 'operation',
      fixed: 'right',
      title: $t('system.dict.operation'),
      width: 130,
    },
  ];
}
