import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeTableGridColumns } from '#/adapter/vxe-table';
import type { OperationLogApi } from '#/api/logs';

import { $t } from '#/locales';

function getLogStatusOptions() {
  return [
    { color: 'success', label: $t('log.operation.status.success'), value: 1 },
    { color: 'error', label: $t('log.operation.status.failed'), value: 0 },
  ];
}

function getMethodOptions() {
  return ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((method) => ({
    label: method,
    value: method,
  }));
}

/** 操作日志搜索条件。 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'username',
      label: $t('log.operation.fields.username'),
    },
    {
      component: 'Input',
      fieldName: 'module',
      label: $t('log.operation.fields.module'),
    },
    {
      component: 'Input',
      fieldName: 'action',
      label: $t('log.operation.fields.action'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getMethodOptions(),
      },
      fieldName: 'method',
      label: $t('log.operation.fields.method'),
    },
    {
      component: 'Input',
      fieldName: 'path',
      label: $t('log.operation.fields.path'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getLogStatusOptions(),
      },
      fieldName: 'status',
      label: $t('log.operation.fields.status'),
    },
    {
      component: 'RangePicker',
      fieldName: 'createTime',
      label: $t('log.operation.fields.createTime'),
    },
  ];
}

/** 操作日志表格列。 */
export function useColumns<T = OperationLogApi.OperateLog>(
  onActionClick: OnActionClickFn<T>,
): VxeTableGridColumns<T> {
  return [
    {
      field: 'username',
      fixed: 'left',
      title: $t('log.operation.fields.username'),
      width: 130,
    },
    {
      field: 'module',
      title: $t('log.operation.fields.module'),
      width: 150,
    },
    {
      field: 'action',
      title: $t('log.operation.fields.action'),
      width: 120,
    },
    {
      field: 'method',
      title: $t('log.operation.fields.method'),
      width: 100,
    },
    {
      field: 'path',
      minWidth: 220,
      title: $t('log.operation.fields.path'),
    },
    {
      cellRender: {
        name: 'CellTag',
        options: getLogStatusOptions(),
      },
      field: 'status',
      title: $t('log.operation.fields.status'),
      width: 100,
    },
    {
      field: 'costMs',
      title: $t('log.operation.fields.costMs'),
      width: 110,
    },
    {
      field: 'ip',
      title: $t('log.operation.fields.ip'),
      width: 150,
    },
    {
      field: 'createTime',
      title: $t('log.operation.fields.createTime'),
      width: 180,
    },
    {
      align: 'center',
      cellRender: {
        attrs: {
          onClick: onActionClick,
        },
        name: 'CellOperation',
        options: [
          {
            code: 'detail',
            text: $t('log.operation.viewDetail'),
          },
        ],
      },
      field: 'operation',
      fixed: 'right',
      title: $t('log.operation.fields.operation'),
      width: 90,
    },
  ];
}
