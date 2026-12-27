<!--
  组件：Sidebar（side 模式侧边栏）
  功能：解析 side 模式菜单数据与当前激活菜单，交由 SidebarShell 渲染
  @author xuxueli 2026-12-27
-->
<template>
  <SidebarShell :menus="sidebarRouters" :active-menu="activeMenu" />
</template>

<script setup lang="ts">
import SidebarShell from './SidebarShell.vue'
import { useRoutesStore } from '@/store'
import type { RouteData } from '@/store/modules/routes'
import { resolveActiveMenu } from '@/utils/menu'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const store = useRoutesStore()

/*
 * 侧边栏路由列表：side 模式全量展示
 */
const sidebarRouters = computed<RouteData[]>(() => store.fullRoutes)

/*
 * 当前激活菜单
 */
const activeMenu = computed(() => resolveActiveMenu(route))
</script>
