<template>
  <div class="image-cropper">
    <div class="cropper-container">
      <vue-cropper
        ref="cropperRef"
        :img="crossOriginImageUrl"
        :autoCrop="true"
        :fixedBox="false"
        :centerBox="true"
        :canMoveBox="true"
        :info="true"
        outputType="png"
      />
    </div>

    <div class="image-edit-actions" v-if="isTeamSpace" style="margin-bottom: 16px">
      <a-space>
        <a-button v-if="editingUser" disabled> {{ editingUser.userName }} 正在编辑</a-button>
        <a-button v-if="canEnterEdit" type="primary" ghost @click="enterEdit">进入编辑</a-button>
        <a-button v-if="canExitEdit" danger ghost @click="exitEdit">退出编辑</a-button>
      </a-space>
    </div>

    <div class="image-cropper-actions">
      <a-space>
        <a-button @click="rotateLeft" :disabled="!canEdit">
          <template #icon><RotateLeftOutlined /></template>
          向左
        </a-button>
        <a-button @click="rotateRight" :disabled="!canEdit">
          <template #icon><RotateRightOutlined /></template>
          向右
        </a-button>
        <a-button @click="changeScale(1)" :disabled="!canEdit">
          <template #icon><ZoomInOutlined /></template>
          放大
        </a-button>
        <a-button @click="changeScale(-1)" :disabled="!canEdit">
          <template #icon><ZoomOutOutlined /></template>
          缩小
        </a-button>
        <a-button type="primary" :loading="loading" @click="handleConfirm" :disabled="!canEdit">
          <template #icon><CheckOutlined /></template>
          确认裁剪
        </a-button>
      </a-space>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { message } from 'ant-design-vue'
import {
  RotateLeftOutlined,
  RotateRightOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  CheckOutlined,
} from '@ant-design/icons-vue'
import { storeToRefs } from 'pinia'
import 'vue-cropper/dist/index.css'
import { VueCropper } from 'vue-cropper'

import { useLoginUserStore } from '@/stores/useLoginUserStore'
import PictureEditWebSocket from '@/utils/pictureEditWebSocket'
import { PICTURE_EDIT_ACTION_ENUM, PICTURE_EDIT_MESSAGE_TYPE_ENUM } from '@/constants/picture'
import { SPACE_TYPE_ENUM } from '@/constants/space'

interface Props {
  imageUrl?: string
  picture?: API.PictureVO
  spaceId?: number
  space?: API.SpaceVO
  visible?: boolean
  onSuccess?: (newPicture: API.PictureVO) => void
}

const props = withDefaults(defineProps<Props>(), {
  visible: true,
})

const emit = defineEmits(['confirm', 'close', 'refresh'])

// --- 基础状态 ---
const cropperRef = ref()
const loading = ref(false)

const loginUserStore = useLoginUserStore()
const { loginUser } = storeToRefs(loginUserStore)

// 是否为团队空间
const isTeamSpace = computed(() => {
  return props.space?.spaceType === SPACE_TYPE_ENUM.TEAM
})

// 跨域图片 URL 处理
const crossOriginImageUrl = computed(() => {
  if (!props.imageUrl) return ''
  const separator = props.imageUrl.includes('?') ? '&' : '?'
  return `${props.imageUrl}${separator}t=${new Date().getTime()}`
})

// --- 协同编辑相关状态 ---
const editingUser = ref<API.UserVO>()
let websocket: PictureEditWebSocket | null = null

// 没有用户正在编辑中，可进入编辑
const canEnterEdit = computed(() => !editingUser.value)

// 可以编辑 (非团队空间默认可操作，团队空间需校验本人持有编辑权)
const canEdit = computed(() => {
  if (!isTeamSpace.value) return true
  return editingUser.value?.id === loginUser.value?.id
})

// 必须有编辑权才能退出
const canExitEdit = computed(() => {
  return editingUser.value?.id === loginUser.value?.id
})

