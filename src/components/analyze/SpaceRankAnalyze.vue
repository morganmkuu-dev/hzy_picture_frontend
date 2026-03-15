<template>
  <div class="space-rank-analyze">
    <a-card title="空间使用排行" :loading="loading">
      <v-chart
        v-if="dataList && dataList.length > 0"
        :option="chartOptions"
        style="height: 320px; max-width: 100%"
        autoresize
      />
      <a-empty v-else description="暂无空间排行数据" style="margin: 50px 0" />
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import { getSpaceRankAnalyzeUsingPost } from '@/api/spaceRankAnalyzeController'

// 必须显式引入 ECharts 相关组件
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

// 图表数据状态 (✨ 修复：改回 any 或 API.Space，不要用 CategoryAnalyze 的类型)
const dataList = ref<any[]>([])
const loading = ref(true)

// ✨ 核心重构：将竖向柱状图改为横向条形图（排行榜标准样式）
const chartOptions = computed(() => {
  // 后端返回的数据通常是降序的（第一名在最前面）
  // 但 ECharts 的横向条形图中，数组最前面的数据会画在 Y 轴的最下面
  // 所以我们需要用 .reverse() 把数组翻转一下，让第一名显示在最顶端！
  const spaceNames = dataList.value.map((item) => item.spaceName || '未命名空间').reverse()
  const usageData = dataList.value
    .map((item) => (item.totalSize / (1024 * 1024)).toFixed(2))
    .reverse()

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    grid: {
      left: '3%',
      right: '6%', // 给右侧数值预留一点空间
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      name: '空间使用量 (MB)',
      nameTextStyle: {
        color: '#999',
      },
      splitLine: {
        lineStyle: { type: 'dashed' }, // 网格线改为虚线，UI更现代
      },
    },
    yAxis: {
      type: 'category',
      data: spaceNames,
      axisLabel: {
        width: 100, // 限制名字最大宽度
        overflow: 'truncate', // 名字太长自动省略号
      },
    },
    series: [
      {
        name: '空间使用量 (MB)',
        type: 'bar',
        data: usageData,
        barWidth: '50%', // 柱子宽度稍微收一点，看起来更精致
        itemStyle: {
          color: '#5470C6',
          borderRadius: [0, 4, 4, 0], // ✨ 魔法细节：只在柱子的右侧加上圆角
        },
        label: {
          show: true,
          position: 'right', // 柱子右侧直接显示数值
          formatter: '{c} MB', // 格式化加上单位
          color: '#666',
        },
      },
    ],
  }
})

/**
 * 加载数据
 */
const fetchData = async () => {
  loading.value = true
  try {
    const res = await getSpaceRankAnalyzeUsingPost({
      queryAll: props.queryAll,
      queryPublic: props.queryPublic,
      spaceId: props.spaceId,
      // 可以在这里显式传一个 topN 参数，具体看你后端接口怎么定义的
      topN: 10,
    })

    if (res.data.code === 0) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取排行数据失败：' + res.data.message)
    }
  } catch (error: any) {
    message.error('请求排行数据异常：' + error.message)
  } finally {
    loading.value = false
  }
}

/**
 * 监听变量，改变时触发数据的重新加载
 */
watchEffect(() => {
  fetchData()
})
</script>

<style scoped>
.space-rank-analyze {
  /* 外层样式 */
}
</style>
