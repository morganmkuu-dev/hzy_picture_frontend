<template>
  <div id="pictureDetailPage">
    <a-row :gutter="[24, 24]">
      <a-col :sm="24" :md="16" :xl="18">
        <a-card class="image-preview-card" :bordered="false">
          <div class="image-wrapper">
            <a-image :src="picture.url" class="main-image" />

            <div class="share-btn-container">
              <a-tooltip title="分享图片" placement="bottom">
                <a-button class="float-share-btn" shape="circle" size="large" @click="doShare">
                  <template #icon>
                    <ShareAltOutlined />
                  </template>
                </a-button>
              </a-tooltip>
            </div>
          </div>
        </a-card>
      </a-col>

      <a-col :sm="24" :md="8" :xl="6">
        <a-card title="图片信息" :bordered="false" class="info-card">
          <div class="author-info">
            <a-avatar :size="48" :src="picture.user?.userAvatar" />
            <div class="author-text">
              <div class="author-name">{{ picture.user?.userName ?? '匿名用户' }}</div>
              <div class="author-desc">图片发布者</div>
            </div>
          </div>

          <a-divider />

          <a-descriptions :column="1" size="small" :labelStyle="{ color: '#8c8c8c' }">
            <a-descriptions-item label="名称">
              <strong style="color: #262626">{{ picture.name ?? '未命名' }}</strong>
            </a-descriptions-item>
            <a-descriptions-item label="简介">
              {{ picture.introduction ?? '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="分类">
              <a-tag color="blue">{{ picture.category ?? '默认' }}</a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="标签">
              <a-space wrap>
                <a-tag v-for="tag in picture.tags" :key="tag">{{ tag }}</a-tag>
              </a-space>
            </a-descriptions-item>
            <a-descriptions-item label="格式">
              {{ picture.picFormat ?? '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="尺寸">
              {{ picture.picWidth ?? '-' }} × {{ picture.picHeight ?? '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="宽高比">
              {{ picture.picScale ?? '-' }}
            </a-descriptions-item>
            <a-descriptions-item label="大小">
              {{ formatSize(picture.picSize) }}
            </a-descriptions-item>
            <a-descriptions-item label="主色调">
              <a-space>
                {{ picture.picColor ?? '-' }}
                <div
                  v-if="picture.picColor"
                  :style="{
                    backgroundColor: toHexColor(picture.picColor),
                    width: '16px',
                    height: '16px',
                    borderRadius: '2px',
                    border: '1px solid #e8e8e8',
                  }"
                />
              </a-space>
            </a-descriptions-item>

            <template v-if="isAdmin">
              <a-descriptions-item label="审核状态">
                <a-tag
                  :color="
                    picture.reviewStatus === PIC_REVIEW_STATUS_ENUM.PASS
                      ? 'green'
                      : picture.reviewStatus === PIC_REVIEW_STATUS_ENUM.REJECT
                        ? 'red'
                        : 'orange'
                  "
                >
                  {{
                    picture.reviewStatus === PIC_REVIEW_STATUS_ENUM.PASS
                      ? '通过'
                      : picture.reviewStatus === PIC_REVIEW_STATUS_ENUM.REJECT
                        ? '拒绝'
                        : '待审核'
                  }}
                </a-tag>
              </a-descriptions-item>
              <a-descriptions-item label="审核信息" v-if="picture.reviewMessage">
                {{ picture.reviewMessage }}
              </a-descriptions-item>
            </template>
          </a-descriptions>

          <div class="action-bar">
            <a-button type="primary" size="large" block @click="doDownload">
              免费下载
              <template #icon>
                <DownloadOutlined />
              </template>
            </a-button>

            <a-space v-if="canEdit || canDelete" class="manage-actions" :size="16">
              <a-button v-if="canEdit" type="default" block @click="doEdit">
                编辑
                <template #icon>
                  <EditOutlined />
                </template>
              </a-button>

              <a-popconfirm
                v-if="canDelete"
                title="确定要删除这张图片吗？"
                ok-text="确定"
                cancel-text="取消"
                :overlayStyle="{ width: 'max-content' }"
                @confirm="doDelete"
              >
                <a-button danger block>
                  删除
                  <template #icon>
                    <DeleteOutlined />
                  </template>
                </a-button>
              </a-popconfirm>
            </a-space>

            <a-space v-if="isAdmin" class="manage-actions" :size="16" style="margin-top: 8px">
              <a-button
                v-if="picture.reviewStatus !== PIC_REVIEW_STATUS_ENUM.PASS"
                type="primary"
                ghost
                block
                @click="openReviewModal(PIC_REVIEW_STATUS_ENUM.PASS)"
              >
                审核通过
              </a-button>

              <a-button
                v-if="picture.reviewStatus !== PIC_REVIEW_STATUS_ENUM.REJECT"
                danger
                ghost
                block
                @click="openReviewModal(PIC_REVIEW_STATUS_ENUM.REJECT)"
              >
                审核拒绝
              </a-button>
            </a-space>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <a-modal
      v-model:open="reviewModalVisible"
      :title="reviewAction === PIC_REVIEW_STATUS_ENUM.PASS ? '审核通过' : '审核拒绝'"
      :maskStyle="{ backgroundColor: 'transparent' }"
      ok-text="确定"
      cancel-text="取消"
      @ok="handleReviewConfirm"
    >
      <a-form layout="vertical">
        <a-form-item label="审核信息/原因">
          <a-textarea
            v-model:value="reviewMessage"
            placeholder="请输入审核原因"
            :rows="4"
            allow-clear
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <ShareModal ref="shareModalRef" :link="shareLink" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import {
  EditOutlined,
  DeleteOutlined,
  DownloadOutlined,
  ShareAltOutlined,
} from '@ant-design/icons-vue'

// API 与 工具
import {
  deletePictureUsingPost,
  getPictureVoByIdUsingGet,
  doPictureReviewUsingPost,
  addViewCountUsingPost,
  addShareCountUsingPost,
} from '@/api/pictureController'
import { PIC_REVIEW_STATUS_ENUM } from '@/constants/picture'
import { SPACE_PERMISSION_ENUM } from '@/constants/space'
import { useLoginUserStore } from '@/stores/useLoginUserStore'
import { downloadImage, formatSize, toHexColor } from '@/utils'

// ✨ 引入最新的 Hook
import { useWechatShare } from '@/utils/useWechatShare'
import ShareModal from '@/components/ShareModal.vue'

// --- 基础状态 ---
const props = defineProps<{ id: string | number }>()
const picture = ref<API.PictureVO>({})
const router = useRouter()

const loginUserStore = useLoginUserStore()
const { loginUser } = storeToRefs(loginUserStore)
const isAdmin = computed(() => loginUser.value?.userRole === 'admin')

// ✨ 初始化微信分享 Hook
const { initShare } = useWechatShare()

// --- 权限相关逻辑 ---
function createPermissionChecker(permission: string) {
  return computed(() => {
    return (picture.value.permissionList ?? []).includes(permission)
  })
}
const canEdit = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_EDIT)
const canDelete = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_DELETE)

// --- 数据加载 ---
const fetchPictureDetail = async () => {
  try {
    const res = await getPictureVoByIdUsingGet({ id: props.id })
    if (res.data.code === 0 && res.data.data) {
      const data = res.data.data

      if (typeof data.tags === 'string') {
        try {
          data.tags = JSON.parse(data.tags || '[]')
        } catch (e) {
          data.tags = []
        }
      }

      picture.value = data

      // ✨ 获取到图片详情后，立即初始化微信分享卡片内容
      const isWechat = /MicroMessenger/i.test(navigator.userAgent)
      if (isWechat) {
        initShare({
          title: data.name || '分享一张精美图片',
          desc: data.introduction || '快来看看我在星云智图发现的宝藏图片！',
          link: `${window.location.origin}/picture/${data.id}`,
          imgUrl: data.thumbnailUrl || data.url,
          onConfigSuccess: () => {
            // 仅作为调试日志，不需要在这里做分享埋点
            console.log('当前图片的微信分享卡片已准备就绪')
          },
        })
      }
    } else {
      message.error('获取图片详情失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('获取图片详情失败：' + e.message)
  }

  // 记录浏览量
  try {
    await addViewCountUsingPost({ pictureId: props.id })
  } catch (e) {
    console.error('记录浏览次数失败', e)
  }
}

onMounted(() => {
  fetchPictureDetail()
})

// --- 基础操作 (编辑/删除/下载) ---
const doEdit = () => {
  // 携带基础的图片 id
  let editUrl = `/add_picture?id=${picture.value.id}`

  // 如果图片属于某个空间，必须把 spaceId 带上
  if (picture.value.spaceId) {
    editUrl += `&spaceId=${picture.value.spaceId}`
  }

  router.push(editUrl)
}

const doDelete = async () => {
  const id = picture.value.id
  if (!id) return
  try {
    const res = await deletePictureUsingPost({ id })
    if (res.data.code === 0) {
      message.success('删除成功')
      router.replace('/')
    } else {
      message.error('删除失败，' + res.data.message)
    }
  } catch (error) {
    message.error('删除请求失败')
  }
}

const doDownload = () => {
  downloadImage(picture.value.url)
}

// --- 审核逻辑 ---
const reviewModalVisible = ref(false)
const reviewAction = ref<number>(PIC_REVIEW_STATUS_ENUM.PASS)
const reviewMessage = ref<string>('')

const openReviewModal = (status: number) => {
  reviewAction.value = status
  reviewMessage.value =
    status === PIC_REVIEW_STATUS_ENUM.PASS ? '管理员操作通过' : '图片不符合要求，管理员拒绝'
  reviewModalVisible.value = true
}

const handleReviewConfirm = async () => {
  const id = picture.value.id
  if (!id) return
  try {
    const res = await doPictureReviewUsingPost({
      id,
      reviewStatus: reviewAction.value,
      reviewMessage: reviewMessage.value,
    })
    if (res.data.code === 0) {
      message.success('审核操作成功')
      reviewModalVisible.value = false
      if (reviewAction.value === PIC_REVIEW_STATUS_ENUM.REJECT) {
        router.replace('/')
      } else {
        picture.value.reviewStatus = reviewAction.value
        picture.value.reviewMessage = reviewMessage.value
      }
    } else {
      message.error('审核操作失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('审核请求失败：' + e.message)
  }
}

// --- 分享逻辑 ---
const shareModalRef = ref()
const shareLink = ref<string>()

// 全局防抖锁
const isSharing = ref(false)

const doShare = async () => {
  // 1. 前端物理防抖
  if (isSharing.value) {
    message.warning('您点得太快了，请稍后再试')
    return
  }

  // 2. 上锁
  isSharing.value = true

  try {
    const link = `${window.location.origin}/picture/${picture.value.id}`
    shareLink.value = link

    // 弹出内部的分享弹窗 (复制链接/海报等)
    if (shareModalRef.value) {
      shareModalRef.value.openModal()
    }

    const isWechat = /MicroMessenger/i.test(navigator.userAgent)
    if (isWechat) {
      message.info('点击右上角，将图片分享给朋友吧！')
    }

    // ✨ 统一触发分享埋点（只要点击了分享按钮，无论是复制链接还是唤起微信提示，都记作一次分享）
    try {
      const res = await addShareCountUsingPost({ pictureId: picture.value.id })
      const responseData = res?.data || res
      if (responseData && responseData.code !== 0) {
        console.warn('记录分享次数异常:', responseData.message)
      }
    } catch (error: any) {
      console.warn('记录分享次数请求失败', error)
    }
  } finally {
    // 3. 解锁冷却时间
    setTimeout(() => {
      isSharing.value = false
    }, 3000)
  }
}
</script>

<style scoped>
#pictureDetailPage {
  padding: 16px 0;
}

.image-preview-card {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}
.image-preview-card :deep(.ant-card-body) {
  padding: 0;
}

.image-wrapper {
  position: relative;
  background-color: #f0f2f5;
  background-image: radial-gradient(#e5e7eb 1px, transparent 1px);
  background-size: 20px 20px;
  min-height: 480px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.image-wrapper :deep(img) {
  width: 100%;
  height: 100%;
  max-height: 600px;
  object-fit: contain;
}

.share-btn-container {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
}

.float-share-btn {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  opacity: 0.8;
  transition: all 0.3s;
}

.float-share-btn:hover {
  opacity: 1;
  transform: scale(1.05);
}

.info-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.author-info {
  display: flex;
  align-items: center;
  gap: 12px;
}
.author-text {
  display: flex;
  flex-direction: column;
}
.author-name {
  font-size: 16px;
  font-weight: 600;
  color: #262626;
}
.author-desc {
  font-size: 13px;
  color: #8c8c8c;
}

.action-bar {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.manage-actions {
  display: flex;
  width: 100%;
}
.manage-actions :deep(.ant-space-item) {
  flex: 1;
}
</style>
