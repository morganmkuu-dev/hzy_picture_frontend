<template>
  <div id="addPicturePage">
    <h2 style="margin-bottom: 16px">
      {{ route.query?.id ? '修改图片' : '创建图片' }}
    </h2>

    <a-typography-paragraph v-if="spaceId" type="secondary">
      保存至空间：<a :href="`/space/${spaceId}`" target="_blank">{{ spaceId }}</a>
    </a-typography-paragraph>

    <a-tabs v-model:activeKey="uploadType">
      <a-tab-pane key="file" tab="文件上传">
        <PictureUpload :picture="picture" :spaceId="spaceId" :onSuccess="onSuccess" />
      </a-tab-pane>
      <a-tab-pane key="url" tab="URL 上传" force-render>
        <UrlPictureUpload :picture="picture" :spaceId="spaceId" :onSuccess="onSuccess" />
      </a-tab-pane>
    </a-tabs>

    <a-form v-if="picture" layout="vertical" :model="pictureForm" @finish="handleSubmit">
      <a-form-item v-if="picture.url">
        <a-space wrap>
          <a-button type="primary" ghost :loading="aiLoading" @click="doAIFill">
            AI 智能填充
          </a-button>
          <a-button type="primary" ghost @click="isCropperVisible = true"> ✂️ 裁剪图片 </a-button>
          <a-button type="primary" ghost :icon="h(FullscreenOutlined)" @click="doImagePainting">
            🌌 AI 扩图
          </a-button>
        </a-space>
      </a-form-item>

      <a-form-item label="名称" name="name">
        <a-input v-model:value="pictureForm.name" placeholder="请输入名称" />
      </a-form-item>

      <a-form-item label="简介" name="introduction">
        <a-textarea
          v-model:value="pictureForm.introduction"
          placeholder="请输入简介"
          :rows="2"
          autoSize
          allowClear
        />
      </a-form-item>

      <a-form-item label="分类" name="category">
        <a-auto-complete
          v-model:value="pictureForm.category"
          :options="categoryOptions"
          :filter-option="filterCategoryOption"
          placeholder="请输入分类"
          allowClear
        />
      </a-form-item>

      <a-form-item label="标签" name="tags">
        <a-select
          v-model:value="pictureForm.tags"
          :options="tagOptions"
          mode="tags"
          placeholder="请输入标签"
          allowClear
        />
      </a-form-item>

      <a-form-item>
        <a-button type="primary" html-type="submit" style="width: 100%" :loading="submitLoading">
          {{ route.query?.id ? '修改并保存' : '创建并保存' }}
        </a-button>
      </a-form-item>
    </a-form>

    <a-modal v-model:open="isCropperVisible" title="裁剪图片" :footer="false" width="800px">
      <ImageCropper
        v-if="isCropperVisible && picture?.url"
        ref="imageCropperRef"
        :imageUrl="picture.url"
        :picture="picture"
        :spaceId="spaceId"
        :space="space"
        @confirm="handleCropConfirm"
        @refresh="getOldPicture"
        :onSuccess="onSuccess"
      />
    </a-modal>

    <ImageOutPainting
      ref="imageOutPaintingRef"
      :picture="picture"
      :spaceId="spaceId"
      @success="onImageOutPaintingSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, h, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { message } from 'ant-design-vue'
import { FullscreenOutlined } from '@ant-design/icons-vue'

// --- 组件引入 ---
import PictureUpload from '@/components/PictureUpload.vue'
import UrlPictureUpload from '@/components/UrlPictureUpload.vue'
import ImageCropper from '@/components/ImageCropper.vue'
import ImageOutPainting from '@/components/ImageOutPainting.vue'

// --- API 引入 ---
import {
  editPictureUsingPost,
  getPictureVoByIdUsingGet,
  listPictureTagCategoryUsingGet,
  analyzePictureByAiUsingPost,
  uploadPictureUsingPost,
  uploadPictureByUrlUsingPost,
  deletePictureUsingPost,
} from '@/api/pictureController'
import { getSpaceVoByIdUsingGet } from '@/api/spaceController'

// --- 基础状态与路由 ---
const router = useRouter()
const route = useRoute()

const picture = ref<API.PictureVO>()
const originalPicture = ref<API.PictureVO>() // 备份原始数据，用于撤销
const space = ref<API.SpaceVO>()
const pictureForm = reactive<API.PictureEditRequest>({})

const uploadType = ref<'file' | 'url'>('file')
const isSubmitted = ref(false)
const submitLoading = ref(false)

const spaceId = computed(() => route.query?.spaceId as string | undefined)

// 图片上传/处理成功后的通用回调
const onSuccess = (newPicture: API.PictureVO) => {
  picture.value = newPicture
  pictureForm.name = newPicture.name
}

// === 空间信息获取 ===
const fetchSpace = async (id?: string) => {
  if (!id) return
  try {
    const res = await getSpaceVoByIdUsingGet({ id })
    if (res.data.code === 0 && res.data.data) {
      space.value = res.data.data
    }
  } catch (error) {
    console.error('获取空间信息失败', error)
  }
}

// 监听路由参数变化获取空间信息，替代粗暴的 watchEffect
watch(
  () => spaceId.value,
  (newId) => fetchSpace(newId),
  { immediate: true },
)

