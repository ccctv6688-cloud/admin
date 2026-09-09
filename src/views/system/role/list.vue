<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { SystemRoleApi } from '#/api/system/role';

import { Page, useVbenDrawer } from '@vben/common-ui';
import { Plus } from '@vben/icons';
import { downloadFileFromBlob } from '@vben/utils';

import { Button, message, Modal } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteRole,
  exportRoleList,
  getRoleList,
  updateRole,
} from '#/api/system/role';
import { $t } from '#/locales';
import { createDateRangeCodec } from '#/utils/date-range-codec';

import { useColumns, useGridFormSchema } from './data';
import Form from './moudles/form.vue';

interface RoleSearchFormValues extends Record<string, unknown> {
  createTime?: [Dayjs, Dayjs];
}

interface RoleExportMethodParams {
  options: {
    columns?: Array<{ field?: string }>;
    data?: SystemRoleApi.SystemRole[];
    filename?: string;
    mode?: string;
    original?: boolean;
    type?: string;
  };
}

const roleSearchCodec = createDateRangeCodec<RoleSearchFormValues>()({
  endField: 'endTime',
  rangeField: 'createTime',
  startField: 'startTime',
});

type RoleSearchSubmitValues = ReturnType<typeof roleSearchCodec.encode>;

const [FormDrawer, formDrawerApi] = useVbenDrawer({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    codec: roleSearchCodec,
    schema: useGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useColumns(onActionClick, onStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues: RoleSearchSubmitValues) => {
          return await getRoleList({
            page: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
    },
    // 使用 VXE 自带导出弹窗，但导出文件由后端接口生成。
    exportConfig: {
      exportMethod: onExport,
      // 默认不展示操作列
      excludeFields: ['operation'],
      filename: $t('system.role.list'),
      modes: ['current', 'selected', 'all', 'empty'],
      remote: true,
      type: 'csv',
      // 真正导出时过滤“操作列”，避免用户手动勾选后仍传给后端。
      columnFilterMethod({ column }) {
        return column.field !== 'operation';
      },
    },
    toolbarConfig: {
      custom: true,
      export: true,
      refresh: true,
      search: true,
      zoom: true,
    },
  } as VxeTableGridOptions<SystemRoleApi.SystemRole>,
});

function onActionClick(e: OnActionClickParams<SystemRoleApi.SystemRole>) {
  switch (e.code) {
    case 'delete': {
      onDelete(e.row);
      break;
    }
    case 'edit': {
      onEdit(e.row);
      break;
    }
  }
}

/**
 * 将Antd的Modal.confirm封装为promise，方便在异步函数中调用。
 * @param content 提示内容
 * @param title 提示标题
 */
function confirm(content: string, title: string) {
  return new Promise((reslove, reject) => {
    Modal.confirm({
      content,
      onCancel() {
        reject(new Error('已取消'));
      },
      onOk() {
        reslove(true);
      },
      title,
    });
  });
}

/**
 * 状态开关即将改变
 * @param newStatus 期望改变的状态值
 * @param row 行数据
 * @returns 返回false则中止改变，返回其他值（undefined、true）则允许改变
 */
async function onStatusChange(
  newStatus: number,
  row: SystemRoleApi.SystemRole,
) {
  const nextStatus = Number(newStatus);

  if (nextStatus !== 0 && nextStatus !== 1) {
    return false;
  }

  const roleStatus = nextStatus as SystemRoleApi.RoleStatus;
  const status: Record<SystemRoleApi.RoleStatus, string> = {
    0: '禁用',
    1: '启用',
  };
  try {
    await confirm(
      `你要将${row.name}的状态切换为 【${status[roleStatus]}】 吗？`,
      `切换状态`,
    );
    await updateRole(row.id, { status: roleStatus });
    return true;
  } catch {
    return false;
  }
}

function onEdit(row: SystemRoleApi.SystemRole) {
  formDrawerApi.setData(row).open();
}

const onDelete = (row: SystemRoleApi.SystemRole) => {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
    key: 'action_process_msg',
  });
  deleteRole(row.id)
    .then(() => {
      message.success({
        content: $t('ui.actionMessage.deleteSuccess', [row.name]),
        key: 'action_process_msg',
      });
      onRefresh();
    })
    .catch(() => {
      hideLoading();
    });
};

function onRefresh() {
  gridApi.query();
}

function onCreate() {
  formDrawerApi.setData(null).open();
}

function getExportFileName(options: RoleExportMethodParams['options']) {
  const filename = options.filename || $t('system.role.list');
  const type = options.type || 'csv';

  return filename.endsWith(`.${type}`) ? filename : `${filename}.${type}`;
}

function getExportFields(options: RoleExportMethodParams['options']) {
  return options.columns
    ?.map((column) => column.field)
    .filter(Boolean)
    .join(',');
}

function getExportRowIds(rows: SystemRoleApi.SystemRole[] = []) {
  return rows.map((row) => row.id).join(',');
}

async function onExport({ options }: RoleExportMethodParams) {
  const hideLoading = message.loading({
    content: '正在导出角色...',
    duration: 0,
    key: 'role_export_msg',
  });

  try {
    const exportRows = options.data ?? [];

    if (options.mode === 'selected' && exportRows.length === 0) {
      message.warning('请先选择要导出的角色');
      hideLoading();
      return;
    }

    // 后端导出使用当前搜索条件，不传分页参数，由后端决定导出符合条件的全部角色。
    const params = gridApi.formApi.getLatestSubmissionValues();
    // VXE 自带导出弹窗会把选择的数据范围放到 options.mode：
    // current=当前页，selected=选中行，empty=空模板。后端需要按这些参数决定导出范围。
    const blob = await exportRoleList({
      ...params,
      exportMode: options.mode,
      exportType: options.type,
      fields: getExportFields(options),
      ids: options.mode === 'empty' ? undefined : getExportRowIds(exportRows),
      original: options.original,
    });

    downloadFileFromBlob({
      fileName: getExportFileName(options),
      source: blob,
    });
    message.success({
      content: '导出成功',
      key: 'role_export_msg',
    });
  } catch {
    hideLoading();
  }
}
</script>
<template>
  <Page auto-content-height>
    <FormDrawer @success="onRefresh" />
    <Grid :table-title="$t('system.role.list')">
      <template #toolbar-tools>
        <Button type="primary" @click="onCreate">
          <Plus class="size-5" />
          {{ $t('ui.actionTitle.create', [$t('system.role.name')]) }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>

<style>
/* VXE 导出弹窗挂在 body 下，scoped 样式无法命中。这里仅隐藏字段列表中的操作列。 */
.vxe-table-export-popup-wrapper
  .vxe-table-export--panel-column-body
  .vxe-table-export--panel-column-option[title='操作'],
.vxe-table-export-popup-wrapper
  .vxe-table-export--panel-column-body
  .vxe-table-export--panel-column-option[title='Operation'] {
  display: none;
}
</style>
