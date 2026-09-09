<script setup lang="ts">
import type { Recordable } from '@vben/types';

import type { VbenFormSchema } from '#/adapter/form';
import type { CoreUserApi } from '#/api';

import { computed, onMounted, onUnmounted, ref } from 'vue';

import { ProfileBaseSetting } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { preferences } from '@vben/preferences';
import { useAccessStore, useUserStore } from '@vben/stores';

import { Avatar, Button, message } from 'ant-design-vue';

import {
  getUserInfoApi,
  getUserProfileApi,
  normalizeAccessCodes,
  updateUserProfileApi,
  uploadUserAvatarApi,
} from '#/api';
import ImageCropUpload from '#/components/image-crop-upload/index.vue';
import { $t } from '#/locales';

const profileBaseSettingRef = ref();
const accessStore = useAccessStore();
const userStore = useUserStore();
const userProfile = ref<CoreUserApi.UserProfile>();
const avatarBeforePreview = ref<string>();
const avatarPreviewing = ref(false);
const saving = ref(false);

const currentAvatar = computed(() => {
  return (
    userProfile.value?.avatar ||
    userStore.userInfo?.avatar ||
    preferences.app.defaultAvatar
  );
});

const roleOptions = computed(() => {
  const roles = userProfile.value?.roles ?? [];
  const roleNames = userProfile.value?.roleNames ?? [];

  return roles.map((role, index) => {
    const roleName = roleNames[index];
    return {
      label: roleName ? `${roleName} (${role})` : role,
      value: role,
    };
  });
});

const formSchema = computed((): VbenFormSchema[] => {
  return [
    {
      fieldName: 'nickname',
      component: 'Input',
      label: $t('profile.base.nickname'),
    },
    {
      fieldName: 'username',
      component: 'Input',
      componentProps: {
        disabled: true,
      },
      label: $t('profile.base.username'),
    },
    {
      fieldName: 'roles',
      component: 'Select',
      componentProps: {
        allowClear: false,
        disabled: true,
        mode: 'multiple',
        options: roleOptions.value,
      },
      label: $t('profile.base.roles'),
    },
    {
      fieldName: 'email',
      component: 'Input',
      label: $t('profile.base.email'),
    },
    {
      fieldName: 'phone',
      component: 'Input',
      label: $t('profile.base.phone'),
    },
    {
      fieldName: 'remark',
      component: 'Textarea',
      label: $t('profile.base.remark'),
    },
  ];
});

function toFormValues(data: CoreUserApi.UserProfile) {
  return {
    email: data.email,
    nickname: data.nickname,
    phone: data.phone,
    remark: data.remark,
    roles: data.roles ?? [],
    username: data.username,
  };
}

function syncUserStore(data: CoreUserApi.UserProfile) {
  userStore.setUserInfo({
    ...userStore.userInfo,
    avatar: data.avatar ?? userStore.userInfo?.avatar ?? '',
    homePath: data.homePath,
    nickname: data.nickname,
    roles: data.roles ?? [],
    userId: data.userId,
    username: data.username,
  });
}

function syncAvatarToUserStore(avatar?: string) {
  if (!userStore.userInfo && !userProfile.value) {
    return;
  }

  userStore.setUserInfo({
    ...userStore.userInfo,
    avatar: avatar ?? '',
    homePath: userStore.userInfo?.homePath ?? userProfile.value?.homePath,
    nickname: userStore.userInfo?.nickname ?? userProfile.value?.nickname,
    roles: userStore.userInfo?.roles ?? userProfile.value?.roles ?? [],
    userId: userStore.userInfo?.userId ?? userProfile.value?.userId ?? '',
    username: userStore.userInfo?.username ?? userProfile.value?.username ?? '',
  });
}

function syncAvatarPreview(avatar?: string) {
  if (userProfile.value) {
    userProfile.value = {
      ...userProfile.value,
      avatar,
    };
  }
  syncAvatarToUserStore(avatar);
}

async function refreshCurrentUserInfo() {
  const userInfo = await getUserInfoApi();
  userStore.setUserInfo(userInfo);
  accessStore.setAccessCodes(normalizeAccessCodes(userInfo.permissions));
}

function restoreAvatarPreview() {
  if (!avatarPreviewing.value) {
    return;
  }

  syncAvatarPreview(avatarBeforePreview.value);
  avatarBeforePreview.value = undefined;
  avatarPreviewing.value = false;
}

function handleAvatarPreviewChange(avatar: string) {
  avatarBeforePreview.value =
    userProfile.value?.avatar ?? userStore.userInfo?.avatar;
  avatarPreviewing.value = true;
  syncAvatarPreview(avatar);
}

function handleAvatarPreviewRestore() {
  restoreAvatarPreview();
}

async function handleAvatarUploadSuccess(payload: { url: string }) {
  const avatar = payload.url;

  if (userProfile.value && avatar) {
    const nextProfile = {
      ...userProfile.value,
      avatar,
    };
    userProfile.value = nextProfile;
    syncUserStore(nextProfile);
  }

  avatarBeforePreview.value = undefined;
  avatarPreviewing.value = false;
  await refreshCurrentUserInfo();
  message.success($t('profile.base.avatarUpdateSuccess'));
}

onMounted(async () => {
  const data = await getUserProfileApi();
  userProfile.value = data;
  await profileBaseSettingRef.value.getFormApi().setValues(toFormValues(data));
});

onUnmounted(() => {
  restoreAvatarPreview();
});

async function handleSubmit(values: Recordable<any>) {
  if (saving.value) {
    return;
  }

  saving.value = true;

  try {
    const data = await updateUserProfileApi({
      email: values.email,
      nickname: values.nickname,
      phone: values.phone,
      remark: values.remark,
    });

    userProfile.value = data;
    syncUserStore(data);
    await profileBaseSettingRef.value
      .getFormApi()
      .setValues(toFormValues(data));
    message.success($t('profile.base.basicUpdateSuccess'));
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <div>
    <div class="mb-6 flex items-center">
      <span class="w-24 shrink-0 text-right text-sm">
        {{ $t('profile.base.avatar') }}
      </span>
      <div class="ml-3">
        <div class="group relative size-[72px] overflow-hidden rounded-full">
          <Avatar :size="72" :src="currentAvatar" />
          <div
            class="absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/35 group-hover:opacity-100"
          >
            <ImageCropUpload
              aspect-ratio="1:1"
              preview-shape="circle"
              :allow-original-upload="true"
              :disabled="!userProfile"
              :image-types="['jpg', 'png', 'gif']"
              :modal-title="$t('profile.base.cropAvatar')"
              :type-error-message="$t('profile.base.avatarTypeError')"
              :upload-title="$t('profile.base.uploadAvatar')"
              :upload-request="uploadUserAvatarApi"
              @preview-change="handleAvatarPreviewChange"
              @preview-restore="handleAvatarPreviewRestore"
              @success="handleAvatarUploadSuccess"
            >
              <template #trigger="{ disabled, uploading }">
                <Button
                  class="!border-white/70 !bg-black/45 !text-white hover:!border-white hover:!bg-black/65"
                  :disabled="disabled"
                  :loading="uploading"
                  shape="circle"
                  size="small"
                  :title="$t('profile.base.changeAvatar')"
                  type="text"
                >
                  <template #icon>
                    <IconifyIcon icon="ant-design:upload-outlined" />
                  </template>
                </Button>
              </template>
            </ImageCropUpload>
          </div>
        </div>
      </div>
    </div>

    <ProfileBaseSetting
      ref="profileBaseSettingRef"
      :form-schema="formSchema"
      @submit="handleSubmit"
    />
  </div>
</template>
