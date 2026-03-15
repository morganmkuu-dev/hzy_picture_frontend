<template>
  <div id="spaceDetailPage">
    <a-typography-title :level="2" style="margin-bottom: 24px">
      {{ space.spaceName || '空间详情' }}
      <span
        v-if="space.spaceType !== undefined"
        style="font-size: 16px; color: #8c8c8c; font-weight: normal"
      >
        （{{ SPACE_TYPE_MAP[space.spaceType] }}）
      </span>
    </a-typography-title>

    <a-row :gutter="[24, 24]">
      <a-col :sm="24" :md="16" :xl="18">
        <a-card title="空间图库" class="space-gallery-card" :bordered="false">
          <template #extra>
            <a-space>
              <a-button v-if="canUploadPicture" type="primary" @click="goAddPicture">
                + 上传图片
              </a-button>

              <a-button
                v-if="space.spaceType === SPACE_TYPE_ENUM.TEAM && canManageSpaceUser"
                type="primary"
                ghost
                :icon="h(TeamOutlined)"
                @click="goSpaceUserManage"
              >
                成员管理
              </a-button>

              <a-button v-if="canEdit" type="primary" ghost @click="goSpaceAnalyze">
                <template #icon><BarChartOutlined /></template>
                空间分析
              </a-button>

              <a-button v-if="canEdit" @click="doBatchEdit">
                <template #icon><EditOutlined /></template>
                批量编辑
              </a-button>
            </a-space>
          </template>

          <a-flex justify="space-between" align="center" style="margin-bottom: 16px">
            <PictureSearchForm :onSearch="onSearch" />
            <PictureSort
              v-model:sortField="searchParams.sortField"
              v-model:sortOrder="searchParams.sortOrder"
              @change="fetchPictureList"
            />
          </a-flex>

          <a-form layout="inline" style="margin-bottom: 16px">
            <a-form-item label="按颜色搜索">
              <color-picker
                v-model:pureColor="targetColor"
                format="hex"
                @pureColorChange="onColorChange"
              />
            </a-form-item>
            <a-form-item v-if="targetColor">
              <a-button type="default" @click="clearColorSearch">清除颜色查询</a-button>
            </a-form-item>
          </a-form>

          <PictureList
            :dataList="pictureList"
            :loading="loading"
            :showOp="true"
            :canEdit="canEditPicture"
            :canDelete="canDeletePicture"
            :onReload="fetchPictureList"
          />

          <a-pagination
            v-if="!targetColor"
            style="text-align: right; margin-top: 20px"
            v-model:current="searchParams.current"
            v-model:pageSize="searchParams.pageSize"
            :total="total"
            show-size-changer
            show-quick-jumper
            @change="onPageChange"
          />
        </a-card>
      </a-col>

      <a-col :sm="24" :md="8" :xl="6">
        <a-card title="空间信息" :bordered="false" class="info-card">
          <div class="author-info">
            <a-avatar :size="48" :src="space.user?.userAvatar" />
            <div class="author-text">
              <div class="author-name">{{ space.user?.userName ?? '匿名用户' }}</div>
              <div class="author-desc">空间创建者</div>
            </div>
          </div>

          <a-divider />

          <a-descriptions :column="1" size="small" :labelStyle="{ color: '#8c8c8c' }">
            <a-descriptions-item label="空间名称">
              <strong style="color: #262626">{{ space.spaceName ?? '未命名' }}</strong>
            </a-descriptions-item>
            <a-descriptions-item label="空间级别">
              <a-tag color="blue">{{ SPACE_LEVEL_MAP[space.spaceLevel] || '未知级别' }}</a-tag>
            </a-descriptions-item>

            <a-descriptions-item label="容量使用">
              <div style="width: 100%">
                <div>{{ formatSize(space.totalSize) }} / {{ formatSize(space.maxSize) }}</div>
                <a-progress
                  :percent="sizePercent"
                  :status="sizePercent >= 90 ? 'exception' : 'normal'"
                />
              </div>
            </a-descriptions-item>

            <a-descriptions-item label="图片数量">
              <div style="width: 100%">
                <div>{{ space.totalCount || 0 }} / {{ space.maxCount || 0 }}</div>
                <a-progress
                  :percent="countPercent"
                  :status="countPercent >= 90 ? 'exception' : 'normal'"
                />
              </div>
            </a-descriptions-item>

            <a-descriptions-item label="创建时间">
              {{ space.createTime ? dayjs(space.createTime).format('YYYY-MM-DD HH:mm') : '-' }}
            </a-descriptions-item>
          </a-descriptions>

          <div class="action-bar" v-if="canEdit">
            <a-space class="manage-actions" :size="16">
              <a-button type="default" block @click="doEdit">
                编辑
                <template #icon><EditOutlined /></template>
              </a-button>

              <a-popconfirm
                title="确定要删除这个空间吗？此操作不可恢复！"
                ok-text="确定"
                cancel-text="取消"
                :overlayStyle="{ width: 'max-content' }"
                @confirm="doDelete"
              >
                <a-button danger block>
                  删除
                  <template #icon><DeleteOutlined /></template>
                </a-button>
              </a-popconfirm>
            </a-space>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <AddPictureModal ref="addPictureModalRef" :spaceId="space.id" @success="onUploadSuccess" />
    <BatchEditPictureModal
      ref="batchEditPictureModalRef"
      :spaceId="props.id"
      :pictureList="pictureList"
      :onSuccess="onBatchEditPictureSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, h, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'

