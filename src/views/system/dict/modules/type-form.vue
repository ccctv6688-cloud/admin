<script lang="ts" setup>
import type { SystemDictApi } from '#/api/system/dict';

import { computed, nextTick, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { useVbenForm } from '#/adapter/form';
import { createDictType, updateDictType } from '#/api/system/dict';
import { $t } from '#/locales';

import { useDictTypeFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();

const formData = ref<SystemDictApi.DictType>();
const id = ref<number | string>();

const [Form, formApi] = useVbenForm<SystemDictApi.DictTypeForm>({
  commonConfig: {
    colon: true,
  },
  schema: useDictTypeFormSchema(),
  showDefaultActions: false,
});

const [Drawer, drawerApi] = useVbenDrawer<null | SystemDictApi.DictType>({
  async onConfirm() {
    const { valid } = await formApi.validate();

    if (!valid) {
      return;
    }

    drawerApi.lock();

    try {
      const values = await formApi.getValues();

      await (id.value
        ? updateDictType(id.value, values)
        : createDictType(values));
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

    formApi.reset();

    if (data) {
      formData.value = data;
      id.value = data.id;
    } else {
      formData.value = undefined;
      id.value = undefined;
    }

    await nextTick();

    await formApi.setValues(
      data ?? {
        status: 1,
      },
    );
  },
});

defineExpose({ drawerApi });

const getDrawerTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', [$t('system.dict.type')])
    : $t('ui.actionTitle.create', [$t('system.dict.type')]);
});
</script>

<template>
  <Drawer class="w-full max-w-160" :title="getDrawerTitle">
    <Form />
  </Drawer>
</template>
