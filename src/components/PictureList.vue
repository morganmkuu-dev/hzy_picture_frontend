<template>
  <div class="picture-list">
    <a-list
      :grid="{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4, xl: 5, xxl: 6 }"
      :data-source="dataList"
      :loading="loading"
    >
      <template #renderItem="{ item: picture }">
        <a-list-item>
          <a-card hoverable class="picture-card" @click="doClickPicture(picture)">
            <template #cover>
              <div class="picture-cover-wrapper">
                <img
                  class="main-image"
                  :alt="picture.name"
                  :src="picture.thumbnailUrl ?? picture.url"
                  loading="lazy"
                />

                <a-tag
                  v-if="showReviewStatus && picture.reviewStatus !== undefined"
                  class="review-badge"
                  :color="
                    picture.reviewStatus === 1
                      ? 'green'
                      : picture.reviewStatus === 2
                        ? 'red'
                        : 'orange'
                  "
                >
                  {{
                    picture.reviewStatus === 1
                      ? '通过'
                      : picture.reviewStatus === 2
                        ? '拒绝'
                        : '待审核'
                  }}
                </a-tag>
              </div>
            </template>

            <a-card-meta>
              <template #title>
                <div class="card-title">{{ picture.name }}</div>
              </template>
              <template #description>
                <div class="description-content">
                  <a-flex wrap="wrap" gap="small">
                    <a-tag color="warning" v-if="picture.category">{{ picture.category }}</a-tag>
                    <template v-if="picture.tags && picture.tags.length">
                      <a-tag v-for="tag in picture.tags" :key="tag">{{ tag }}</a-tag>
                    </template>
                    <span v-else-if="!picture.category" style="color: #bfbfbf; font-size: 11px"
                      >-</span
                    >
                  </a-flex>
                </div>
              </template>
            </a-card-meta>

            <template v-if="showOp" #actions>
              <a-tooltip title="以图搜图">
                <search-outlined key="search" @click.stop="doSearch(picture)" />
              </a-tooltip>

              <a-tooltip title="分享图片">
                <share-alt-outlined key="share" @click.stop="doShare(picture)" />
              </a-tooltip>

              <a-tooltip title="编辑图片">
                <edit-outlined v-if="canEdit" key="edit" @click.stop="doEdit(picture)" />
              </a-tooltip>

              <a-popconfirm
                title="确定要删除这张图片吗？"
                ok-text="确定"
                cancel-text="取消"
                @confirm="doDelete(picture)"
              >
                <a-tooltip title="删除图片">
                  <delete-outlined v-if="canDelete" key="delete" @click.stop />
                </a-tooltip>
              </a-popconfirm>
            </template>
          </a-card>
        </a-list-item>
      </template>
    </a-list>

    <ShareModal ref="shareModalRef" :link="shareLink" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ShareAltOutlined,
} from '@ant-design/icons-vue'
import { addShareCountUsingPost, deletePictureUsingPost } from '@/api/pictureController'
import ShareModal from '@/components/ShareModal.vue'
import { useWechatShare } from '@/utils/useWechatShare'

interface Props {
  dataList?: API.PictureVO[]
  loading?: boolean
  showOp?: boolean
  showReviewStatus?: boolean
  onReload?: () => void
  canEdit?: boolean
  canDelete?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  dataList: () => [],
  loading: false,
  showOp: false,
  showReviewStatus: false,
  canEdit: false,
  canDelete: false,
})

const router = useRouter()

const doClickPicture = (picture: API.PictureVO) => {
  router.push({ path: `/picture/${picture.id}` })
}

const doSearch = (picture: API.PictureVO) => {
  window.open(`/search_picture?pictureId=${picture.id}`)
}

const doEdit = (picture: API.PictureVO) => {
  router.push({
    path: '/add_picture',
    query: { id: picture.id, spaceId: picture.spaceId },
  })
}

const doDelete = async (picture: API.PictureVO) => {
  const id = picture.id
  if (!id) return
  const res = await deletePictureUsingPost({ id })
  if (res.data.code === 0) {
    message.success('删除成功')
    props?.onReload?.()
  } else {
    message.error('删除失败')
  }
}

const shareModalRef = ref()
const shareLink = ref<string>()

// ✨ 核心修复：引入全局响应式的防抖锁（必须写在 doShare 外面）
const isSharing = ref(false)

const doShare = async (picture: API.PictureVO) => {
  // 1. 物理防抖拦截：不仅拦截，还弹出警告
  if (isSharing.value) {
    message.warning('您点得太快了，请稍后再试')
    return
  }

  // 2. 上锁
  isSharing.value = true

  try {
    const link = `${window.location.origin}/picture/${picture.id}`
    shareLink.value = link

    if (shareModalRef.value) {
      shareModalRef.value.openModal()
    }

    const isWechat = /MicroMessenger/i.test(navigator.userAgent)

    // 严格分离微信环境和普通环境的数据打点
    if (isWechat) {
      useWechatShare({
        title: picture.name || '分享一张精美图片',
        desc: picture.introduction || '快来看看我在图库发现的宝藏图片！',
        link: link,
        imgUrl: picture.thumbnailUrl || picture.url,
        onSuccess: async () => {
          try {
            const res = await addShareCountUsingPost({ pictureId: picture.id })
            const code = res?.data?.code ?? res?.code
            const msg = res?.data?.message ?? res?.message
            if (code !== 0) {
              message.error(msg || '操作失败')
            }
          } catch (e: any) {
            message.error(e.message || '网络繁忙')
          }
        },
      })
    } else {
      // 非微信环境正常发起请求
      try {
        const res = await addShareCountUsingPost({ pictureId: picture.id })

        // ✨ 修复：不再静默吃掉错误，判断后端的 AOP 拦截状态码
        const code = res?.data?.code ?? res?.code
        const msg = res?.data?.message ?? res?.message

        if (code !== 0) {
          // 这里就能正常弹出“请求过于频繁”了
          message.error(msg || '操作失败')
        }
      } catch (error: any) {
        // ✨ 无论是代码抛出的 Error，还是 Axios 拦截器抛出的异常，都在这里兜底
        const errorMsg = error?.message || error?.data?.message || '请求过于频繁，请稍后再试'
        message.error(errorMsg)
      }
    }
  } finally {
    // 3. 3秒后解锁，允许下一次点击
    setTimeout(() => {
      isSharing.value = false
    }, 3000)
  }
}
</script>

<style scoped>
.picture-cover-wrapper {
  position: relative;
  padding-bottom: 66.67%;
  overflow: hidden;
  background: #f5f5f5;
  border-radius: 8px 8px 0 0;
}

.main-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.review-badge {
  position: absolute;
  top: 4px;
  left: 4px;
  z-index: 2;
  font-size: 11px;
  padding: 0 4px;
}

:deep(.ant-list-item) {
  height: 100%;
  padding-bottom: 0;
}

.picture-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-radius: 8px;
}

:deep(.ant-card-body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 10px 10px 4px 10px;
}

.card-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.description-content {
  margin-top: 4px;
  min-height: 28px;
  display: flex;
  align-items: flex-start;
}

.description-content :deep(.ant-space) {
  gap: 4px !important;
}

:deep(.ant-card-actions) {
  background: #fafafa;
  border-top: 1px solid #f0f0f0;
  padding: 4px 0;
}

:deep(.ant-card-actions > li > span) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 13px;
}
</style>
