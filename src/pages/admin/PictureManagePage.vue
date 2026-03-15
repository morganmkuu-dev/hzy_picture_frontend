<template>
  <div id="pictureManagePage">
    <a-flex justify="space-between" style="margin-bottom: 16px">
      <h2>图片管理</h2>
      <a-space>
        <a-button type="primary" @click="goAddPicture">+ 创建图片</a-button>
        <a-button type="primary" ghost @click="goBatchAddPicture">
          + 批量创建图片
        </a-button>
        <a-button type="primary" :disabled="selectedRowKeys.length === 0" @click="doBatchEdit">
          批量编辑 (已选 {{ selectedRowKeys.length }} 项)
        </a-button>
      </a-space>
    </a-flex>

    <a-form layout="inline" :model="searchParams" @finish="doSearch" style="margin-bottom: 16px">
      <a-form-item label="关键词" name="searchText">
        <a-input
          v-model:value="searchParams.searchText"
          placeholder="从名称和简介搜索"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="类型" name="category">
        <a-select
          v-model:value="searchParams.category"
          :options="categoryOptions"
          placeholder="请选择类型"
          style="min-width: 180px"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="标签" name="tags">
        <a-select
          v-model:value="searchParams.tags"
          :options="tagOptions"
          mode="tags"
          placeholder="请选择标签"
          style="min-width: 180px"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="审核状态" name="reviewStatus">
        <a-select
          v-model:value="searchParams.reviewStatus"
          :options="PIC_REVIEW_STATUS_OPTIONS"
          placeholder="请选择状态"
          style="min-width: 180px"
          allow-clear
        />
      </a-form-item>
      <a-form-item>
        <a-space>
          <a-button type="primary" html-type="submit">搜索</a-button>
          <a-button @click="doReset">重置</a-button>
          <PictureSort
            v-model:sortField="searchParams.sortField"
            v-model:sortOrder="searchParams.sortOrder"
            @change="doSearch"
          />
        </a-space>
      </a-form-item>
    </a-form>

    <a-table
      :columns="columns"
      :data-source="dataList"
      :pagination="pagination"
      :loading="loading"
      :scroll="{ x: 'max-content' }"
      :row-selection="rowSelection"
      row-key="id"
      @change="doTableChange"
    >
      <template #headerCell="{ column }">
        <template v-if="column.key === 'userName'">
          <span>
            <smile-outlined />
            Name
          </span>
        </template>
      </template>

      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'url'">
          <a-image :src="record.url" :width="120" />
        </template>

        <template v-else-if="column.dataIndex === 'tags'">
          <a-space wrap>
            <a-tag v-for="tag in parseTags(record.tags)" :key="tag">{{ tag }}</a-tag>
          </a-space>
        </template>

        <template v-else-if="column.dataIndex === 'picInfo'">
          <div>格式：{{ record.picFormat }}</div>
          <div>宽度：{{ record.picWidth }}</div>
          <div>高度：{{ record.picHeight }}</div>
          <div>宽高比：{{ record.picScale }}</div>
          <div>大小：{{ formatSize(record.picSize) }}</div>
        </template>

        <template v-else-if="column.dataIndex === 'reviewMessage'">
          <div>审核状态：{{ PIC_REVIEW_STATUS_MAP[record.reviewStatus] }}</div>
          <div>审核信息：{{ record.reviewMessage }}</div>
          <div>审核人：{{ record.reviewerId }}</div>
        </template>

        <template v-else-if="column.dataIndex === 'createTime'">
          {{ dayjs(record.createTime).format('YYYY-MM-DD HH:mm:ss') }}
        </template>

        <template v-else-if="column.dataIndex === 'editTime'">
          {{ dayjs(record.editTime).format('YYYY-MM-DD HH:mm:ss') }}
        </template>

        <template v-else-if="column.key === 'action'">
          <a-space wrap>
            <a-button
              v-if="record.reviewStatus !== PIC_REVIEW_STATUS_ENUM.PASS"
              type="link"
              @click="openReviewModal(record, PIC_REVIEW_STATUS_ENUM.PASS)"
            >
              通过
            </a-button>

            <a-button
              v-if="record.reviewStatus !== PIC_REVIEW_STATUS_ENUM.REJECT"
              type="link"
              danger
              @click="openReviewModal(record, PIC_REVIEW_STATUS_ENUM.REJECT)"
            >
              拒绝
            </a-button>

            <a-button type="link" @click="goEditPicture(record.id)">
              编辑
            </a-button>

            <a-popconfirm
              title="确定要删除这张图片吗？此操作不可恢复。"
              ok-text="确定"
              cancel-text="取消"
              :overlayStyle="{ width: 'max-content' }"
              @confirm="doDelete(record.id)"
            >
              <a-button type="link" danger>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="reviewModalVisible"
      :title="reviewAction === PIC_REVIEW_STATUS_ENUM.PASS ? '审核通过' : '审核拒绝'"
      :maskStyle="{ backgroundColor: 'transparent' }"
      :confirmLoading="reviewLoading"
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

    <BatchEditPictureModal
      ref="batchEditPictureModalRef"
      :pictureList="selectedRows"
      :onSuccess="onBatchEditSuccess"
    />
  </div>
