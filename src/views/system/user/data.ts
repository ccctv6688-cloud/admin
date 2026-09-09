import type { VbenFormSchema } from '#/adapter/form';
import type { OnActionClickFn, VxeTableGridColumns } from '#/adapter/vxe-table';
import type { SystemUserApi } from '#/api/system/user';

import { useAccess } from '@vben/access';

import { getRoleList } from '#/api/system/role';
import { $t } from '#/locales';

function getStatusOptions() {
  return [
    { color: 'success', label: $t('common.enabled'), value: 1 },
    { color: 'error', label: $t('common.disabled'), value: 0 },
  ];
}

function getRoleSelectProps() {
  return {
    allowClear: true,
    api: getRoleList,
    class: 'w-full',
    labelField: 'name',
    params: {
      page: 1,
      pageSize: 1000,
    },
    resultField: 'items',
    showSearch: true,
    valueField: 'id',
  };
}

function useCanReadRoleList() {
  const { hasAccessByCodes } = useAccess();
  return hasAccessByCodes(['READ_SYSTEM_ROLE']);
}

export function useFormSchema(): VbenFormSchema<SystemUserApi.UserForm>[] {
  const canReadRoleList = useCanReadRoleList();
  const schema: VbenFormSchema<SystemUserApi.UserForm>[] = [
    {
      component: 'Input',
      fieldName: 'username',
      label: $t('system.user.username'),
      rules: 'required',
    },
    {
      component: 'Input',
      fieldName: 'nickname',
      label: $t('system.user.nickname'),
    },
    {
      component: 'InputPassword',
      componentProps: {
        autocomplete: 'new-password',
      },
      fieldName: 'password',
      label: $t('system.user.password'),
    },
    {
      component: 'Input',
      fieldName: 'phone',
      label: $t('system.user.phone'),
    },
    {
      component: 'Input',
      fieldName: 'email',
      label: $t('system.user.email'),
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
      label: $t('system.user.status'),
    },
    {
      component: 'Textarea',
      fieldName: 'remark',
      label: $t('system.user.remark'),
    },
  ];

  if (canReadRoleList) {
    schema.splice(5, 0, {
      component: 'ApiSelect',
      componentProps: {
        ...getRoleSelectProps(),
        mode: 'multiple',
      },
      fieldName: 'roles',
      label: $t('system.user.roles'),
      rules: 'required',
    });
  }

  return schema;
}

export function useGridFormSchema(): VbenFormSchema[] {
  const canReadRoleList = useCanReadRoleList();
  const schema: VbenFormSchema[] = [
    {
      component: 'Input',
      fieldName: 'username',
      label: $t('system.user.username'),
    },
    {
      component: 'Input',
      fieldName: 'nickname',
      label: $t('system.user.nickname'),
    },
    {
      component: 'Input',
      fieldName: 'phone',
      label: $t('system.user.phone'),
    },
    {
      component: 'Input',
      fieldName: 'email',
      label: $t('system.user.email'),
    },
    {
      component: 'Select',
      componentProps: {
        allowClear: true,
        options: getStatusOptions(),
      },
      fieldName: 'status',
      label: $t('system.user.status'),
    },
    {
      component: 'RangePicker',
      fieldName: 'createTime',
      label: $t('system.user.createTime'),
    },
  ];

  if (canReadRoleList) {
    schema.splice(4, 0, {
      component: 'ApiSelect',
      componentProps: getRoleSelectProps(),
      fieldName: 'roleId',
      label: $t('system.user.roles'),
    });
  }

  return schema;
}

export function useColumns<T = SystemUserApi.SystemUser>(
  onActionClick: OnActionClickFn<T>,
  onStatusChange?: (newStatus: any, row: T) => PromiseLike<boolean | undefined>,
): VxeTableGridColumns<T> {
  const { hasAccessByCodes } = useAccess();

  return [
    {
      field: 'username',
      fixed: 'left',
      title: $t('system.user.username'),
      width: 160,
    },
    {
      field: 'nickname',
      title: $t('system.user.nickname'),
      width: 140,
    },
    {
      field: 'roleNames',
      formatter: ({ row }) => {
        const user = row as SystemUserApi.SystemUser;

        return user.roleNames?.length
          ? user.roleNames.join('、')
          : user.roleCodes?.join('、') || '';
      },
      minWidth: 180,
      title: $t('system.user.roles'),
    },
    {
      field: 'phone',
      title: $t('system.user.phone'),
      width: 140,
    },
    {
      field: 'email',
      minWidth: 180,
      title: $t('system.user.email'),
    },
    {
      cellRender: {
        attrs: { beforeChange: onStatusChange },
        name: onStatusChange ? 'CellSwitch' : 'CellTag',
        options: getStatusOptions(),
      },
      field: 'status',
      title: $t('system.user.status'),
      width: 100,
    },
    {
      field: 'remark',
      minWidth: 160,
      title: $t('system.user.remark'),
    },
    {
      field: 'createTime',
      title: $t('system.user.createTime'),
      width: 180,
    },
    {
      align: 'center',
      cellRender: {
        attrs: {
          hasPermission: hasAccessByCodes,
          nameField: 'nickname',
          nameTitle: $t('system.user.name'),
          onClick: onActionClick,
        },
        name: 'CellOperation',
        options: [
          {
            auth: 'UPDATE_SYSTEM_USER',
            code: 'edit',
            text: $t('common.edit'),
          },
          {
            auth: 'DELETE_SYSTEM_USER',
            code: 'delete',
            danger: true,
            text: $t('common.delete'),
          },
        ],
      },
      field: 'operation',
      fixed: 'right',
      title: $t('system.user.operation'),
      width: 130,
    },
  ];
}
