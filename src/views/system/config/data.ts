import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeTableGridColumns } from '#/adapter/vxe-table';
import type { SystemConfigApi } from '#/api/system/config';

import { useAccess } from '@vben/access';

import { $t } from '#/locales';

function getStatusOptions() {
  return [
    { color: 'success', label: $t('common.enabled'), value: 1 },
    { color: 'error', label: $t('common.disabled'), value: 0 },
  ];
}

function getGroupOptions() {
  return [
    { label: $t('system.config.groupLogin'), value: 'login' },
    { label: $t('system.config.groupToken'), value: 'token' },
    { label: $t('system.config.groupUpload'), value: 'upload' },
    { label: $t('system.config.groupLog'), value: 'log' },
    { label: $t('system.config.groupAccount'), value: 'account' },
    { label: $t('system.config.groupSystem'), value: 'system' },
  ];
}

function getTypeOptions() {
  return [
    { label: $t('system.config.typeString'), value: 'string' },
    { label: $t('system.config.typeNumber'), value: 'number' },
    { label: $t('system.config.typeBoolean'), value: 'boolean' },
    { label: $t('system.config.typeJson'), value: 'json' },
  ];
}

export function useConfigFormSchema(): VbenFormSchema<SystemConfigApi.ConfigForm>[] {
  return [
    {
      component: 'Input',
      fieldName: 'name',
      label: $t('system.config.name'),
      rules: 'required',
    },
    {
      component: 'Input',
      componentProps: {
        placeholder: 'login.captcha_enabled',
      },
      fieldName: 'key',
      label: $t('system.config.key'),
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        options: getGroupOptions(),
      },
      fieldName: 'group',
      label: $t('system.config.group'),
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: {
        options: getTypeOptions(),
      },
      defaultValue: 'string',
      fieldName: 'type',
      label: $t('system.config.type'),
      rules: 'required',
    },
    {
      component: 'Textarea',
      componentProps: {
        autoSize: { maxRows: 8, minRows: 3 },
      },
      fieldName: 'value',
      label: $t('system.config.value'),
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
      label: $t('system.config.status'),
    },
    {
      component: 'Textarea',
      fieldName: 'remark',
      label: $t('system.config.remark'),
    },
  ];
}

export function useConfigGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'name',
      label: $t('system.config.name'),
    },
    {
      component: 'Input',
      fieldName: 'key',
      label: $t('system.config.key'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getGroupOptions(),
      },
      fieldName: 'group',
      label: $t('system.config.group'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getTypeOptions(),
      },
      fieldName: 'type',
      label: $t('system.config.type'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getStatusOptions(),
      },
      fieldName: 'status',
      label: $t('system.config.status'),
    },
  ];
}

export function useConfigColumns<T = SystemConfigApi.SystemConfig>(
  onActionClick: OnActionClickFn<T>,
  onStatusChange?: (newStatus: any, row: T) => PromiseLike<boolean | undefined>,
): VxeTableGridColumns<T> {
  const { hasAccessByCodes } = useAccess();

  return [
    {
      field: 'name',
      fixed: 'left',
      title: $t('system.config.name'),
      width: 170,
    },
    {
      field: 'key',
      title: $t('system.config.key'),
      width: 230,
    },
    {
      cellRender: {
        name: 'CellTag',
        options: getGroupOptions(),
      },
      field: 'group',
      title: $t('system.config.group'),
      width: 120,
    },
    {
      cellRender: {
        name: 'CellTag',
        options: getTypeOptions(),
      },
      field: 'type',
      title: $t('system.config.type'),
      width: 110,
    },
    {
      field: 'value',
      minWidth: 180,
      showOverflow: 'tooltip',
      title: $t('system.config.value'),
    },
    {
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: onStatusChange ? 'CellSwitch' : 'CellTag',
        options: getStatusOptions(),
      },
      field: 'status',
      title: $t('system.config.status'),
      width: 100,
    },
    {
      field: 'remark',
      minWidth: 180,
      showOverflow: 'tooltip',
      title: $t('system.config.remark'),
    },
    {
      field: 'createTime',
      title: $t('system.config.createTime'),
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
            auth: 'UPDATE_SYSTEM_CONFIG',
            code: 'edit',
            text: $t('common.edit'),
          },
          {
            auth: 'DELETE_SYSTEM_CONFIG',
            code: 'delete',
            danger: true,
            text: $t('common.delete'),
          },
        ],
      },
      field: 'operation',
      fixed: 'right',
      title: $t('system.config.operation'),
      width: 130,
    },
  ];
}
