<!--
  组件：MixSidebar（混合模式侧边栏）
  功能：mix 模式下固定展示，根据当前选中一级菜单派生左侧菜单数据，并交由 SidebarShell 渲染
  数据流：MixTopBar 写入 mixMenuStore.activeTopPath → 本组件派生 mixMenus / activeMenu → SidebarShell 展示
  说明：菜单数据独立派生，不复用 side/top 模式的菜单数据与显隐状态
  @author xuxueli 2026-12-27
-->
<template>
  <!-- active-menu 控制高亮项；menu-key 绑定一级菜单路径，切换一级菜单时重置菜单内部状态 -->
  <SidebarShell :menus="mixMenus" :active-menu="activeMenu" :menu-key="mixMenuStore.activeTopPath" />
</template>

<script setup lang="ts">
import SidebarShell from './SidebarShell.vue'
import { useMixMenuStore, useRoutesStore } from '@/store'
import type { RouteData } from '@/store/modules/routes'
import { resolveActiveMenu } from '@/utils/menu'
import { getMixSidebarMenus, resolveMixTopPath } from '@/utils/mixMenu'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const mixMenuStore = useMixMenuStore()
const routesStore = useRoutesStore()

/*
 * 左侧菜单数据：
 *   - 选中的一级菜单存在可见子菜单时，展示其下级菜单；
 *   - 不存在可见子菜单（一级菜单或空目录）时，展示该菜单/目录自身
 */
const mixMenus = computed<RouteData[]>(() => getMixSidebarMenus(routesStore.dynamicRoutes, mixMenuStore.activeTopPath))

/*
 * 当前路由归属的一级菜单路径：用于判断当前页面是否仍在选中的一级菜单分支内
 */
const currentTopPath = computed(() => resolveMixTopPath(routesStore.dynamicRoutes, route.path))

/*
 * 当前激活菜单路径：
 *   - 当前路由属于选中的一级菜单分支：高亮当前页面（支持 meta.activeMenu 覆盖）；
 *   - 当前路由不属于选中分支（如顶部点击目录但尚未跳转子页）：回退高亮一级菜单路径
 */
const activeMenu = computed(() => {
  if (currentTopPath.value && currentTopPath.value === mixMenuStore.activeTopPath) {
    return resolveActiveMenu(route)
  }
  return mixMenuStore.activeTopPath
})
</script>