import {
  EditOutlined,
  DeleteOutlined,
  UploadOutlined,
  BarChartOutlined,
  TeamOutlined,
} from '@ant-design/icons-vue'
import { ColorPicker } from 'vue3-colorpicker'
import 'vue3-colorpicker/style.css'

// 业务 API 与状态库
import { getSpaceVoByIdUsingGet, deleteSpaceUsingPost } from '@/api/spaceController'
import {
  listPictureVoByPageUsingPost,
  searchPictureByColorUsingPost,
} from '@/api/pictureController'

// 优化：补充导入了 SPACE_TYPE_ENUM，用于判断是否为团队空间
import {
  SPACE_LEVEL_MAP,
  SPACE_TYPE_MAP,
  SPACE_TYPE_ENUM,
  SPACE_PERMISSION_ENUM,
} from '@/constants/space'
import { useLoginUserStore } from '@/stores/useLoginUserStore'
import { formatSize } from '@/utils'

// 引入子组件
import PictureList from '@/components/PictureList.vue'
import AddPictureModal from '@/components/AddPictureModal.vue'
import PictureSearchForm from '@/components/PictureSearchForm.vue'
import BatchEditPictureModal from '@/components/BatchEditPictureModal.vue'
import PictureSort from '@/components/PictureSort.vue'

const props = defineProps<{ id: string | number }>()

const router = useRouter()
const loginUserStore = useLoginUserStore()

const space = ref<API.SpaceVO>({})
const pictureList = ref<API.PictureVO[]>([])
const loading = ref(true)
const total = ref(0)
const targetColor = ref<string>('')

const searchParams = reactive<API.PictureQueryRequest>({
  current: 1,
  pageSize: 12,
  sortField: 'createTime',
  sortOrder: 'descend',
  spaceId: props.id,
})

// 抽离公共的标签解析逻辑
const formatPictureTags = (records: any[]) => {
  records.forEach((pic: any) => {
    if (typeof pic.tags === 'string') {
      try {
        pic.tags = JSON.parse(pic.tags || '[]')
      } catch (e) {
        pic.tags = []
      }
    }
  })
}

