<script setup lang="ts">
import type { Props } from './types';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { preferences } from '@vben-core/preferences';
import {
  Card,
  Separator,
  Tabs,
  TabsList,
  TabsTrigger,
  VbenAvatar,
} from '@vben-core/shadcn-ui';

import { Page } from '../../components';

defineOptions({
  name: 'ProfileUI',
});

const props = withDefaults(defineProps<Props>(), {
  title: '关于项目',
  tabs: () => [],
});

const tabsValue = defineModel<string>('modelValue');

const avatarPreviewOpen = ref(false);

const avatarSrc = computed(() => {
  return props.userInfo?.avatar ?? preferences.app.defaultAvatar;
});

function openAvatarPreview() {
  if (avatarSrc.value) {
    avatarPreviewOpen.value = true;
  }
}
</script>
<template>
  <Page auto-content-height>
    <div class="flex size-full">
      <Card class="w-1/6 flex-none">
        <div class="mt-4 flex-col-center h-40 gap-4">
          <button
            class="group relative size-20 overflow-hidden rounded-full border-0 bg-transparent p-0"
            type="button"
            title="预览头像"
            @click="openAvatarPreview"
          >
            <VbenAvatar :src="avatarSrc" class="size-20" />
            <span
              class="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition-all group-hover:bg-black/35 group-hover:opacity-100"
            >
              <IconifyIcon icon="ant-design:eye-outlined" class="size-5" />
            </span>
          </button>
          <span class="text-lg font-semibold">
            {{ userInfo?.nickname || userInfo?.username || '' }}
          </span>
          <span class="text-sm text-foreground/80">
            {{ userInfo?.username ?? '' }}
          </span>
        </div>
        <Separator class="my-4" />
        <Tabs v-model="tabsValue" orientation="vertical" class="m-4">
          <TabsList class="grid w-full grid-cols-1 bg-card">
            <TabsTrigger
              v-for="tab in tabs"
              :key="tab.value"
              :value="tab.value"
              class="h-12 justify-start data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {{ tab.label }}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </Card>
      <Card class="ml-4 w-5/6 flex-auto p-8">
        <slot name="content"></slot>
      </Card>
    </div>

    <Teleport to="body">
      <div
        v-if="avatarPreviewOpen"
        class="fixed inset-0 z-[1000] flex items-center justify-center bg-black/45 p-6"
        @click.self="avatarPreviewOpen = false"
      >
        <div
          class="w-full max-w-[520px] rounded-lg bg-background p-4 shadow-xl"
        >
          <div class="mb-4 flex items-center justify-between">
            <span class="text-base font-semibold">头像预览</span>
            <button
              class="rounded-full p-1 text-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
              type="button"
              title="关闭"
              @click="avatarPreviewOpen = false"
            >
              <IconifyIcon icon="ant-design:close-outlined" class="size-4" />
            </button>
          </div>
          <div class="flex justify-center">
            <img
              class="max-h-[70vh] max-w-full rounded"
              :src="avatarSrc"
              alt="头像预览"
            />
          </div>
        </div>
      </div>
    </Teleport>
  </Page>
</template>
