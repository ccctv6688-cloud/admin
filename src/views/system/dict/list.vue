<script lang="ts" setup>
import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { SystemDictApi } from '#/api/system/dict';

import { ref } from 'vue';

import { useAccess } from '@vben/access';
import { Page, useVbenDrawer } from '@vben/common-ui';
import { Plus } from '@vben/icons';

import { Button, message, Modal } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDictType,
  getDictTypeList,
  updateDictType,
} from '#/api/system/dict';
import { $t } from '#/locales';

import { useDictTypeColumns, useDictTypeGridFormSchema } from './data';
import DictItemList from './modules/item-list-drawer.vue';
import TypeForm from './modules/type-form.vue';

interface ListResult<T> {
  items: T[];
  total: number;
}

const { hasAccessByCodes } = useAccess();
const selectedDictType = ref<SystemDictApi.DictType>();

const [TypeFormDrawer, typeFormDrawerApi] = useVbenDrawer({
  connectedComponent: TypeForm,
  destroyOnClose: true,
});

const [DictItemListDrawer, dictItemListDrawerApi] = useVbenDrawer({
  connectedComponent: DictItemList,
  destroyOnClose: true,
});

const [DictTypeGrid, dictTypeGridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    schema: useDictTypeGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useDictTypeColumns(
      onDictTypeActionClick,
      hasAccessByCodes(['UPDATE_SYSTEM_DICT'])
        ? onDictTypeStatusChange
        : undefined,
    ),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const result = normalizeListResult<SystemDictApi.DictType>(
            await getDictTypeList({
              page: page.currentPage,
              pageSize: page.pageSize,
              ...formValues,
            }),
          );

          syncSelectedDictType(result.items);
          return result;
        },
      },
    },
    rowClassName({ row }) {
      return String(row.id) === String(selectedDictType.value?.id)
        ? 'dict-type-row-active'
        : '';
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
  } as VxeTableGridOptions<SystemDictApi.DictType>,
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

function syncSelectedDictType(items: SystemDictApi.DictType[]) {
  const currentSelected = selectedDictType.value;

  if (!currentSelected) {
    return;
  }

  const matched = items.find(
    (item) => String(item.id) === String(currentSelected?.id),
  );

  selectedDictType.value = matched;
}

function onDictTypeActionClick(e: OnActionClickParams<SystemDictApi.DictType>) {
  switch (e.code) {
    case 'delete': {
      onDeleteDictType(e.row);
      break;
    }
    case 'edit': {
      onEditDictType(e.row);
      break;
    }
    case 'items': {
      onOpenDictItems(e.row);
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

function getStatusLabel(status: SystemDictApi.DictStatus) {
  return status === 1 ? $t('common.enabled') : $t('common.disabled');
}

function getDictStatus(value: unknown) {
  const nextStatus = Number(value);

  return nextStatus === 0 || nextStatus === 1
    ? (nextStatus as SystemDictApi.DictStatus)
    : undefined;
}

async function onDictTypeStatusChange(
  newStatus: number,
  row: SystemDictApi.DictType,
) {
  const status = getDictStatus(newStatus);

  if (status === undefined) {
    return false;
  }

  try {
    await confirm(
      $t('system.dict.statusChangeConfirm', [row.name, getStatusLabel(status)]),
      $t('system.dict.statusChangeTitle'),
    );
    await updateDictType(row.id, { status });
    return true;
  } catch {
    return false;
  }
}

function onCreateDictType() {
  typeFormDrawerApi.setData(null).open();
}

function onEditDictType(row: SystemDictApi.DictType) {
  typeFormDrawerApi.setData(row).open();
}

function onOpenDictItems(row: SystemDictApi.DictType) {
  selectedDictType.value = row;
  dictItemListDrawerApi.setData(row).open();
}

function onCloseDictItems() {
  selectedDictType.value = undefined;
}

function onDeleteDictType(row: SystemDictApi.DictType) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
    key: 'dict_type_action_msg',
  });

  deleteDictType(row.id)
    .then(() => {
      message.success({
        content: $t('ui.actionMessage.deleteSuccess', [row.name]),
        key: 'dict_type_action_msg',
      });

      if (String(selectedDictType.value?.id) === String(row.id)) {
        selectedDictType.value = undefined;
      }

      onRefreshDictTypes();
    })
    .catch(() => {
      hideLoading();
    });
}

function onRefreshDictTypes() {
  void dictTypeGridApi.query();
}
</script>

<template>
  <Page auto-content-height>
    <TypeFormDrawer @success="onRefreshDictTypes" />
    <DictItemListDrawer @closed="onCloseDictItems" />

    <DictTypeGrid :table-title="$t('system.dict.typeList')">
      <template #toolbar-tools>
        <Button
          v-if="hasAccessByCodes(['CREATE_SYSTEM_DICT'])"
          type="primary"
          @click="onCreateDictType"
        >
          <Plus class="size-5" />
          {{ $t('ui.actionTitle.create', [$t('system.dict.type')]) }}
        </Button>
      </template>
    </DictTypeGrid>
  </Page>
</template>

<style lang="scss" scoped>
:deep(.dict-type-row-active > td) {
  background-color: hsl(var(--primary) / 8%);
}
</style>