</template>

<script lang="ts" setup>
import { SmileOutlined } from '@ant-design/icons-vue'
import { computed, onMounted, reactive, ref } from 'vue'
// ✨ 引入 useRouter
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import {
  deletePictureUsingPost,
  doPictureReviewUsingPost,
  listPictureByPageUsingPost,
  listPictureTagCategoryUsingGet,
} from '@/api/pictureController'
import {
  PIC_REVIEW_STATUS_ENUM,
  PIC_REVIEW_STATUS_MAP,
  PIC_REVIEW_STATUS_OPTIONS,
} from '@/constants/picture'

import BatchEditPictureModal from '@/components/BatchEditPictureModal.vue'
import PictureSort from '@/components/PictureSort.vue'

// ✨ 初始化 router
const router = useRouter()

// ✨ 新增路由跳转方法
const goAddPicture = () => {
  router.push('/add_picture')
}

const goBatchAddPicture = () => {
  router.push('/add_picture/batch')
}

const goEditPicture = (id: string | number) => {
  // 携带 id 参数跳转到编辑页
  router.push({
    path: '/add_picture',
    query: { id }
  })
}

const parseTags = (tagsStr?: string) => {
  if (!tagsStr) return []
  try {
    return JSON.parse(tagsStr)
  } catch (error) {
    console.warn('标签数据解析失败', error)
    return []
  }
}

const formatSize = (size?: number) => {
  if (!size) return '0 KB'
  if (size < 1024 * 1024) {
    return (size / 1024).toFixed(2) + ' KB'
  }
  return (size / (1024 * 1024)).toFixed(2) + ' MB'
}

const columns = [
  { title: 'id', dataIndex: 'id', width: 80, align: 'center' },
  { title: '图片', dataIndex: 'url', align: 'center' },
  { title: '名称', dataIndex: 'name', align: 'center' },
  { title: '简介', dataIndex: 'introduction', ellipsis: true, align: 'center' },
  { title: '类型', dataIndex: 'category', align: 'center' },
  { title: '标签', dataIndex: 'tags', align: 'center' },
  { title: '图片信息', dataIndex: 'picInfo', align: 'center' },
  { title: '用户 id', dataIndex: 'userId', width: 80, align: 'center' },
  { title: '创建时间', dataIndex: 'createTime', align: 'center' },
  { title: '编辑时间', dataIndex: 'editTime', align: 'center' },
  { title: '审核信息', dataIndex: 'reviewMessage', align: 'center' },
  { title: '操作', key: 'action', align: 'center' },
]

const dataList = ref([])
const total = ref(0)
const loading = ref(false)

const searchParams = reactive<API.PictureQueryRequest>({
  current: 1,
  pageSize: 10,
  sortField: 'createTime',
  sortOrder: 'descend',
})

const pagination = computed(() => {
  return {
    current: searchParams.current ?? 1,
    pageSize: searchParams.pageSize ?? 10,
    total: total.value,
    showSizeChanger: true,
    showTotal: (total: number) => `共 ${total} 条`,
  }
})

// 获取分类和标签选项逻辑
const categoryOptions = ref<{ value: string; label: string }[]>([])
const tagOptions = ref<{ value: string; label: string }[]>([])

