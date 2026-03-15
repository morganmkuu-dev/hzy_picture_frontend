<template>
  <div class="space-user-analyze">
    <a-card title="用户上传行为分析" :loading="loading">
      <template #extra>
        <a-space>
          <a-segmented v-model:value="timeDimension" :options="timeDimensionOptions" />
          <a-input-search
            placeholder="请输入用户 ID"
            enter-button="搜索"
            allow-clear
            @search="doSearch"
          />
        </a-space>
      </template>

      <v-chart
        v-if="dataList && dataList.length > 0"
        :option="chartOptions"
        style="height: 320px; max-width: 100%"
        autoresize
      />
      <a-empty v-else description="暂无该用户的上传数据" style="margin: 50px 0" />
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import { getSpaceUserAnalyzeUsingPost } from '@/api/spaceUserAnalyzeController' // 确保你的 API 路径正确

// 引入 ECharts 核心和 VueECharts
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

// 图表数据状态
const dataList = ref<any[]>([]) // ✨ 修复：改回 any 或对应的 SpaceUserAnalyzeResponse
const loading = ref(true)

// 搜索条件状态
const userId = ref<string>()
const timeDimension = ref<string>('day')
const timeDimensionOptions = [
  { label: '日', value: 'day' },
  { label: '周', value: 'week' },
  { label: '月', value: 'month' },
]

// 触发用户搜索
const doSearch = (value: string) => {
  userId.value = value
}

// ✨ 修复 1：动态计算 ECharts 配置，加入高颜值的渐变面积图 (Area Chart)
const chartOptions = computed(() => {
  const periods = dataList.value.map((item) => item.period) // 时间区间
  const counts = dataList.value.map((item) => item.count) // 上传数量

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: periods,
      name: '时间区间',
      boundaryGap: false, // 折线图从Y轴边缘开始，更好看
    },
    yAxis: {
      type: 'value',
      name: '上传数量',
    },
    series: [
      {
        name: '上传数量',
        type: 'line',
        data: counts,
        smooth: true, // 平滑曲线
        itemStyle: {
          color: '#5470c6',
        },
        // ✨ 高颜值魔法：渐变色填充区域
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(84, 112, 198, 0.5)' },
              { offset: 1, color: 'rgba(84, 112, 198, 0.05)' },
            ],
          },
        },
        emphasis: {
          focus: 'series',
        },
      },
    ],
  }
})

// ✨ 修复 2：清理了外面裸露的 async/await 请求，全部封装进 fetchData，并增加容错
const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceUserAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: props.spaceId,
      timeDimension: timeDimension.value,
      userId: userId.value, // 如果为空就是搜所有人
    })

    if (res.data.code === 0) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取用户分析数据失败：' + res.data.message)
    }
  } catch (error: any) {
    message.error('请求分析数据异常：' + error.message)
  } finally {
    loading.value = false
  }
}

/**
 * 监听变量，由于 userId 和 timeDimension 都是响应式的
 * 只要改变了（比如点击了 segmented、执行了 doSearch），会自动触发重载！
 */
watchEffect(() => {
  fetchData()
})
</script>

<style scoped>
.space-user-analyze {
  /* 外层样式 */
}
</style>