// --- WebSocket 核心逻辑 ---
const initWebsocket = () => {
  const pictureId = props.picture?.id
  if (!pictureId) return

  if (websocket) {
    websocket.disconnect()
  }

  websocket = new PictureEditWebSocket(pictureId)
  websocket.connect()

  websocket.on(PICTURE_EDIT_MESSAGE_TYPE_ENUM.INFO, (msg) => message.info(msg.message))
  websocket.on(PICTURE_EDIT_MESSAGE_TYPE_ENUM.ERROR, (msg) => message.error(msg.message))

  websocket.on(PICTURE_EDIT_MESSAGE_TYPE_ENUM.ENTER_EDIT, (msg) => {
    message.info(msg.message)
    editingUser.value = msg.user
  })

  websocket.on(PICTURE_EDIT_MESSAGE_TYPE_ENUM.EXIT_EDIT, (msg) => {
    message.info(msg.message)
    editingUser.value = undefined
    emit('refresh')
  })

  // 监听别人的实时操作
  websocket.on(PICTURE_EDIT_MESSAGE_TYPE_ENUM.EDIT_ACTION, (msg) => {
    if (!cropperRef.value) return

    switch (msg.editAction) {
      case PICTURE_EDIT_ACTION_ENUM.ROTATE_LEFT:
        cropperRef.value.rotateLeft()
        break
      case PICTURE_EDIT_ACTION_ENUM.ROTATE_RIGHT:
        cropperRef.value.rotateRight()
        break
      case PICTURE_EDIT_ACTION_ENUM.ZOOM_IN:
        cropperRef.value.changeScale(1)
        break
      case PICTURE_EDIT_ACTION_ENUM.ZOOM_OUT:
        cropperRef.value.changeScale(-1)
        break
    }
  })

  // ✨ 新增：监听后端推送的“状态快照” (Late Joiner 同步)
  websocket.on(PICTURE_EDIT_MESSAGE_TYPE_ENUM.SYNC_ACTION, (msg) => {
    console.log('收到图片状态同步消息：', msg)
    if (!cropperRef.value || !msg.editState) return

    // 静默同步，不需要每次都弹 message 打扰用户
    const { rotate = 0, zoom = 0 } = msg.editState

    // 瞬间补齐缺失的旋转操作
    for (let i = 0; i < Math.abs(rotate); i++) {
      if (rotate > 0) {
        cropperRef.value.rotateRight()
      } else {
        cropperRef.value.rotateLeft()
      }
    }

    // 瞬间补齐缺失的缩放操作 (每次缩放的步长保持与原组件一致，假设 1 为放大)
    for (let i = 0; i < Math.abs(zoom); i++) {
      if (zoom > 0) {
        cropperRef.value.changeScale(1)
      } else {
        cropperRef.value.changeScale(-1)
      }
    }
  })
}

// 合并冗余和冲突的 watcher，精准控制 WS 启停
watch(
  () => [props.picture?.id, props.visible, isTeamSpace.value],
  ([newId, newVisible, isTeam]) => {
    // 只有在：有图片ID + 弹窗开启 + 是团队空间 时，才建立连接
    if (newId && newVisible && isTeam) {
      initWebsocket()
    } else {
      // 否则断开清理
      if (websocket) {
        websocket.disconnect()
        websocket = null
      }
      editingUser.value = undefined
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (websocket) {
    websocket.disconnect()
  }
  editingUser.value = undefined
})

// --- 动作派发 ---

const enterEdit = () => {
  websocket?.sendMessage({ type: PICTURE_EDIT_MESSAGE_TYPE_ENUM.ENTER_EDIT })
}

const exitEdit = () => {
  websocket?.sendMessage({ type: PICTURE_EDIT_MESSAGE_TYPE_ENUM.EXIT_EDIT })
}

const editAction = (action: string) => {
  websocket?.sendMessage({
    type: PICTURE_EDIT_MESSAGE_TYPE_ENUM.EDIT_ACTION,
    editAction: action,
  })
}

const rotateLeft = () => {
  cropperRef.value?.rotateLeft()
  editAction(PICTURE_EDIT_ACTION_ENUM.ROTATE_LEFT)
}

const rotateRight = () => {
  cropperRef.value?.rotateRight()
  editAction(PICTURE_EDIT_ACTION_ENUM.ROTATE_RIGHT)
}

const changeScale = (num: number) => {
  cropperRef.value?.changeScale(num)
  editAction(num > 0 ? PICTURE_EDIT_ACTION_ENUM.ZOOM_IN : PICTURE_EDIT_ACTION_ENUM.ZOOM_OUT)
}

// --- 最终裁剪提交 ---
const handleConfirm = () => {
  if (!cropperRef.value) return

  loading.value = true
  cropperRef.value.getCropBlob((blob: Blob) => {
    if (blob) {
      const originalName = props.picture?.name || 'cropped-image'
      const fileName = `${originalName}.png`
      const file = new File([blob], fileName, { type: blob.type })
      emit('confirm', file)
    } else {
      message.error('裁剪失败，请稍后重试')
    }
    loading.value = false
  })
}

const closeModal = () => {
  if (websocket) {
    websocket.disconnect()
  }
  editingUser.value = undefined
  emit('close')
}

defineExpose({
  closeModal,
})
</script>

<style scoped>
.image-cropper {
  text-align: center;
}

.cropper-container {
  height: 400px;
  margin-bottom: 16px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #f0f0f0;
}

.image-cropper-actions {
  display: flex;
  justify-content: center;
}
</style>
