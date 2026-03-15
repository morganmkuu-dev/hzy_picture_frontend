<template>
  <div id="addPictureBatchPage">
    <h2 style="margin-bottom: 16px">批量创建图片</h2>
    <a-form layout="vertical" :model="formData" @finish="handleSubmit">
      <a-form-item label="关键词" name="searchText">
        <a-input v-model:value="formData.searchText" placeholder="请输入关键词" />
      </a-form-item>

      <a-form-item label="抓取数量" name="count">
        <a-input-number
          v-model:value="formData.count"
          placeholder="请输入数量"
          style="min-width: 180px"
          :min="1"
          :max="30"
          allow-clear
        />
      </a-form-item>

      <a-form-item
        label="抓取偏移量"
        name="fetchOffset"
        tooltip="默认从第 1 张开始抓取。如果想跳过前 30 张，可以填 31"
      >
        <a-input-number
          v-model:value="formData.fetchOffset"
          placeholder="请输入起始索引，默认为 1"
          style="min-width: 180px"
          :min="1"
          allow-clear
        />
      </a-form-item>

      <a-form-item label="名称前缀" name="namePrefix">
        <a-input v-model:value="formData.namePrefix" placeholder="请输入名称前缀，会自动补充序号" />
      </a-form-item>

      <a-form-item label="分类" name="category">
        <a-auto-complete
          v-model:value="formData.category"
          :options="categoryOptions"
          placeholder="请输入分类"
          allowClear
        />
      </a-form-item>

      <a-form-item label="标签" name="tags">
        <a-select
          v-model:value="formData.tags"
          :options="tagOptions"
          mode="tags"
          placeholder="请输入标签"
          allowClear
        />
      </a-form-item>

      <a-form-item>
        <a-button type="primary" html-type="submit" style="width: 100%" :loading="loading">
          执行任务
        </a-button>
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import {
  uploadPictureByBatchUsingPost,
  listPictureTagCategoryUsingGet,
} from '@/api/pictureController'
import { message } from 'ant-design-vue'
import router from '@/router'

// ✨ 修改：在表单数据中增加 fetchOffset 的默认值
const formData = reactive<API.PictureUploadByBatchRequest>({
  count: 10,
  fetchOffset: 1,
})
const loading = ref(false)

const categoryOptions = ref<{ value: string; label: string }[]>([])
const tagOptions = ref<{ value: string; label: string }[]>([])

// 获取标签和分类选项
const getTagCategoryOptions = async () => {
  const res = await listPictureTagCategoryUsingGet()
  if (res.data.code === 0 && res.data.data) {
    tagOptions.value = (res.data.data.tagList ?? []).map((data: string) => {
      return { value: data, label: data }
    })
    categoryOptions.value = (res.data.data.categoryList ?? []).map((data: string) => {
      return { value: data, label: data }
    })
  } else {
    message.error('加载选项失败，' + res.data.message)
  }
}

// 页面加载时获取选项
onMounted(() => {
  getTagCategoryOptions()
})

const handleSubmit = async (values: any) => {
  loading.value = true
  try {
    const res = await uploadPictureByBatchUsingPost({
      ...formData,
    })
    if (res.data.code === 0 && res.data.data) {
      message.success(`创建成功，共 ${res.data.data} 条`)
      router.push({
        path: '/',
      })
    } else {
      message.error('创建失败，' + res.data.message)
    }
  } catch (error) {
    message.error('请求失败，请检查网络或接口配置')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
#addPictureBatchPage {
  max-width: 360px;
  margin: 0 auto;
}
</style>
