<template>
  <div class="picture-search-form">
    <a-form layout="inline" :model="searchParams" @finish="doSearch">
      <a-form-item label="关键词" name="searchText">
        <a-input
          v-model:value="searchParams.searchText"
          placeholder="从名称和简介搜索"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="分类" name="category">
        <a-select
          v-model:value="searchParams.category"
          style="min-width: 180px"
          :options="categoryOptions"
          placeholder="请选择分类"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="标签" name="tags">
        <a-select
          v-model:value="searchParams.tags"
          style="min-width: 180px"
          :options="tagOptions"
          mode="tags"
          placeholder="请选择标签"
          allow-clear
        />
      </a-form-item>

      <template v-if="isExpanded">
        <a-form-item label="尺寸" name="size">
          <a-select
            v-model:value="searchParams.size"
            style="min-width: 180px"
            :options="sizeOptions"
            placeholder="请选择尺寸"
            allow-clear
          />
        </a-form-item>
        <a-form-item label="名称" name="name">
          <a-input v-model:value="searchParams.name" placeholder="请输入名称" allow-clear />
        </a-form-item>
        <a-form-item label="简介" name="introduction">
          <a-input v-model:value="searchParams.introduction" placeholder="请输入简介" allow-clear />
        </a-form-item>
        <a-form-item label="宽度" name="picWidth">
          <a-input-number v-model:value="searchParams.picWidth" />
        </a-form-item>
        <a-form-item label="高度" name="picHeight">
          <a-input-number v-model:value="searchParams.picHeight" />
        </a-form-item>
        <a-form-item label="格式" name="picFormat">
          <a-input v-model:value="searchParams.picFormat" placeholder="请输入格式" allow-clear />
        </a-form-item>
        <a-form-item label="日期" name="">
          <a-range-picker
            style="width: 400px"
            show-time
            v-model:value="dateRange"
            :placeholder="['编辑开始日期', '编辑结束时间']"
            format="YYYY/MM/DD HH:mm:ss"
            :presets="rangePresets"
            @change="onRangeChange"
          />
        </a-form-item>
      </template>

      <a-form-item>
        <a-space>
          <a-button type="primary" html-type="submit" style="width: 96px">搜索</a-button>
          <a-button html-type="reset" @click="doReset" style="width: 96px">重置</a-button>
          <a-button type="link" @click="toggleExpand">
            {{ isExpanded ? '收起' : '展开' }}
            <UpOutlined v-if="isExpanded" />
            <DownOutlined v-else />
          </a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </div>
</template>

<script lang="ts" setup>
import PictureQueryRequest = API.PictureQueryRequest
import { onMounted, ref } from 'vue'
import dayjs from 'dayjs'
import { listPictureTagCategoryUsingGet } from '@/api/pictureController'
import { message } from 'ant-design-vue'
import { DownOutlined, UpOutlined } from '@ant-design/icons-vue'

interface Props {
  onSearch?: (searchParams: PictureQueryRequest) => void
}

const props = defineProps<Props>()

// 扩展类型以支持虚拟字段 size
const searchParams = ref<API.PictureQueryRequest & { size?: string }>({})

// 控制折叠面板状态的变量
const isExpanded = ref(false)

const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
}

const sizeOptions = ref([
  { label: '小图 (最大 400x400)', value: 'small' },
  { label: '中图 (最大 800x800)', value: 'medium' },
  { label: '大图 (最大 1920x1080)', value: 'large' },
  { label: '特大图 (最大 3840x2160)', value: 'huge' },
])

const doSearch = () => {
  const params = { ...searchParams.value }

  if (params.size === 'small') {
    params.picWidth = 400
    params.picHeight = 400
  } else if (params.size === 'medium') {
    params.picWidth = 800
    params.picHeight = 800
  } else if (params.size === 'large') {
    params.picWidth = 1920
    params.picHeight = 1080
  } else if (params.size === 'huge') {
    params.picWidth = 3840
    params.picHeight = 2160
  }

  delete params.size

  props.onSearch?.(params)
}

const doReset = () => {
  searchParams.value = {}
  dateRange.value = []
  props.onSearch?.(searchParams.value)
}

const dateRange = ref<[]>([])

const onRangeChange = (dates: any[], dateStrings: string[]) => {
  if (dates.length < 2) {
    searchParams.value.startEditTime = undefined
    searchParams.value.endEditTime = undefined
  } else {
    searchParams.value.startEditTime = dates[0].toDate()
    searchParams.value.endEditTime = dates[1].toDate()
  }
}

const rangePresets = ref([
  { label: '过去 7 天', value: [dayjs().add(-7, 'd'), dayjs()] },
  { label: '过去 14 天', value: [dayjs().add(-14, 'd'), dayjs()] },
  { label: '过去 30 天', value: [dayjs().add(-30, 'd'), dayjs()] },
  { label: '过去 90 天', value: [dayjs().add(-90, 'd'), dayjs()] },
])

const categoryOptions = ref<{ value: string; label: string }[]>([])
const tagOptions = ref<{ value: string; label: string }[]>([])

// ✨ 改造 2：拦截接口数据，强行追加“其他”选项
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

      // ✨ 给两个下拉框都追加“其他”选项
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

onMounted(() => {
  getTagCategoryOptions()
})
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

.picture-search-form .ant-form-item {
  margin-top: 0;
  margin-bottom: 16px;
}
</style>
