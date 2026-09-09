<script setup lang="ts">
import type { UploadProps } from 'ant-design-vue';

import { computed, nextTick, onUnmounted, ref, watch } from 'vue';

import { VCropper } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, message, Modal, Tooltip, Upload } from 'ant-design-vue';

import { $t } from '#/locales';

type UploadSuccessPayload = {
  file: File;
  original: boolean;
  response: unknown;
  url: string;
};

interface Props {
  accept?: string;
  /** 是否允许不裁剪，直接上传原图。 */
  allowOriginalUpload?: boolean;
  allowedExtensions?: string[];
  allowedMimeTypes?: string[];
  /** 裁剪比例，例如 1:1、16:9、3:4。 */
  aspectRatio?: string;
  cropHeight?: number;
  cropWidth?: number;
  disabled?: boolean;
  /** 允许上传的图片类型，例如 ['jpg', 'png', 'gif', 'webp']。 */
  imageTypes?: string[];
  modalTitle?: string;
  modalWidth?: number;
  outputHeight?: number;
  outputMimeType?: 'image/jpeg' | 'image/png';
  outputQuality?: number;
  outputWidth?: number;
  /** 右侧预览形状：circle 圆形，square 方形。 */
  previewShape?: 'circle' | 'square';
  previewTitle?: string;
  requireUrl?: boolean;
  resolveUrl?: (response: unknown) => string | undefined;
  typeErrorMessage?: string;
  uploadRequest: (file: File) => Promise<unknown>;
  uploadTitle?: string;
}

defineOptions({
  name: 'ImageCropUpload',
});

const props = withDefaults(defineProps<Props>(), {
  accept: undefined,
  allowOriginalUpload: true,
  allowedExtensions: undefined,
  allowedMimeTypes: undefined,
  aspectRatio: '1:1',
  cropHeight: 420,
  cropWidth: 420,
  disabled: false,
  imageTypes: () => ['jpg', 'png', 'gif'],
  modalTitle: undefined,
  modalWidth: 680,
  outputHeight: 256,
  outputMimeType: 'image/png',
  outputQuality: 0.92,
  outputWidth: 256,
  previewShape: 'circle',
  previewTitle: undefined,
  requireUrl: true,
  resolveUrl: undefined,
  typeErrorMessage: undefined,
  uploadTitle: undefined,
});

const emit = defineEmits<{
  previewChange: [url: string];
  previewRestore: [];
  success: [payload: UploadSuccessPayload];
}>();

const cropperRef = ref<InstanceType<typeof VCropper>>();
const fileList = ref<UploadProps['fileList']>([]);
const cropImage = ref('');
const cropPreview = ref('');
const cropFileName = ref('');
const modalOpen = ref(false);
const selectedFile = ref<File>();
const pendingPreview = ref(false);
const uploading = ref(false);
const cropping = ref(false);
const originalUploading = ref(false);
const rotating = ref(false);

const busy = computed(() => {
  return (
    uploading.value ||
    cropping.value ||
    originalUploading.value ||
    rotating.value
  );
});

const uploadDisabled = computed(() => {
  return props.disabled || busy.value;
});

const outputExtension = computed(() => {
  return props.outputMimeType === 'image/jpeg' ? 'jpg' : 'png';
});

