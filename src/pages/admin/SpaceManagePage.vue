<template>
  <div id="SpaceManagePage">
    <a-flex justify="space-between" align="center" style="margin-bottom: 24px">
      <h2 style="margin: 0">空间管理</h2>
      <a-space>
        <a-button type="primary" href="/add_space" target="_blank">+ 创建空间</a-button>
        <a-button type="primary" ghost href="/space_analyze?queryPublic=1" target="_blank">
          分析公共图库
        </a-button>
        <a-button type="primary" ghost href="/space_analyze?queryAll=1" target="_blank">
          分析全空间
        </a-button>
      </a-space>
    </a-flex>

    <a-form layout="inline" :model="searchParams" @finish="doSearch" class="search-form">
      <a-form-item label="空间名称" name="spaceName">
        <a-input v-model:value="searchParams.spaceName" placeholder="请输入空间名称" allow-clear />
      </a-form-item>
      <a-form-item label="空间级别" name="spaceLevel">
        <a-select
          v-model:value="searchParams.spaceLevel"
          :options="SPACE_LEVEL_OPTIONS"
          placeholder="请选择空间级别"
          style="min-width: 180px"
          allow-clear
        />
      </a-form-item>
      <a-form-item label="空间类别" name="spaceType">
        <a-select
          v-model:value="searchParams.spaceType"
          :options="SPACE_TYPE_OPTIONS"
          placeholder="请选择空间类别"
          style="min-width: 180px"
          allow-clear
        />
      </a-form-item>
      <a-form-item label="用户 ID" name="userId">
        <a-input v-model:value="searchParams.userId" placeholder="请输入用户 ID" allow-clear />
      </a-form-item>

      <a-form-item>
        <a-space>
          <a-button type="primary" html-type="submit">搜索</a-button>
          <a-button @click="doReset">重置</a-button>
        </a-space>
      </a-form-item>
    </a-form>

    <a-table
      :columns="columns"
      :data-source="dataList"
      :pagination="pagination"
      :scroll="{ x: 'max-content' }"
      :loading="loading"
      @change="doTableChange"
      row-key="id"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'spaceLevel'">
          <a-tag color="blue">{{ SPACE_LEVEL_MAP[record.spaceLevel] || '未知级别' }}</a-tag>
        </template>

        <template v-if="column.dataIndex === 'spaceType'">
          <a-tag color="green">{{ SPACE_TYPE_MAP[record.spaceType] || '未知类别' }}</a-tag>
        </template>

        <template v-if="column.dataIndex === 'spaceUseInfo'">
          <div>大小：{{ formatSize(record.totalSize) }} / {{ formatSize(record.maxSize) }}</div>
          <div>数量：{{ record.totalCount || 0 }} / {{ record.maxCount || 0 }}</div>
        </template>

        <template v-else-if="column.dataIndex === 'createTime'">
          {{ dayjs(record.createTime).format('YYYY-MM-DD HH:mm:ss') }}
        </template>
        <template v-else-if="column.dataIndex === 'editTime'">
          {{ dayjs(record.editTime).format('YYYY-MM-DD HH:mm:ss') }}
        </template>

        <template v-else-if="column.key === 'action'">
          <a-space wrap>
            <a-button type="link" :href="`/space_analyze?spaceId=${record.id}`" target="_blank">
              分析
            </a-button>
            <a-button type="link" @click="handleExpandSpace(record.id)">扩容</a-button>
            <a-button type="link" :href="`/add_space?id=${record.id}`" target="_blank">
              编辑
            </a-button>

            <a-popconfirm
              title="确定要删除该空间吗？此操作不可恢复！"
              ok-text="确定"
              cancel-text="取消"
              @confirm="doDelete(record.id)"
            >
              <a-button type="link" danger>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <SpaceResourcePackModal ref="resourcePackModalRef" @success="fetchData" />
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import { deleteSpaceUsingPost, listSpaceByPageUsingPost } from '@/api/spaceController'
import {
  SPACE_LEVEL_OPTIONS,
  SPACE_LEVEL_MAP,
  SPACE_TYPE_MAP,
  SPACE_TYPE_OPTIONS,
} from '@/constants/space'
import SpaceResourcePackModal from '@/components/SpaceResourcePackModal.vue'

// 表格列定义
const columns = [
  { title: 'ID', dataIndex: 'id', width: 80 },
  { title: '空间名称', dataIndex: 'spaceName' },
  { title: '空间级别', dataIndex: 'spaceLevel' },
  { title: '空间类别', dataIndex: 'spaceType' },
  { title: '使用情况', dataIndex: 'spaceUseInfo' },
  { title: '用户 ID', dataIndex: 'userId', width: 120 },
  { title: '创建时间', dataIndex: 'createTime' },
  { title: '编辑时间', dataIndex: 'editTime' },
  { title: '操作', key: 'action', fixed: 'right' }, // 操作列固定在右侧，防止表格过长时找不到按钮
]

// 状态数据
const dataList = ref([])
const total = ref(0)
const loading = ref(false)

// 搜索条件
const searchParams = reactive<API.SpaceQueryRequest>({
  current: 1,
  pageSize: 10,
  sortField: 'createTime',
  sortOrder: 'descend',
})

// 分页参数
const pagination = computed(() => {
  return {
    current: searchParams.current ?? 1,
    pageSize: searchParams.pageSize ?? 10,
    total: total.value,
    showSizeChanger: true,
    showTotal: (total: number) => `共 ${total} 条`,
  }
})

// 文件大小格式化
const formatSize = (size?: number) => {
  if (!size) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(size) / Math.log(k))
  return parseFloat((size / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 获取数据
const fetchData = async () => {
  loading.value = true
  try {
    const res = await listSpaceByPageUsingPost({ ...searchParams })
    if (res.data.code === 0 && res.data.data) {
      dataList.value = res.data.data.records ?? []
      total.value = res.data.data.total ?? 0
    } else {
      message.error('获取数据失败，' + res.data.message)
    }
  } catch (error) {
    message.error('请求数据失败，请检查网络或后端服务')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})

// 搜索
const doSearch = () => {
  searchParams.current = 1
  fetchData()
}

// ✨ 重置表单逻辑
const doReset = () => {
  searchParams.spaceName = undefined
  searchParams.spaceLevel = undefined
  searchParams.spaceType = undefined
  searchParams.userId = undefined
  searchParams.current = 1
  fetchData()
}

// 表格变化处理 (分页、排序等)
const doTableChange = (page: any) => {
  searchParams.current = page.current
  searchParams.pageSize = page.pageSize
  fetchData()
}

// 删除
const doDelete = async (id: string | number) => {
  if (!id) return
  try {
    const res = await deleteSpaceUsingPost({ id })
    if (res.data.code === 0) {
      message.success('删除成功')
      fetchData()
    } else {
      message.error('删除失败，' + res.data.message)
    }
  } catch (error) {
    message.error('请求失败，请检查网络')
  }
}

// 扩容弹窗控制
const resourcePackModalRef = ref()
const handleExpandSpace = (spaceId: string | number) => {
  if (resourcePackModalRef.value) {
    resourcePackModalRef.value.openModal(spaceId)
  }
}
</script>

<style scoped>
#SpaceManagePage {
  padding: 24px;
  background: #fff;
  border-radius: 8px;
}

/* 增加搜索表单和表格之间的间距 */
.search-form {
  margin-bottom: 24px;
}

/* 强制让 Ant Design Vue 表格的表头居中 */
:deep(.ant-table-thead > tr > th) {
  text-align: center !important;
}

/* --- 美化气泡确认框样式 --- */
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
