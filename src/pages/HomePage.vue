<template>
  <div id="homePage">
    <div class="search-bar">
      <a-input-search
        placeholder="从海量图片中搜索"
        v-model:value="searchParams.searchText"
        enter-button="搜索"
        size="large"
        allow-clear
        @search="doSearch"
      />
    </div>

    <a-tabs v-model:activeKey="selectedCategory" @change="doSearch">
      <a-tab-pane key="all" tab="全部" />
      <a-tab-pane v-for="category in categoryList" :key="category" :tab="category" />
    </a-tabs>

    <div class="tag-bar">
      <span style="margin-right: 8px">标签：</span>
      <a-space :size="[0, 8]" wrap>
        <a-checkable-tag
          v-for="tag in tagList"
          :key="tag"
          :checked="selectedTags.includes(tag)"
          @change="(checked) => handleTagChange(tag, checked)"
        >
          {{ tag }}
        </a-checkable-tag>
      </a-space>
    </div>

    <div class="color-bar">
      <span style="margin-right: 8px">颜色：</span>
      <a-space>
        <color-picker
          v-model:pureColor="targetColor"
          format="hex"
          @pureColorChange="onColorChange"
        />
        <a-button v-if="targetColor" type="default" size="small" @click="clearColorSearch">
          清除颜色
        </a-button>
      </a-space>
    </div>

    <PictureList :dataList="dataList" :loading="loading" :showOp="isAdmin" :onReload="fetchData" />

    <a-pagination
      style="text-align: right; margin-top: 20px"
      v-model:current="searchParams.current"
      v-model:pageSize="searchParams.pageSize"
      :total="total"
      show-size-changer
      show-quick-jumper
      @change="onPageChange"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { useLoginUserStore } from '@/stores/useLoginUserStore'
import { storeToRefs } from 'pinia'
import {
  listPictureTagCategoryUsingGet,
  listPictureVoByPageUsingPost,
  searchPictureByColorUsingPost,
} from '@/api/pictureController'
import { PIC_REVIEW_STATUS_ENUM } from '@/constants/picture'
import PictureList from '@/components/PictureList.vue'

import { ColorPicker } from 'vue3-colorpicker'
import 'vue3-colorpicker/style.css'

const loginUserStore = useLoginUserStore()
const { loginUser } = storeToRefs(loginUserStore)
// 保留 isAdmin，仅仅用来控制 PictureList 内部是否显示“编辑/删除”按钮
const isAdmin = computed(() => loginUser.value?.userRole === 'admin')

const dataList = ref([])
const total = ref(0)
const loading = ref(true)

const searchParams = reactive<API.PictureQueryRequest>({
  current: 1,
  pageSize: 12,
  sortField: 'createTime',
  sortOrder: 'descend',
})

const categoryList = ref<string[]>([])
const selectedCategory = ref<string>('all')
const tagList = ref<string[]>([])
const selectedTags = ref<string[]>([])
const targetColor = ref<string>('')

let currentRequestToken = 0

const handleTagChange = (tag: string, checked: boolean) => {
  if (checked) {
    selectedTags.value.push(tag)
  } else {
    selectedTags.value = selectedTags.value.filter((t) => t !== tag)
  }
  doSearch()
}

const onPageChange = (page: number, pageSize: number) => {
  searchParams.current = page
  searchParams.pageSize = pageSize
  targetColor.value = ''
  fetchData()
}

const doSearch = () => {
  searchParams.current = 1
  targetColor.value = ''
  fetchData()
}

let colorSearchTimer: ReturnType<typeof setTimeout> | null = null

const onColorChange = (color: string) => {
  if (colorSearchTimer) {
    clearTimeout(colorSearchTimer)
  }

  colorSearchTimer = setTimeout(async () => {
    loading.value = true
    const token = ++currentRequestToken

    try {
      const res = await searchPictureByColorUsingPost({
        picColor: color,
      })

      if (token !== currentRequestToken) return

      if (res.data.code === 0 && res.data.data) {
        const records = res.data.data ?? []
        records.forEach((picture: any) => {
          if (typeof picture.tags === 'string') {
            try {
              picture.tags = JSON.parse(picture.tags || '[]')
            } catch (e) {
              picture.tags = []
            }
          }
        })
        dataList.value = records
        total.value = records.length
      } else {
        message.error('按颜色搜索失败，' + res.data.message)
      }
    } catch (e: any) {
      message.error('颜色搜索请求失败：' + e.message)
    } finally {
      if (token === currentRequestToken) {
        loading.value = false
      }
    }
  }, 300)
}

const clearColorSearch = () => {
  targetColor.value = ''
  searchParams.current = 1
  fetchData()
}

const fetchData = async () => {
  loading.value = true
  const token = ++currentRequestToken

  // 直接把条件写死：只查询审核通过的公共图片
  const params = {
    ...searchParams,
    category: selectedCategory.value === 'all' ? undefined : selectedCategory.value,
    tags: selectedTags.value.length > 0 ? selectedTags.value : undefined,
    nullSpaceId: true,
    reviewStatus: PIC_REVIEW_STATUS_ENUM.PASS,
  }

  try {
    // 所有人（包括管理员）在主页都统一调用 Vo 接口，看干干净净的通过列表
    const res = await listPictureVoByPageUsingPost(params)

    if (token !== currentRequestToken) return

    if (res.data.code === 0 && res.data.data) {
      const records = res.data.data.records ?? []
      records.forEach((picture: any) => {
        if (typeof picture.tags === 'string') {
          try {
            picture.tags = JSON.parse(picture.tags || '[]')
          } catch (e) {
            picture.tags = []
          }
        }
      })
      dataList.value = records
      total.value = res.data.data.total ?? 0
    } else {
      message.error('获取图片失败，' + res.data.message)
    }
  } catch (e: any) {
    message.error('获取图片请求失败：' + e.message)
  } finally {
    if (token === currentRequestToken) {
      loading.value = false
    }
  }
}

const getTagCategoryOptions = async () => {
  const res = await listPictureTagCategoryUsingGet()
  if (res.data.code === 0 && res.data.data) {
    const categories = res.data.data.categoryList ?? []
    const tags = res.data.data.tagList ?? []

    // ✨ 核心魔法：强行把“其他”追加到分类和标签数组的最后
    if (!categories.includes('其他')) {
      categories.push('其他')
    }
    if (!tags.includes('其他')) {
      tags.push('其他')
    }

    categoryList.value = categories
    tagList.value = tags
  } else {
    message.error('加载分类标签失败，' + res.data.message)
  }
}

onMounted(() => {
  getTagCategoryOptions()
  fetchData()
})
</script>

<style scoped>
#homePage .search-bar {
  max-width: 480px;
  margin: 0 auto 16px;
}

#homePage .tag-bar {
  margin-bottom: 16px;
}

#homePage .color-bar {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
}
</style>