const normalizedImageTypes = computed(() => {
  const types = props.imageTypes
    .map((type) => {
      return type
        .trim()
        .replace(/^\./, '')
        .replace(/^image\//, '')
        .toLowerCase();
    })
    .filter(Boolean);

  return [...new Set(types.length > 0 ? types : ['jpg', 'png', 'gif'])];
});

const effectiveAllowedExtensions = computed(() => {
  if (props.allowedExtensions?.length) {
    return props.allowedExtensions.map((extension) => {
      return extension.trim().replace(/^\./, '').toLowerCase();
    });
  }

  const aliases: Record<string, string[]> = {
    jpeg: ['jpg', 'jpeg'],
    jpg: ['jpg', 'jpeg'],
  };

  return [
    ...new Set(
      normalizedImageTypes.value.flatMap((type) => {
        return aliases[type] ?? [type];
      }),
    ),
  ];
});

const effectiveAllowedMimeTypes = computed(() => {
  if (props.allowedMimeTypes?.length) {
    return props.allowedMimeTypes.map((type) => type.trim().toLowerCase());
  }

  const mimeTypeMap: Record<string, string[]> = {
    bmp: ['image/bmp'],
    gif: ['image/gif'],
    jpeg: ['image/jpeg'],
    jpg: ['image/jpeg'],
    png: ['image/png'],
    svg: ['image/svg+xml'],
    webp: ['image/webp'],
  };

  return [
    ...new Set(
      normalizedImageTypes.value.flatMap((type) => {
        return mimeTypeMap[type] ?? [`image/${type}`];
      }),
    ),
  ];
});

const uploadAccept = computed(() => {
  if (props.accept) {
    return props.accept;
  }

  return [
    ...effectiveAllowedExtensions.value.map((extension) => `.${extension}`),
    ...effectiveAllowedMimeTypes.value,
  ].join(',');
});

const previewClass = computed(() => {
  return [
    'size-24 border border-border object-cover',
    props.previewShape === 'circle' ? 'rounded-full' : 'rounded-md',
  ];
});

const modalTitle = computed(() => {
  return props.modalTitle ?? $t('profile.imageCropUpload.modalTitle');
});

const previewTitle = computed(() => {
  return props.previewTitle ?? $t('profile.imageCropUpload.previewTitle');
});

const uploadTitle = computed(() => {
  return props.uploadTitle ?? $t('profile.imageCropUpload.upload');
});

const typeErrorMessage = computed(() => {
  return (
    props.typeErrorMessage ??
    $t('profile.imageCropUpload.typeErrorWithTypes', [
      normalizedImageTypes.value.join(', '),
    ])
  );
});

const previewAlt = computed(() => {
  return $t('profile.imageCropUpload.previewAlt');
});

let cropPreviewTimer: number | undefined;

function resolveUploadUrl(response: unknown) {
  const customUrl = props.resolveUrl?.(response);
  if (customUrl) {
    return customUrl;
  }

  if (typeof response === 'string') {
    return response;
  }

  if (!response || typeof response !== 'object') {
    return '';
  }

  const result = response as Record<string, unknown>;
  const avatar = result.avatar;
  const fileUrl = result.fileUrl;
  const url = result.url;

  if (typeof avatar === 'string') {
    return avatar;
  }

  if (typeof url === 'string') {
    return url;
  }

  return typeof fileUrl === 'string' ? fileUrl : '';
}

function revokeCropImage() {
  if (cropImage.value) {
    URL.revokeObjectURL(cropImage.value);
  }
  cropImage.value = '';
  cropPreview.value = '';
  cropFileName.value = '';
}

function replaceCropImage(url: string) {
  if (cropImage.value) {
    URL.revokeObjectURL(cropImage.value);
  }

  cropImage.value = url;
  cropPreview.value = '';
}

function validateFile(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (
    !effectiveAllowedMimeTypes.value.includes(file.type.toLowerCase()) &&
    !effectiveAllowedExtensions.value.includes(extension ?? '')
  ) {
    message.error(typeErrorMessage.value);
    fileList.value = [];
    return false;
  }

  return true;
}

function resetState(restorePreview = false) {
  modalOpen.value = false;
  fileList.value = [];
  selectedFile.value = undefined;

  if (restorePreview && pendingPreview.value) {
    emit('previewRestore');
  }

  pendingPreview.value = false;
  revokeCropImage();
}

const beforeUpload: UploadProps['beforeUpload'] = async (file) => {
  const rawFile = file as File;

  if (!validateFile(rawFile)) {
    return false;
  }

  revokeCropImage();
  selectedFile.value = rawFile;
  cropFileName.value = rawFile.name.replace(/\.[^.]+$/, '') || 'image';
  cropImage.value = URL.createObjectURL(rawFile);
  pendingPreview.value = true;
  emit('previewChange', cropImage.value);
  modalOpen.value = true;
  void nextTick().then(() => queueRefreshCropPreview());

  return false;
};

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image), { once: true });
    image.addEventListener(
      'error',
      () => reject(new Error('Image load failed')),
      {
        once: true,
      },
    );
    image.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
) {
  return new Promise<Blob>((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(blob || new Blob([], { type }));
      },
      type,
      quality,
    );
  });
}

async function rotateImageRight(file: File, url: string) {
  const image = await loadImage(url);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context || width <= 0 || height <= 0) {
    throw new Error('Image rotation failed');
  }

  canvas.width = height;
  canvas.height = width;
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(Math.PI / 2);
  context.drawImage(image, -width / 2, -height / 2, width, height);

  const blob = await canvasToBlob(
    canvas,
    props.outputMimeType,
    props.outputQuality,
  );

  if (blob.size === 0) {
    throw new Error('Image rotation failed');
  }

  return new File(
    [blob],
    `${cropFileName.value || file.name.replace(/\.[^.]+$/, '') || 'image'}.${
      outputExtension.value
    }`,
    {
      type: props.outputMimeType,
    },
  );
}

async function handleRotateRight() {
  if (!selectedFile.value || !cropImage.value || busy.value) {
    return;
  }

  rotating.value = true;

  try {
    const rotatedFile = await rotateImageRight(
      selectedFile.value,
      cropImage.value,
    );
    const rotatedUrl = URL.createObjectURL(rotatedFile);
    selectedFile.value = rotatedFile;
    replaceCropImage(rotatedUrl);
    await nextTick();
    queueRefreshCropPreview();
  } catch {
    message.error($t('profile.imageCropUpload.rotateError'));
  } finally {
    rotating.value = false;
  }
}

async function refreshCropPreview() {
  if (!cropperRef.value || !cropImage.value) {
    return;
  }

  try {
    const preview = await cropperRef.value.getCropImage(
      'image/png',
      0.92,
      'base64',
      96,
      96,
    );

    if (typeof preview === 'string') {
      cropPreview.value = preview;
    }
  } catch {
    cropPreview.value = '';
  }
}

