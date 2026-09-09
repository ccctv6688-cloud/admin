<script lang="ts" setup>
import type {
  OnActionClickParams,
  VxeTableGridOptions,
} from '#/adapter/vxe-table';
import type { SystemDictApi } from '#/api/system/dict';

import { computed, nextTick, ref } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenDrawer } from '@vben/common-ui';
import { Plus } from '@vben/icons';

import { Button, message, Modal } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDictItem,
  getDictItemList,
  updateDictItem,
} from '#/api/system/dict';
import { $t } from '#/locales';

import { useDictItemColumns, useDictItemGridFormSchema } from '../data';
import ItemForm from './item-form.vue';

interface ListResult<T> {
  items: T[];
  total: number;
}

const emit = defineEmits<{
  closed: [];
}>();

const { hasAccessByCodes } = useAccess();
const dictType = ref<SystemDictApi.DictType>();

const [ItemFormDrawer, itemFormDrawerApi] = useVbenDrawer({
  connectedComponent: ItemForm,
  destroyOnClose: true,
});

const [DictItemGrid, dictItemGridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    schema: useDictItemGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useDictItemColumns(
      onDictItemActionClick,
      hasAccessByCodes(['UPDATE_SYSTEM_DICT'])
        ? onDictItemStatusChange
        : undefined,
    ),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          if (!dictType.value) {
            return { items: [], total: 0 };
          }

          return normalizeListResult<SystemDictApi.DictItem>(
            await getDictItemList({
              page: page.currentPage,
              pageSize: page.pageSize,
              dictCode: dictType.value.code,
              dictId: dictType.value.id,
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
  } as VxeTableGridOptions<SystemDictApi.DictItem>,
});

const [Drawer, drawerApi] = useVbenDrawer<SystemDictApi.DictType>({
  async onOpenChange(isOpen) {
    if (!isOpen) {
      emit('closed');
      return;
    }

    const data = drawerApi.getData();

    if (!data?.id) {
      return;
    }

    dictType.value = data;

    await nextTick();
    void dictItemGridApi.reload();
  },
});

defineExpose({ drawerApi });

const getDrawerTitle = computed(() => {
  if (!dictType.value) {
    return $t('system.dict.itemList');
  }

  return $t('system.dict.itemListWithName', [dictType.value.name]);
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

function onDictItemActionClick(e: OnActionClickParams<SystemDictApi.DictItem>) {
  switch (e.code) {
    case 'delete': {
      onDeleteDictItem(e.row);
      break;
    }
    case 'edit': {
      onEditDictItem(e.row);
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

async function onDictItemStatusChange(
  newStatus: number,
  row: SystemDictApi.DictItem,
) {
  const status = getDictStatus(newStatus);

  if (status === undefined) {
    return false;
  }

  try {
    await confirm(
      $t('system.dict.statusChangeConfirm', [
        row.label,
        getStatusLabel(status),
      ]),
      $t('system.dict.statusChangeTitle'),
    );
    await updateDictItem(row.id, { status });
    return true;
  } catch {
    return false;
  }
}

function onCreateDictItem() {
  if (!dictType.value) {
    message.warning($t('system.dict.selectTypeTip'));
    return;
  }

  itemFormDrawerApi
    .setData({
      dict: dictType.value,
    })
    .open();
}

function onEditDictItem(row: SystemDictApi.DictItem) {
  if (!dictType.value) {
    message.warning($t('system.dict.selectTypeTip'));
    return;
  }

  itemFormDrawerApi
    .setData({
      dict: dictType.value,
      item: row,
    })
    .open();
}

function onDeleteDictItem(row: SystemDictApi.DictItem) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.label]),
    duration: 0,
    key: 'dict_item_action_msg',
  });

  deleteDictItem(row.id)
    .then(() => {
      message.success({
        content: $t('ui.actionMessage.deleteSuccess', [row.label]),
        key: 'dict_item_action_msg',
      });
      onRefreshDictItems();
    })
    .catch(() => {
      hideLoading();
    });
}

function onRefreshDictItems() {
  void dictItemGridApi.query();
}
</script>

<template>
  <Drawer class="w-full max-w-240" :title="getDrawerTitle">
    <ItemFormDrawer @success="onRefreshDictItems" />

    <div class="mb-3 rounded-md bg-muted/40 px-3 py-2">
      <div class="truncate text-sm font-medium">
        {{ dictType?.name }}
        <span class="ml-2 font-mono text-xs text-muted-foreground">
          {{ dictType?.code }}
        </span>
      </div>
      <div
        v-if="dictType?.remark"
        class="mt-1 truncate text-xs text-muted-foreground"
      >
        {{ dictType.remark }}
      </div>
    </div>

    <DictItemGrid :table-title="$t('system.dict.itemList')">
      <template #toolbar-tools>
        <Button
          v-if="hasAccessByCodes(['CREATE_SYSTEM_DICT'])"
          type="primary"
          @click="onCreateDictItem"
        >
          <Plus class="size-5" />
          {{ $t('ui.actionTitle.create', [$t('system.dict.item')]) }}
        </Button>
      </template>
    </DictItemGrid>
  </Drawer>
</template>