// --- 空间详情逻辑 ---
const fetchSpaceDetail = async () => {
  try {
    const res = await getSpaceVoByIdUsingGet({ id: props.id })
    if (res.data.code === 0 && res.data.data) {
      space.value = res.data.data
    } else {
      message.error('获取空间详情失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('获取空间详情失败：' + e.message)
  }
}

const sizePercent = computed(() => {
  if (!space.value.maxSize) return 0
  const percent = ((space.value.totalSize || 0) / space.value.maxSize) * 100
  return Math.min(Number(percent.toFixed(1)), 100)
})

const countPercent = computed(() => {
  if (!space.value.maxCount) return 0
  const percent = ((space.value.totalCount || 0) / space.value.maxCount) * 100
  return Math.min(Number(percent.toFixed(1)), 100)
})

// 权限计算：可以在这里拓展团队空间的权限逻辑，目前复用原有逻辑
const canEdit = computed(() => {
  const loginUser = loginUserStore.loginUser
  if (!loginUser.id) return false
  const user = space.value.user || {}
  return loginUser.id === user.id || loginUser.userRole === 'admin'
})

// --- 图片列表与搜索逻辑 ---
const fetchPictureList = async () => {
  loading.value = true
  try {
    const res = await listPictureVoByPageUsingPost(searchParams)
    if (res.data.code === 0 && res.data.data) {
      const records = res.data.data.records ?? []
      formatPictureTags(records)
      pictureList.value = records
      total.value = res.data.data.total ?? 0
    } else {
      message.error('获取空间图片失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('获取空间图片请求失败：' + e.message)
  } finally {
    loading.value = false
  }
}

const onSearch = (newSearchParams: API.PictureQueryRequest) => {
  targetColor.value = ''
  Object.assign(
    searchParams,
    {
      searchText: undefined,
      category: undefined,
      tags: undefined,
      name: undefined,
      introduction: undefined,
      picWidth: undefined,
      picHeight: undefined,
      picFormat: undefined,
      startEditTime: undefined,
      endEditTime: undefined,
    },
    newSearchParams,
  )
  searchParams.spaceId = props.id
  searchParams.current = 1
  fetchPictureList()
}

const onColorChange = async (color: string) => {
  loading.value = true
  try {
    const res = await searchPictureByColorUsingPost({
      picColor: color,
      spaceId: props.id,
    })
    if (res.data.code === 0 && res.data.data) {
      const data = res.data.data ?? []
      formatPictureTags(data)
      pictureList.value = data
      total.value = data.length
    } else {
      message.error('按颜色搜索失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('请求失败：' + e.message)
  } finally {
    loading.value = false
  }
}

const clearColorSearch = () => {
  targetColor.value = ''
  searchParams.current = 1
  fetchPictureList()
}

const onPageChange = (page: number, pageSize: number) => {
  searchParams.current = page
  searchParams.pageSize = pageSize
  fetchPictureList()
}

// --- ✨ 新增：顶部三个按钮的跳转逻辑 ---
const goAddPicture = () => {
  router.push(`/add_picture?spaceId=${props.id}`)
}

const goSpaceUserManage = () => {
  router.push(`/spaceUserManage/${props.id}`)
}

const goSpaceAnalyze = () => {
  // 优先使用 space 接口返回的 id，如果不存在则兜底使用 props 传入的 id
  const targetId = space.value.id || props.id
  router.push(`/space_analyze?spaceId=${targetId}`)
}

// --- 操作按钮逻辑 ---
const doEdit = () => {
  router.push('/add_space?id=' + space.value.id)
}

const doDelete = async () => {
  const id = space.value.id
  if (!id) return
  try {
    const res = await deleteSpaceUsingPost({ id })
    if (res.data.code === 0) {
      message.success('空间删除成功')
      router.replace('/my_space')
    } else {
      message.error('删除失败，' + res.data.message)
    }
  } catch (error) {
    message.error('删除请求失败')
  }
}

// --- 弹窗相关逻辑 ---
const addPictureModalRef = ref()
const batchEditPictureModalRef = ref()

const doUploadPicture = () => {
  if (addPictureModalRef.value) {
    addPictureModalRef.value.openModal()
  }
}

const onUploadSuccess = () => {
  searchParams.current = 1
  fetchPictureList()
  fetchSpaceDetail() // 上传成功后顺便刷新空间容量使用情况
}

const doBatchEdit = () => {
  if (batchEditPictureModalRef.value) {
    batchEditPictureModalRef.value.openModal()
  }
}

const onBatchEditPictureSuccess = () => {
  fetchPictureList()
}

// --- 生命周期与监听 ---
watch(
  () => props.id,
  (newId) => {
    if (newId) {
      searchParams.spaceId = newId
      searchParams.current = 1
      fetchSpaceDetail()
      fetchPictureList()
    }
  },
)

onMounted(() => {
  fetchSpaceDetail()
  fetchPictureList()
})
// 通用权限检查函数
function createPermissionChecker(permission: string) {
  return computed(() => {
    return (space.value.permissionList ?? []).includes(permission)
  })
}

// 定义权限检查
const canManageSpaceUser = createPermissionChecker(SPACE_PERMISSION_ENUM.SPACE_USER_MANAGE)
const canUploadPicture = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_UPLOAD)
const canEditPicture = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_EDIT)
const canDeletePicture = createPermissionChecker(SPACE_PERMISSION_ENUM.PICTURE_DELETE)
</script>

<style scoped>
#spaceDetailPage {
  padding: 16px 0;
}

.space-gallery-card {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  min-height: 600px;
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
}

.manage-actions {
  display: flex;
  width: 100%;
}
.manage-actions :deep(.ant-space-item) {
  flex: 1;
}

:deep(.ant-progress) {
  margin-bottom: 0;
}
</style>
