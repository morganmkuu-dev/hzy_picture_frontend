<template>
  <a-modal
    class="image-out-painting"
    v-model:open="visible"
    title=" AI 智能扩图"
    :footer="false"
    width="800px"
    @cancel="closeModal"
  >
    <a-row :gutter="16">
      <a-col :span="12">
        <h4>原始图片</h4>
        <img v-if="picture?.url" :src="picture.url" :alt="picture.name" class="preview-img" />
      </a-col>
      <a-col :span="12">
        <h4>扩图结果</h4>
        <img v-if="resultImageUrl" :src="resultImageUrl" :alt="picture?.name" class="preview-img" />

        <div v-else-if="isPolling" class="state-wrapper">
          <a-spin tip="AI 正在疯狂作画中，请稍候..." />
        </div>

        <div v-else class="state-wrapper">
          <a-empty description="点击下方按钮开始生成" />
        </div>
      </a-col>
    </a-row>

    <div style="margin-top: 24px; margin-bottom: 24px">
      <a-alert message="AI 扩图参数限制" type="info" show-icon>
        <template #description>
          <div class="alert-description">
            <p>
              <strong>支持格式：</strong>JPG、JPEG、PNG、HEIF、WEBP、GIF
              <span class="sub-text">(扩图后会变为静图)</span>
            </p>
            <p><strong>图片大小：</strong>不超过 10MB</p>
            <p><strong>尺寸限制：</strong>长宽均需在 512 ~ 4096 像素之间</p>
          </div>
        </template>
      </a-alert>
    </div>

    <a-flex gap="16" justify="center">
      <a-button type="primary" ghost :loading="isPolling" @click="createTask">
        {{ isPolling ? '生成中...' : '开始生成' }}
      </a-button>
      <a-button type="primary" v-if="resultImageUrl" :loading="uploadLoading" @click="handleUpload">
        应用并保存结果
      </a-button>
    </a-flex>
  </a-modal>
</template>

<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import {
  createPictureOutPaintingTaskUsingPost,
  getPictureOutPaintingTaskUsingGet,
  uploadPictureByUrlUsingPost,
} from '@/api/pictureController'
import { message } from 'ant-design-vue'

interface Props {
  picture?: API.PictureVO
  spaceId?: number
  onSuccess?: (newPicture: API.PictureVO) => void
}

const props = defineProps<Props>()

const visible = ref(false)
const resultImageUrl = ref<string>()
const taskId = ref<string>()
const isPolling = ref(false)
const uploadLoading = ref(false)

// 打开弹窗
const openModal = () => {
  visible.value = true
  resultImageUrl.value = undefined
  taskId.value = undefined
  isPolling.value = false
}

// 关闭弹窗
const closeModal = () => {
  visible.value = false
  clearPolling()
}

// 暴露函数给父组件
defineExpose({
  openModal,
})

/**
 * 创建任务
 */
const createTask = async () => {
  if (!props.picture?.id) {
    message.warning('找不到原图片数据')
    return
  }

  // ✨ 优化 2：高级前端校验 - 严格按照官方文档拦截！
  const { picSize, picWidth, picHeight } = props.picture

  // 1. 校验图片大小 (不超过 10MB)
  if (picSize && picSize > 10 * 1024 * 1024) {
    message.warning('图片大小超过 10MB，无法进行扩图！')
    return
  }

  // 2. 校验图片尺寸 (512 ~ 4096 之间)
  if (picWidth && picHeight) {
    if (picWidth < 512 || picHeight < 512) {
      message.warning(`当前图片尺寸为 ${picWidth}x${picHeight}，长宽均不能低于 512 像素！`)
      return
    }
    if (picWidth > 4096 || picHeight > 4096) {
      message.warning(`当前图片尺寸为 ${picWidth}x${picHeight}，长宽均不能超过 4096 像素！`)
      return
    }
  }

  isPolling.value = true
  resultImageUrl.value = undefined

  try {
    const res = await createPictureOutPaintingTaskUsingPost({
      pictureId: props.picture.id,
      parameters: {
        xScale: 2,
        yScale: 2,
      },
    })

    if (res.data.code === 0 && res.data.data) {
      message.success('创建任务成功，AI 正在处理中...')
      taskId.value = res.data.data.output.taskId
      startPolling()
    } else {
      message.error('创建任务失败，' + res.data.message)
      isPolling.value = false
    }
  } catch (error) {
    message.error('请求失败，请检查网络')
    isPolling.value = false
  }
}

// 轮询定时器
let pollingTimer: ReturnType<typeof setInterval> | null = null

// 清理轮询定时器
const clearPolling = () => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
  isPolling.value = false
}

// 开始轮询
const startPolling = () => {
  if (!taskId.value) return

  pollingTimer = setInterval(async () => {
    try {
      const res = await getPictureOutPaintingTaskUsingGet({
        taskId: taskId.value,
      })

      if (res.data.code === 0 && res.data.data) {
        const taskResult = res.data.data.output
        if (taskResult.taskStatus === 'SUCCEEDED') {
          message.success('🎉 扩图成功！')
          resultImageUrl.value = taskResult.outputImageUrl
          clearPolling()
        } else if (taskResult.taskStatus === 'FAILED') {
          message.error('扩图任务处理失败')
          clearPolling()
        }
      }
    } catch (error) {
      console.error('轮询任务状态失败', error)
      message.error('检测任务状态失败，已停止重试')
      clearPolling()
    }
  }, 3000)
}

// 应用并保存结果
const handleUpload = async () => {
  uploadLoading.value = true
  try {
    const params: API.PictureUploadRequest = {
      fileUrl: resultImageUrl.value,
      spaceId: props.spaceId,
    }
    if (props.picture) {
      params.id = props.picture.id
    }
    const res = await uploadPictureByUrlUsingPost(params)

    if (res.data.code === 0 && res.data.data) {
      message.success('图片保存成功')
      props.onSuccess?.(res.data.data)
      closeModal()
    } else {
      message.error('图片保存失败，' + res.data.message)
    }
  } catch (error) {
    message.error('图片保存网络请求失败')
  } finally {
    uploadLoading.value = false
  }
}

// 清理定时器，避免内存泄漏
onUnmounted(() => {
  clearPolling()
})
</script>

<style scoped>
.image-out-painting {
  text-align: center;
}

.preview-img {
  max-width: 100%;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.state-wrapper {
  height: 100%;
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fafafa;
  border-radius: 8px;
  border: 1px dashed #d9d9d9;
}
.alert-description {
  margin-top: 8px; /* 和标题拉开一点呼吸感 */
}

.alert-description p {
  margin-bottom: 4px; /* 控制每一行的间距，比默认的 <p> 标签更紧凑 */
  line-height: 1.5;
}

.alert-description p:last-child {
  margin-bottom: 0; /* 最后一行去掉底部边距 */
}

.alert-description .sub-text {
  font-size: 12px;
  color: #8c8c8c; /* 让括号里的补充说明颜色变灰，弱化视觉层级 */
}
</style>
