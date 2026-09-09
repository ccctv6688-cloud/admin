<script lang="ts" setup>
import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { SystemConfigApi } from '#/api/system/config';

import { useAccess } from '@vben/access';
import { Page, useVbenDrawer } from '@vben/common-ui';
import { Plus } from '@vben/icons';

import { Button, message, Modal } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteConfig, getConfigList, updateConfig } from '#/api/system/config';
import { $t } from '#/locales';

import { useConfigColumns, useConfigGridFormSchema } from './data';
import Form from './modules/form.vue';

interface ListResult<T> {
  items: T[];
  total: number;
}

const { hasAccessByCodes } = useAccess();

const [FormDrawer, formDrawerApi] = useVbenDrawer({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    schema: useConfigGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useConfigColumns(
      onActionClick,
      hasAccessByCodes(['UPDATE_SYSTEM_CONFIG']) ? onStatusChange : undefined,
    ),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return normalizeListResult<SystemConfigApi.SystemConfig>(
            await getConfigList({
              page: page.currentPage,
              pageSize: page.pageSize,
              ...formValues,
            }),
          );
        },
      },
    },
    rowConfig: {
      keyField: 'id',
    },
    toolbarConfig: {
      custom: true,
      export: false,
      refresh: true,
      search: true,
      zoom: true,
    },
  } as VxeTableGridOptions<SystemConfigApi.SystemConfig>,
});

function normalizeListResult<T>(result: unknown): ListResult<T> {
  if (Array.isArray(result)) {
    return {
      items: result as T[],
      total: result.length,
    };
  }

  const data = result as Partial<ListResult<T>> | undefined;
  const items = Array.isArray(data?.items) ? data.items : [];

  return {
    items,
    total: Number(data?.total ?? items.length),
  };
}

function onActionClick(e: OnActionClickParams<SystemConfigApi.SystemConfig>) {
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

function confirm(content: string, title: string) {
  return new Promise((resolve, reject) => {
    Modal.confirm({
      content,
      onCancel() {
        reject(new Error('已取消'));
      },
      onOk() {
        resolve(true);
      },
      title,
    });
  });
}

function getStatusLabel(status: SystemConfigApi.ConfigStatus) {
  return status === 1 ? $t('common.enabled') : $t('common.disabled');
}

function getConfigStatus(value: unknown) {
  const nextStatus = Number(value);

  return nextStatus === 0 || nextStatus === 1
    ? (nextStatus as SystemConfigApi.ConfigStatus)
    : undefined;
}

async function onStatusChange(
  newStatus: number,
  row: SystemConfigApi.SystemConfig,
) {
  const status = getConfigStatus(newStatus);

  if (status === undefined) {
    return false;
  }

  try {
    await confirm(
      $t('system.config.statusChangeConfirm', [
        row.name,
        getStatusLabel(status),
      ]),
      $t('system.config.statusChangeTitle'),
    );
    await updateConfig(row.id, { ...row, status });
    return true;
  } catch {
    return false;
  }
}

function onCreate() {
  formDrawerApi.setData(null).open();
}

function onEdit(row: SystemConfigApi.SystemConfig) {
  formDrawerApi.setData(row).open();
}

function onDelete(row: SystemConfigApi.SystemConfig) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
    key: 'config_action_msg',
  });

  deleteConfig(row.id)
    .then(() => {
      message.success({
        content: $t('ui.actionMessage.deleteSuccess', [row.name]),
        key: 'config_action_msg',
      });
      onRefresh();
    })
    .catch(() => {
      hideLoading();
    });
}

function onRefresh() {
  void gridApi.query();
}
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="onRefresh" />

    <Grid :table-title="$t('system.config.list')">
      <template #toolbar-tools>
        <Button
          v-if="hasAccessByCodes(['CREATE_SYSTEM_CONFIG'])"
          type="primary"
          @click="onCreate"
        >
          <Plus class="size-5" />
          {{ $t('ui.actionTitle.create', [$t('system.config.nameShort')]) }}
        </Button>
      </template>
    </Grid>
  </Page>
</template>
