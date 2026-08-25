import type { FormValues } from '@vben/common-ui';
import type { VxeTableGridOptions } from '@vben/plugins/vxe-table';
import type { Recordable } from '@vben/types';

import type { ComponentPropsMap, ComponentType } from './component';

import { h } from 'vue';

import { $t } from '@vben/locales';
import {
  setupVbenVxeTable,
  useVbenVxeGrid as useGrid,
} from '@vben/plugins/vxe-table';

import { Button, Image, Popconfirm, Space, Switch, Tag } from 'ant-design-vue';

import { useVbenForm } from './form';

interface CellTagOption {
  color?: string;
  label: string;
  value: number | string;
}

interface CellOperationOption {
  auth?: string | string[];
  code: string;
  confirm?: boolean | string;
  danger?: boolean;
  text: string;
}

type CellOperationPermissionChecker = (codes: string[]) => boolean;
type CellSwitchBeforeChange = (
  newValue: boolean | number | string,
  row: Recordable<any>,
) => boolean | PromiseLike<boolean | undefined> | undefined;

function normalizeCellOperation(option: CellOperationOption | string) {
  if (typeof option !== 'string') {
    return {
      ...option,
      confirm: option.confirm ?? option.code === 'delete',
      danger: option.danger ?? option.code === 'delete',
    };
  }

  const defaultTextMap: Record<string, string> = {
    delete: '删除',
    edit: '编辑',
  };

  return {
    code: option,
    confirm: option === 'delete',
    danger: option === 'delete',
    text: defaultTextMap[option] ?? option,
  };
}

function hasCellOperationPermission(
  hasPermission: CellOperationPermissionChecker | undefined,
  auth?: string | string[],
) {
  if (!auth || !hasPermission) {
    return true;
  }

  return hasPermission(Array.isArray(auth) ? auth : [auth]);
}

function getDefaultTagOption(value: unknown): CellTagOption {
  if (value === 1 || value === '1' || value === true) {
    return {
      color: 'success',
      label: '启用',
      value: String(value),
    };
  }

  if (value === 0 || value === '0' || value === false) {
    return {
      color: 'error',
      label: '禁用',
      value: String(value),
    };
  }

  return {
    label: String(value ?? ''),
    value: String(value ?? ''),
  };
}

function getCellValue(row: Recordable<any>, field: string) {
  let value: unknown = row;

  for (const key of field.split('.')) {
    if (value && typeof value === 'object') {
      value = (value as Recordable<any>)[key];
      continue;
    }

    return undefined;
  }

  return value;
}

function isSameCellValue(value: unknown, targetValue: unknown) {
  return value === targetValue || String(value) === String(targetValue);
}

function setCellValue(row: Recordable<any>, field: string, nextValue: unknown) {
  const keys = field.split('.');
  const lastKey = keys.pop();
  let current = row;

  if (!lastKey) {
    return;
  }

  for (const key of keys) {
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  }

  current[lastKey] = nextValue;
}

function getCellOperationConfirmTitle(
  action: CellOperationOption,
  row: Recordable<any>,
  nameField: string,
) {
  if (typeof action.confirm === 'string') {
    return action.confirm;
  }

  const name = getCellValue(row, nameField) || action.text;
  return $t('ui.actionMessage.deleteConfirm', [String(name)]);
}

