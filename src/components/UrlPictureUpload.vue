<template>
  <div class="url-picture-upload">
    <a-input-group compact style="margin-bottom: 16px">
      <a-input
        v-model:value="fileUrl"
        style="width: calc(100% - 120px)"
        placeholder="请输入图片 URL"
        allow-clear
      />
      <a-button type="primary" :loading="loading" @click="handleUpload" style="width: 120px">
        提交
      </a-button>
    </a-input-group>
    <img v-if="picture?.url" :src="picture?.url" alt="picture" />
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { uploadPictureByUrlUsingPost } from '@/api/pictureController'

// 1. ✨ 修复：补充 spaceId 参数，并将类型统一改为 API.PictureVO
interface Props {
  picture?: API.PictureVO
  spaceId?: number | string // 支持 string，防止雪花 ID 精度丢失
  onSuccess?: (newRecord: API.PictureVO) => void
}
const props = defineProps<Props>()

const loading = ref<boolean>(false)
const fileUrl = ref<string>('')

/**
 * 提交并上传 URL
 */
const handleUpload = async () => {
  // 增加前置校验：防止用户输入空链接直接提交
  if (!fileUrl.value) {
    message.warning('请先输入图片 URL')
    return
  }

  loading.value = true
  try {
    const params: API.PictureUploadRequest = { fileUrl: fileUrl.value }

    // 如果是更新图片，带上图片 id
    if (props.picture?.id) {
      params.id = props.picture.id
    }

    // ✨ 核心修复：带上 spaceId！确保图片能上传到对应的私有空间
    if (props.spaceId) {
      params.spaceId = props.spaceId as any // 绕过 TS 校验，原样传递长字符串
    }

    const res = await uploadPictureByUrlUsingPost(params)

    if (res.data.code === 0 && res.data.data) {
      message.success('图片上传成功')
      // 将上传成功的图片信息传递给父组件
      props.onSuccess?.(res.data.data)
      fileUrl.value = '' // 上传成功后清空输入框
    } else {
      message.error('图片上传失败，' + (res.data.message || '未知错误'))
    }
  } catch (error) {
    console.error('上传接口请求异常:', error)
    message.error('网络或接口请求异常，图片上传失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.url-picture-upload :deep(.ant-upload) {
  width: 100% !important;
  height: 100% !important;
  min-height: 152px;
  min-width: 152px;
}

.url-picture-upload img {
  max-width: 100%;
  max-height: 480px;
  margin-top: 16px;
  border-radius: 8px;
}
</style>