function queueRefreshCropPreview() {
  if (!modalOpen.value) {
    return;
  }

  if (cropPreviewTimer) {
    window.clearTimeout(cropPreviewTimer);
  }

  cropPreviewTimer = window.setTimeout(() => {
    void refreshCropPreview();
  }, 80);
}

function removePreviewListeners() {
  document.removeEventListener('mouseup', queueRefreshCropPreview);
  document.removeEventListener('touchend', queueRefreshCropPreview);

  if (cropPreviewTimer) {
    window.clearTimeout(cropPreviewTimer);
    cropPreviewTimer = undefined;
  }
}

function handleCancel() {
  if (busy.value) {
    return;
  }

  resetState(true);
}

async function uploadFile(file: File, original: boolean) {
  uploading.value = true;

  try {
    const response = await props.uploadRequest(file);
    const url = resolveUploadUrl(response);

    if (props.requireUrl && !url) {
      message.error($t('profile.imageCropUpload.missingUrl'));
      return false;
    }

    emit('success', {
      file,
      original,
      response,
      url,
    });
    return true;
  } catch {
    return false;
  } finally {
    uploading.value = false;
    fileList.value = [];
  }
}

async function handleOriginalUpload() {
  if (!selectedFile.value) {
    return;
  }

  originalUploading.value = true;

  try {
    const uploaded = await uploadFile(selectedFile.value, true);
    if (uploaded) {
      resetState();
    }
  } finally {
    originalUploading.value = false;
  }
}

async function handleCropUpload() {
  if (!cropperRef.value) {
    return;
  }

  cropping.value = true;

  try {
    const croppedBlob = await cropperRef.value.getCropImage(
      props.outputMimeType,
      props.outputQuality,
      'blob',
      props.outputWidth,
      props.outputHeight,
    );

    if (!(croppedBlob instanceof Blob) || croppedBlob.size === 0) {
      message.error($t('profile.imageCropUpload.cropError'));
      return;
    }

    const croppedFile = new File(
      [croppedBlob],
      `${cropFileName.value || 'image'}.${outputExtension.value}`,
      {
        type: props.outputMimeType,
      },
    );

    const uploaded = await uploadFile(croppedFile, false);
    if (uploaded) {
      resetState();
    }
  } catch {
    message.error($t('profile.imageCropUpload.cropError'));
  } finally {
    cropping.value = false;
  }
}

watch(modalOpen, (open) => {
  if (open) {
    document.addEventListener('mouseup', queueRefreshCropPreview);
    document.addEventListener('touchend', queueRefreshCropPreview);
    void nextTick().then(() => queueRefreshCropPreview());
    return;
  }

  removePreviewListeners();
});

onUnmounted(() => {
  removePreviewListeners();
  resetState(true);
});
</script>

<template>
  <Upload
    v-model:file-list="fileList"
    :accept="uploadAccept"
    :before-upload="beforeUpload"
    :disabled="uploadDisabled"
    :max-count="1"
    :show-upload-list="false"
  >
    <slot name="trigger" :disabled="uploadDisabled" :uploading="busy">
      <Button :disabled="uploadDisabled" :loading="busy">
        <template #icon>
          <IconifyIcon icon="ant-design:upload-outlined" />
        </template>
        {{ uploadTitle }}
      </Button>
    </slot>
  </Upload>

  <Modal
    v-model:open="modalOpen"
    centered
    destroy-on-close
    :keyboard="!busy"
    :mask-closable="false"
    :title="modalTitle"
    :width="props.modalWidth"
    @cancel="handleCancel"
  >
    <div class="grid gap-5 md:grid-cols-[minmax(0,1fr)_132px]">
      <div class="flex min-w-0 justify-center">
        <VCropper
          v-if="cropImage"
          ref="cropperRef"
          :aspect-ratio="props.aspectRatio"
          :height="props.cropHeight"
          :img="cropImage"
          :width="props.cropWidth"
        />
      </div>

      <div class="flex flex-col items-center justify-center gap-4">
        <div class="text-sm font-medium">{{ previewTitle }}</div>
        <img
          v-if="cropImage"
          :alt="previewAlt"
          :class="previewClass"
          :src="cropPreview || cropImage"
        />
      </div>
    </div>

    <template #footer>
      <Tooltip :title="$t('profile.imageCropUpload.rotateRight')">
        <Button
          :disabled="busy"
          :loading="rotating"
          shape="circle"
          @click="handleRotateRight"
        >
          <template #icon>
            <IconifyIcon icon="ant-design:rotate-right-outlined" />
          </template>
        </Button>
      </Tooltip>
      <Button :disabled="busy" @click="handleCancel">
        {{ $t('profile.imageCropUpload.cancel') }}
      </Button>
      <Button
        v-if="props.allowOriginalUpload"
        :disabled="cropping || uploading"
        :loading="originalUploading"
        @click="handleOriginalUpload"
      >
        {{ $t('profile.imageCropUpload.originalUpload') }}
      </Button>
      <Button
        :disabled="originalUploading || uploading"
        :loading="cropping || uploading"
        type="primary"
        @click="handleCropUpload"
      >
        {{ uploadTitle }}
      </Button>
    </template>
  </Modal>
</template>