setupVbenVxeTable({
  configVxeTable: (vxeUI) => {
    vxeUI.setConfig({
      grid: {
        align: 'center',
        border: false,
        columnConfig: {
          resizable: true,
        },
        minHeight: 180,
        formConfig: {
          // 全局禁用vxe-table的表单配置，使用formOptions
          enabled: false,
        },
        proxyConfig: {
          autoLoad: true,
          response: {
            result: 'items',
            total: 'total',
            list: 'items',
          },
          showActiveMsg: true,
          showResponseMsg: false,
        },
        round: true,
        showOverflow: true,
        size: 'small',
      } as VxeTableGridOptions,
    });

    // 表格配置项可以用 cellRender: { name: 'CellImage' },
    vxeUI.renderer.add('CellImage', {
      renderTableDefault(renderOpts, params) {
        const { props } = renderOpts;
        const { column, row } = params;
        return h(Image, { src: row[column.field], ...props });
      },
    });

    // 表格配置项可以用 cellRender: { name: 'CellLink' },
    vxeUI.renderer.add('CellLink', {
      renderTableDefault(renderOpts) {
        const { props } = renderOpts;
        return h(
          Button,
          { size: 'small', type: 'link' },
          { default: () => props?.text },
        );
      },
    });

    // 表格配置项可以用 cellRender: { name: 'CellTag', options: [...] },
    vxeUI.renderer.add('CellTag', {
      renderTableDefault(renderOpts, params) {
        const options = (renderOpts.options ?? []) as CellTagOption[];
        const value = getCellValue(params.row, params.column.field);
        const matchedOption =
          options.find((option) => option.value === value) ??
          getDefaultTagOption(value);

        return h(
          Tag,
          { color: matchedOption.color },
          { default: () => matchedOption.label },
        );
      },
    });

    // 表格配置项可以用 cellRender: { name: 'CellSwitch' },
    vxeUI.renderer.add('CellSwitch', {
      renderTableDefault(renderOpts, params) {
        const { attrs } = renderOpts;
        const { column, row } = params;
        const {
          beforeChange,
          checkedValue = 1,
          unCheckedValue = 0,
          ...switchAttrs
        } = (attrs ?? {}) as Recordable<any> & {
          beforeChange?: CellSwitchBeforeChange;
          checkedValue?: boolean | number | string;
          unCheckedValue?: boolean | number | string;
        };
        const value = getCellValue(row, column.field);
        const checked = isSameCellValue(value, checkedValue);

        return h(Switch, {
          checked,
          checkedChildren: $t('common.enabled'),
          size: 'small',
          unCheckedChildren: $t('common.disabled'),
          ...switchAttrs,
          onChange: async (nextChecked: boolean | number | string) => {
            const shouldCheck =
              typeof nextChecked === 'boolean'
                ? nextChecked
                : isSameCellValue(nextChecked, checkedValue);
            const nextValue = shouldCheck ? checkedValue : unCheckedValue;
            const canChange = await beforeChange?.(nextValue, row);

            if (canChange === false) {
              return;
            }

            setCellValue(row, column.field, nextValue);
          },
        });
      },
    });

    // 表格配置项可以用 cellRender: { name: 'CellOperation' },
    vxeUI.renderer.add('CellOperation', {
      renderTableDefault(renderOpts, params) {
        const { attrs } = renderOpts;
        const options = (renderOpts.options ?? []) as Array<
          CellOperationOption | string
        >;
        const onClick = attrs?.onClick as OnActionClickFn | undefined;
        const hasPermission = attrs?.hasPermission as
          | CellOperationPermissionChecker
          | undefined;
        const nameField = (attrs?.nameField as string | undefined) ?? 'name';
        const actions = options
          .map((option) => normalizeCellOperation(option))
          .filter((action) =>
            hasCellOperationPermission(hasPermission, action.auth),
          );

        return h(
          Space,
          { size: 4 },
          {
            default: () =>
              actions.map((action) => {
                const handleClick = () => {
                  onClick?.({
                    code: action.code,
                    row: params.row,
                  });
                };
                const button = h(
                  Button,
                  {
                    danger: action.danger,
                    size: 'small',
                    type: 'link',
                    onClick: action.confirm ? undefined : handleClick,
                  },
                  { default: () => action.text },
                );

                if (!action.confirm) {
                  return button;
                }

                return h(
                  Popconfirm,
                  {
                    cancelText: $t('common.cancel'),
                    okText: $t('common.confirm'),
                    title: getCellOperationConfirmTitle(
                      action,
                      params.row,
                      nameField,
                    ),
                    onConfirm: handleClick,
                  },
                  {
                    default: () => button,
                  },
                );
              }),
          },
        );
      },
    });

    // 这里可以自行扩展 vxe-table 的全局配置，比如自定义格式化
    // vxeUI.formats.add
  },
  useVbenForm,
});

export const useVbenVxeGrid = <
  T extends Record<string, any>,
  TFormValues extends FormValues = FormValues,
  TSubmitValues extends FormValues = TFormValues,
>(
  ...rest: Parameters<
    typeof useGrid<
      T,
      ComponentType,
      ComponentPropsMap,
      TFormValues,
      TSubmitValues
    >
  >
) =>
  useGrid<T, ComponentType, ComponentPropsMap, TFormValues, TSubmitValues>(
    ...rest,
  );

export type * from '@vben/plugins/vxe-table';

export interface OnActionClickParams<T = Recordable<any>> {
  code: string;
  row: T;
}

export type OnActionClickFn<T = Recordable<any>> = (
  params: OnActionClickParams<T>,
) => void;
