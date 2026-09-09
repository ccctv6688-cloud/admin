import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeTableGridColumns } from '#/adapter/vxe-table';
import type { ErrorLogApi } from '#/api/logs';

import { $t } from '#/locales';

function getMethodOptions() {
  return ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((method) => ({
    label: method,
    value: method,
  }));
}

/** 异常日志搜索条件。 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'username',
      label: $t('log.error.fields.username'),
    },
    {
      component: 'Input',
      fieldName: 'errorType',
      label: $t('log.error.fields.errorType'),
    },
    {
      component: 'Input',
      fieldName: 'errorMessage',
      label: $t('log.error.fields.errorMessage'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getMethodOptions(),
      },
      fieldName: 'method',
      label: $t('log.error.fields.method'),
    },
    {
      component: 'Input',
      fieldName: 'path',
      label: $t('log.error.fields.path'),
    },
    {
      component: 'Input',
      fieldName: 'statusCode',
      label: $t('log.error.fields.statusCode'),
    },
    {
      component: 'RangePicker',
      fieldName: 'createTime',
      label: $t('log.error.fields.createTime'),
    },
  ];
}

/** 异常日志表格列。 */
export function useColumns<T = ErrorLogApi.ErrorLog>(
  onActionClick: OnActionClickFn<T>,
): VxeTableGridColumns<T> {
  return [
    {
      field: 'username',
      fixed: 'left',
      title: $t('log.error.fields.username'),
      width: 130,
    },
    {
      field: 'errorType',
      minWidth: 220,
      title: $t('log.error.fields.errorType'),
    },
    {
      field: 'errorMessage',
      minWidth: 240,
      title: $t('log.error.fields.errorMessage'),
    },
    {
      field: 'statusCode',
      title: $t('log.error.fields.statusCode'),
      width: 100,
    },
    {
      field: 'method',
      title: $t('log.error.fields.method'),
      width: 100,
    },
    {
      field: 'path',
      minWidth: 220,
      title: $t('log.error.fields.path'),
    },
    {
      field: 'ip',
      title: $t('log.error.fields.ip'),
      width: 150,
    },
    {
      field: 'createTime',
      title: $t('log.error.fields.createTime'),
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
            text: $t('log.error.viewDetail'),
          },
        ],
      },
      field: 'operation',
      fixed: 'right',
      title: $t('log.error.fields.operation'),
      width: 90,
    },
  ];
}
