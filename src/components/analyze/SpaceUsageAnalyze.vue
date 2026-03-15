<template>
  <div class="space-usage-analyze">
    <a-flex gap="large" vertical>
      <a-flex gap="middle">
        <a-card title="存储空间" style="width: 50%" :loading="loading">
          <div class="dashboard-container">
            <h3>
              {{ formatSize(usageData.usedSize) }} /
              {{ usageData.maxSize ? formatSize(usageData.maxSize) : '无限制' }}
            </h3>
            <a-progress
              type="dashboard"
              :percent="Number((usageData.sizeUsageRatio ?? 0).toFixed(1))"
            />
          </div>
        </a-card>

        <a-card title="图片数量" style="width: 50%" :loading="loading">
          <div class="dashboard-container">
            <h3>{{ usageData.usedCount ?? 0 }} / {{ usageData.maxCount ?? '无限制' }}</h3>
            <a-progress
              type="dashboard"
              :percent="Number((usageData.countUsageRatio ?? 0).toFixed(1))"
            />
          </div>
        </a-card>
      </a-flex>

      <a-card title="空间图片分类分析" :loading="loading">
        <v-chart
          v-if="categoryDataList.length > 0"
          :option="chartOptions"
          style="height: 320px"
          autoresize
        />
        <a-empty v-else description="暂无分类数据" style="margin: 50px 0" />
      </a-card>
    </a-flex>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import { formatSize } from '@/utils'
import { getSpaceUsageAnalyzeUsingPost } from '@/api/spaceAnalyzeController'
import { getSpaceCategoryAnalyzeUsingPost } from '@/api/spaceCategoryAnalyzeController'

import VChart from 'vue-echarts'
import 'echarts'

interface Props {
  queryAll?: boolean
  queryPublic?: boolean
  spaceId?: number
}

const props = withDefaults(defineProps<Props>(), {
  queryAll: false,
  queryPublic: false,
})

// --- 数据状态定义 ---
const loading = ref(true)

const categoryDataList = ref<API.SpaceCategoryAnalyzeResponse[]>([])

const usageData = ref<API.SpaceUsageAnalyzeResponse>({
  usedSize: 0,
  maxSize: 0,
  sizeUsageRatio: 0,
  usedCount: 0,
  maxCount: 0,
  countUsageRatio: 0,
})

// --- 图表配置 ---
const chartOptions = computed(() => {
  const pieData = categoryDataList.value.map((item) => ({
    name: item.category || '未分类',
    value: item.count,
  }))

  return {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b} : {c} ({d}%)',
    },
    legend: {
      orient: 'vertical',
      left: 'left',
    },
    series: [
      {
        name: '图片分类',
        type: 'pie',
        radius: '60%',
        data: pieData,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      },
    ],
  }
})

// --- 获取数据逻辑 ---
const fetchData = async () => {
  loading.value = true
  try {
    const params = {
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: props.spaceId,
    }

    const [categoryRes, usageRes] = await Promise.all([
      getSpaceCategoryAnalyzeUsingPost(params),
      getSpaceUsageAnalyzeUsingPost(params),
    ])

    if (categoryRes.data.code === 0) {
      categoryDataList.value = categoryRes.data.data ?? []
    } else {
      message.error('获取分类图表数据失败：' + categoryRes.data.message)
    }

    if (usageRes.data.code === 0 && usageRes.data.data) {
      usageData.value = usageRes.data.data
    } else {
      message.error('获取空间容量信息失败：' + usageRes.data.message)
    }
  } catch (error: any) {
    message.error('请求分析数据异常：' + error.message)
  } finally {
    loading.value = false
  }
}

watchEffect(() => {
  fetchData()
})
</script>

<style scoped>
.space-usage-analyze {
  /* 外层容器 */
}

.dashboard-container {
  height: 200px;
  text-align: center;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.dashboard-container h3 {
  margin-bottom: 16px;
  color: #333;
  font-weight: 500; /* ✨ 让标题稍微清秀一点 */
}
</style>
