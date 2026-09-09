<script lang="ts" setup>
import type { SystemDictApi } from '#/api/system/dict';

import { computed, nextTick, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { useVbenForm } from '#/adapter/form';
import { createDictItem, updateDictItem } from '#/api/system/dict';
import { $t } from '#/locales';

import { useDictItemFormSchema } from '../data';

interface DrawerData {
  dict: SystemDictApi.DictType;
  item?: SystemDictApi.DictItem;
}

const emit = defineEmits<{
  success: [];
}>();

const dictType = ref<SystemDictApi.DictType>();
const formData = ref<SystemDictApi.DictItem>();
const id = ref<number | string>();

const [Form, formApi] = useVbenForm<SystemDictApi.DictItemForm>({
  commonConfig: {
    colon: true,
  },
  schema: useDictItemFormSchema(),
  showDefaultActions: false,
});

const [Drawer, drawerApi] = useVbenDrawer<DrawerData>({
  async onConfirm() {
    const { valid } = await formApi.validate();

    if (!valid || !dictType.value) {
      return;
    }

    drawerApi.lock();

    try {
      const values = await formApi.getValues();
      const submitValues = {
        ...values,
        dictCode: dictType.value.code,
        dictId: dictType.value.id,
      };

      await (id.value
        ? updateDictItem(id.value, submitValues)
        : createDictItem(submitValues));
      emit('success');
      drawerApi.close();
    } finally {
      drawerApi.unlock();
    }
  },

  async onOpenChange(isOpen) {
    if (!isOpen) {
      return;
    }

    const data = drawerApi.getData();

    if (!data?.dict) {
      return;
    }

    dictType.value = data.dict;
    formData.value = data.item;
    id.value = data.item?.id;
    formApi.reset();

    await nextTick();

    await formApi.setValues(
      data.item ?? {
        color: 'success',
        sort: 0,
        status: 1,
      },
    );
  },
});

defineExpose({ drawerApi });

const getDrawerTitle = computed(() => {
  const dictName = dictType.value?.name ?? $t('system.dict.item');

  return formData.value?.id
    ? $t('ui.actionTitle.edit', [dictName])
    : $t('ui.actionTitle.create', [dictName]);
});
</script>

<template>
  <Drawer class="w-full max-w-160" :title="getDrawerTitle">
    <Form />
  </Drawer>
</template>
