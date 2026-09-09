import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeTableGridColumns } from '#/adapter/vxe-table';
import type { LoginLogApi } from '#/api/logs';

import { $t } from '#/locales';

function getLogStatusOptions() {
  return [
    { color: 'success', label: $t('log.login.status.success'), value: 1 },
    { color: 'error', label: $t('log.login.status.failed'), value: 0 },
  ];
}

/** 登录日志搜索条件。 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'username',
      label: $t('log.login.fields.username'),
    },
    {
      component: 'Input',
      fieldName: 'ip',
      label: $t('log.login.fields.ip'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getLogStatusOptions(),
      },
      fieldName: 'status',
      label: $t('log.login.fields.status'),
    },
    {
      component: 'Input',
      fieldName: 'message',
      label: $t('log.login.fields.content'),
    },
    {
      component: 'RangePicker',
      fieldName: 'createTime',
      label: $t('log.login.fields.createTime'),
    },
  ];
}

/** 登录日志表格列。 */
export function useColumns<T = LoginLogApi.LoginLog>(
  onActionClick: OnActionClickFn<T>,
): VxeTableGridColumns<T> {
  return [
    {
      field: 'username',
      fixed: 'left',
      title: $t('log.login.fields.username'),
      width: 140,
    },
    {
      field: 'ip',
      title: $t('log.login.fields.ip'),
      width: 150,
    },
    {
      cellRender: {
        name: 'CellTag',
        options: getLogStatusOptions(),
      },
      field: 'status',
      title: $t('log.login.fields.status'),
      width: 100,
    },
    {
      field: 'message',
      minWidth: 180,
      title: $t('log.login.fields.content'),
    },
    {
      field: 'userAgent',
      minWidth: 240,
      title: $t('log.login.fields.browser'),
    },
    {
      field: 'createTime',
      title: $t('log.login.fields.createTime'),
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
            text: $t('log.login.viewDetail'),
          },
        ],
      },
      field: 'operation',
      fixed: 'right',
      title: $t('log.login.fields.operation'),
      width: 90,
    },
  ];
}
