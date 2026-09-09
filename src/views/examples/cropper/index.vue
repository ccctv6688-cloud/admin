<script lang="ts" setup>
import type { UploadChangeParam } from 'ant-design-vue';

import { ref } from 'vue';

import { Page, VCropper } from '@vben/common-ui';

import {
  Button,
  Card,
  Input,
  InputNumber,
  message,
  Select,
  Upload,
} from 'ant-design-vue';

import { debugResponse } from '#/api/test';

const options = [
  { label: '1:1', value: '1:1' },
  { label: '16:9', value: '16:9' },
  { label: '不限制', value: '' },
];

interface DebugResponseForm {
  code?: number;
  httpStatus?: number;
  message?: string;
}

const cropperRef = ref<InstanceType<typeof VCropper>>();

const cropLoading = ref(false);
const debugLoading = ref(false);
const debugResponseForm = ref<DebugResponseForm>({
  code: 403,
  httpStatus: 403,
  message: '模拟权限不足',
});
const validAspectRatio = ref<string | undefined>('1:1');
const imgUrl = ref('');
const cropperImg = ref();

const selectImgFile = (event: UploadChangeParam) => {
  const file = event.fileList[0]?.originFileObj;
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    console.error('请上传图片文件');
    return;
  }

  const reader = new FileReader();
  reader.addEventListener('load', (e) => {
    imgUrl.value = e.target?.result as string;
  });
  reader.addEventListener('error', () => {
    console.error('Failed to read file');
  });

  reader.readAsDataURL(file);
};

const cropImage = async () => {
  if (!cropperRef.value) return;
  cropLoading.value = true;
  try {
    cropperImg.value = await cropperRef.value.getCropImage(
      'image/jpeg',
      0.92,
      'base64',
    );
  } catch (error) {
    console.error('图片裁剪失败:', error);
  } finally {
    cropLoading.value = false;
  }
};

function getDebugResponseParams() {
  const {
    code,
    httpStatus,
    message: responseMessage,
  } = debugResponseForm.value;

  return {
    code: typeof code === 'number' ? code : undefined,
    httpStatus: typeof httpStatus === 'number' ? httpStatus : undefined,
    message: responseMessage?.trim() || undefined,
  };
}

const onDebugResponse = async () => {
  debugLoading.value = true;

  try {
    await debugResponse(getDebugResponseParams());
    message.success('接口请求成功');
  } catch {
    // 错误提示统一由 src/api/request.ts 的响应拦截器处理。
  } finally {
    debugLoading.value = false;
  }
};

/**
 * 下载图片
 */
const downloadImage = () => {
  if (!cropperImg.value) return;

  const link = document.createElement('a');
  link.download = `cropped-image-${Date.now()}.png`;
  link.href = cropperImg.value;
  link.click();
};
</script>
<template>
  <Page
    title="VCropper 图片裁剪"
    description="VCropper是一个图片裁剪组件，提供基础的图片裁剪功能。"
  >
    <Card class="mb-4" title="响应调试">
      <div class="debug-response-form">
        <div class="debug-response-field">
          <label class="debug-response-label">HTTP 状态码</label>
          <InputNumber
            v-model:value="debugResponseForm.httpStatus"
            :max="599"
            :min="100"
            :precision="0"
            class="w-full"
            placeholder="403"
          />
        </div>
        <div class="debug-response-field">
          <label class="debug-response-label">业务 Code</label>
          <InputNumber
            v-model:value="debugResponseForm.code"
            :precision="0"
            class="w-full"
            placeholder="403"
          />
        </div>
        <div class="debug-response-field debug-response-message">
          <label class="debug-response-label">提示信息</label>
          <Input
            v-model:value="debugResponseForm.message"
            allow-clear
            placeholder="模拟权限不足"
          />
        </div>
        <Button
          :loading="debugLoading"
          class="debug-response-button"
          type="primary"
          @click="onDebugResponse"
        >
          发送请求
        </Button>
      </div>
    </Card>

    <Card>
      <div class="image-cropper-container">
        <div class="cropper-ratio-display">
          <label class="ratio-label">当前裁剪比例：</label>
          <Select
            class="w-24"
            v-model:value="validAspectRatio"
            :options="options"
          />
          <Upload
            :max-count="1"
            :show-upload-list="false"
            :before-upload="() => false"
            @change="selectImgFile"
          >
            <Button>上传图片</Button>
          </Upload>
        </div>

        <div v-if="imgUrl" class="cropper-main-wrapper">
          <VCropper
            ref="cropperRef"
            :img="imgUrl"
            :aspect-ratio="validAspectRatio"
            :width="600"
            :height="600"
          />

          <!-- 操作按钮组 -->
          <div class="cropper-btn-group">
            <Button :loading="cropLoading" @click="cropImage" type="primary">
              裁剪
            </Button>
            <Button v-if="cropperImg" @click="downloadImage" danger>
              下载图片
            </Button>
          </div>

          <!-- 裁剪预览 -->
          <img
            v-if="cropperImg"
            class="h-full w-80"
            :src="cropperImg"
            alt="裁剪预览"
          />
        </div>
      </div>
    </Card>
  </Page>
</template>
<style scoped>
/* 比例展示区域 */
.cropper-ratio-display {
  @apply my-2.5 flex items-center justify-start gap-4;
}

.ratio-label {
  @apply text-sm font-medium;
}

/* 主裁剪区域 */
.cropper-main-wrapper {
  @apply flex items-center gap-4;
}

.cropper-btn-group {
  @apply flex flex-col gap-2;
}

.debug-response-form {
  @apply grid grid-cols-1 items-end gap-4 md:grid-cols-[180px_180px_minmax(240px,1fr)_auto];
}

.debug-response-field {
  @apply flex flex-col gap-1.5;
}

.debug-response-label {
  @apply text-sm font-medium;
}

.debug-response-message {
  @apply min-w-0;
}

.debug-response-button {
  @apply w-full md:w-auto;
}
</style>