const getTagCategoryOptions = async () => {
  try {
    const res = await listPictureTagCategoryUsingGet()
    if (res.data.code === 0 && res.data.data) {
      const tags = (res.data.data.tagList ?? []).map((data: string) => ({
        value: data,
        label: data,
      }))
      const categories = (res.data.data.categoryList ?? []).map((data: string) => ({
        value: data,
        label: data,
      }))

      tags.push({ value: '其他', label: '其他' })
      categories.push({ value: '其他', label: '其他' })

      tagOptions.value = tags
      categoryOptions.value = categories
    } else {
      message.error('加载选项失败，' + res.data.message)
    }
  } catch (error) {
    message.error('加载选项请求失败')
  }
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await listPictureByPageUsingPost({
      ...searchParams,
      nullSpaceId: true,
    })
    if (res.data.data) {
      dataList.value = res.data.data.records ?? []
      total.value = res.data.data.total ?? 0
    } else {
      message.error('获取数据失败，' + res.data.message)
    }
  } catch (error) {
    message.error('获取列表失败：' + error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
  getTagCategoryOptions()
})

const doSearch = () => {
  searchParams.current = 1
  fetchData()
}

const doReset = () => {
  Object.assign(searchParams, {
    searchText: undefined,
    category: undefined,
    tags: undefined,
    reviewStatus: undefined,
    current: 1,
    sortField: 'createTime',
    sortOrder: 'descend',
  })
  fetchData()
}

const doTableChange = (page: any) => {
  searchParams.current = page.current
  searchParams.pageSize = page.pageSize
  fetchData()
}

const doDelete = async (id: string | number) => {
  if (!id) return
  try {
    const res = await deletePictureUsingPost({ id })
    if (res.data.code === 0) {
      message.success('删除成功')
      selectedRowKeys.value = selectedRowKeys.value.filter((key) => key !== id)
      fetchData()
    } else {
      message.error('删除失败，' + res.data.message)
    }
  } catch (error) {
    message.error('请求失败，请检查网络')
  }
}

const selectedRowKeys = ref<string[]>([])
const selectedRows = ref<API.Picture[]>([])

const rowSelection = {
  selectedRowKeys,
  onChange: (newSelectedRowKeys: string[], newSelectedRows: API.Picture[]) => {
    selectedRowKeys.value = newSelectedRowKeys
    selectedRows.value = newSelectedRows
  },
}

const batchEditPictureModalRef = ref()

const doBatchEdit = () => {
  if (batchEditPictureModalRef.value) {
    batchEditPictureModalRef.value.openModal()
  }
}

const onBatchEditSuccess = () => {
  selectedRowKeys.value = []
  selectedRows.value = []
  fetchData()
}

const reviewModalVisible = ref(false)
const reviewLoading = ref(false)
const reviewRecord = ref<API.Picture | null>(null)
const reviewAction = ref<number>(PIC_REVIEW_STATUS_ENUM.PASS)
const reviewMessage = ref<string>('')

const openReviewModal = (record: API.Picture, status: number) => {
  reviewRecord.value = record
  reviewAction.value = status
  reviewMessage.value =
    status === PIC_REVIEW_STATUS_ENUM.PASS ? '管理员操作通过' : '图片不符合要求，管理员拒绝'
  reviewModalVisible.value = true
}

const handleReviewConfirm = async () => {
  if (!reviewRecord.value) return

  reviewLoading.value = true
  try {
    const res = await doPictureReviewUsingPost({
      id: reviewRecord.value.id,
      reviewStatus: reviewAction.value,
      reviewMessage: reviewMessage.value,
    })

    if (res.data.code === 0) {
      message.success('审核操作成功')
      reviewModalVisible.value = false
      fetchData()
    } else {
      message.error('审核操作失败，' + res.data.message)
    }
  } catch (error) {
    message.error('审核请求失败，请稍后重试')
  } finally {
    reviewLoading.value = false
  }
}
</script>

<style scoped>
:deep(.ant-table-thead > tr > th) {
  text-align: center !important;
}
:deep(.ant-popover-inner-content) {
  padding: 16px 20px;
}
:deep(.ant-popover-buttons) {
  margin-top: 16px;
}
:deep(.ant-popover-buttons .ant-btn:first-child) {
  margin-right: 12px;
}
:deep(.ant-popover-buttons .ant-btn) {
  min-width: 60px;
}
</style>