// === AI 智能填充 ===
const aiLoading = ref(false)
const doAIFill = async () => {
  if (!picture.value?.url) {
    message.warning('请先等待图片上传完成！')
    return
  }
  aiLoading.value = true
  try {
    const res = await analyzePictureByAiUsingPost({ pictureUrl: picture.value.url })
    if (res.data.code === 0 && res.data.data) {
      const aiData = res.data.data
      // 使用扩展运算符优雅覆盖，保留原有且 AI 未识别出的字段
      Object.assign(pictureForm, {
        introduction: aiData.introduction || pictureForm.introduction,
        category: aiData.category || pictureForm.category,
        tags: aiData.tags?.length ? aiData.tags : pictureForm.tags,
      })
      message.success('AI 识别完成，已自动填充！')
    } else {
      message.error('AI 识别失败：' + res.data.message)
    }
  } catch (error) {
    message.error('网络请求失败，请检查 API 配置')
  } finally {
    aiLoading.value = false
  }
}

// === ✂️ 裁剪 ===
const isCropperVisible = ref(false)
const handleCropConfirm = async (file: File) => {
  if (!picture.value?.id) return
  const hideMessage = message.loading('正在上传裁剪后的图片...', 0)
  try {
    const res = await uploadPictureUsingPost(
      { id: picture.value.id, spaceId: spaceId.value },
      {},
      file,
    )
    const responseData = res.data as any
    if (responseData.code === 0 && responseData.data) {
      message.success('图片裁剪并更新成功！')
      picture.value = responseData.data
      isCropperVisible.value = false
    } else {
      message.error('裁剪上传失败：' + responseData.message)
    }
  } catch (error) {
    message.error('网络请求失败')
  } finally {
    hideMessage()
  }
}

// === 🌌 AI 扩图 ===
const imageOutPaintingRef = ref()
const doImagePainting = () => {
  imageOutPaintingRef.value?.openModal()
}
const onImageOutPaintingSuccess = (newPicture: API.PictureVO) => {
  picture.value = newPicture
}

// === 提交表单 ===
const handleSubmit = async (values: any) => {
  const pictureId = picture.value?.id
  if (!pictureId) return

  submitLoading.value = true
  try {
    const res = await editPictureUsingPost({
      id: pictureId,
      spaceId: spaceId.value,
      ...values,
    })

    if (res.data.code === 0 && res.data.data) {
      message.success(route.query?.id ? '修改成功' : '创建成功')
      isSubmitted.value = true // 标记成功提交，拦截器将放行
      router.push({ path: `/picture/${pictureId}` })
    } else {
      message.error('操作失败，' + res.data.message)
    }
  } catch (error) {
    message.error('提交请求失败')
  } finally {
    submitLoading.value = false
  }
}

// === 数据字典与老图初始化 ===
const categoryOptions = ref<{ value: string; label: string }[]>([])
const tagOptions = ref<{ value: string; label: string }[]>([])

const getTagCategoryOptions = async () => {
  try {
    const res = await listPictureTagCategoryUsingGet()
    if (res.data.code === 0 && res.data.data) {
      tagOptions.value = (res.data.data.tagList ?? []).map((data: string) => ({
        value: data,
        label: data,
      }))
      categoryOptions.value = (res.data.data.categoryList ?? []).map((data: string) => ({
        value: data,
        label: data,
      }))
    }
  } catch (error) {
    console.error('获取标签分类失败', error)
  }
}

const filterCategoryOption = (inputValue: string, option: any) => option.value.includes(inputValue)

const getOldPicture = async () => {
  const id = route.query?.id as string
  if (!id) return

  try {
    const res = await getPictureVoByIdUsingGet({ id: id as any })
    if (res.data.code === 0 && res.data.data) {
      const data = res.data.data
      picture.value = data
      originalPicture.value = JSON.parse(JSON.stringify(data)) // 深拷贝备份

      // 回显表单数据
      pictureForm.name = data.name
      pictureForm.introduction = data.introduction
      pictureForm.category = data.category
      pictureForm.tags = data.tags
    }
  } catch (error) {
    console.error('获取老图片信息失败', error)
  }
}

onMounted(() => {
  getTagCategoryOptions()
  getOldPicture()
})

// === ✨ 修复 2：静默后台清理，绝不阻塞路由 ===
// 抽离独立的后台处理函数，利用闭包保存当时的数据状态，防止组件销毁导致变量丢失
const backgroundCleanup = async (
  currentPic: API.PictureVO,
  origPic?: API.PictureVO,
  sId?: string,
) => {
  if (origPic) {
    // 场景一：修改老图片跑路
    if (currentPic.url !== origPic.url) {
      try {
        await uploadPictureByUrlUsingPost({
          id: origPic.id,
          spaceId: sId,
          fileUrl: origPic.url,
        })
        await editPictureUsingPost({
          id: origPic.id,
          spaceId: sId,
          name: origPic.name,
          introduction: origPic.introduction,
          category: origPic.category,
          tags: origPic.tags,
        })
        message.info('系统已在后台为您撤销未保存的图片修改')
      } catch (error) {
        console.error('恢复原图失败', error)
      }
    }
  } else {
    // 场景二：创建新图跑路，清理草稿
    try {
      await deletePictureUsingPost({ id: currentPic.id })
      // message.info('已自动清理废弃的图片草稿') // 可选提示
    } catch (error) {
      console.error('清理废弃草稿失败', error)
    }
  }
}

onBeforeRouteLeave((to, from) => {
  // 如果没有点击提交，并且图片已经传到了服务器（产生了 id）
  if (!isSubmitted.value && picture.value?.id) {
    // 直接启动后台静默任务，不加 await
    backgroundCleanup(picture.value, originalPicture.value, spaceId.value)
  }
  // 立刻放行路由，保证页面丝滑跳转
  return true
})
</script>

<style scoped>
#addPicturePage {
  max-width: 480px;
  margin: 0 auto;
}
</style>
