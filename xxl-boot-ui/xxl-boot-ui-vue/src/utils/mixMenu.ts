/**
 * @fileoverview 混合菜单工具模块
 * @description 仅服务于 mix 模式，独立派生顶部一级菜单与左侧菜单数据，与 side/top 模式隔离
 * @author xuxueli 2026-12-27
 */
import type { RouteData } from '@/store/modules/routes'
import { filterMenuRoutes, promoteSingleChildRoutes } from '@/utils/menu'

/**
 * 判断节点是否存在可见子菜单（hidden 子项不计入）
 *
 * @param route 菜单节点
 * @returns 是否存在可见子菜单
 */
export function hasVisibleChildren(route: RouteData): boolean {
  return !!route.children && route.children.some((child) => !child.hidden)
}

/**
 * 判断一级目录是否为空目录（无可见子菜单）
 *
 * @param route 一级菜单节点
 * @returns 是否为空目录
 */
export function isEmptyMixCatalog(route: RouteData): boolean {
  return route.meta?.menuType === 0 && !hasVisibleChildren(route)
}

/**
 * 构建顶部一级菜单列表：过滤隐藏项，根级菜单包装节点提升为真实菜单节点
 *
 * @param routes 顶级动态路由树
 * @returns 一级菜单列表
 */
export function getMixTopMenus(routes: RouteData[]): RouteData[] {
  return promoteSingleChildRoutes(filterMenuRoutes(routes))
}

/**
 * 判断 targetPath 是否匹配菜单节点的子孙路由
 *
 * @param route      菜单节点
 * @param targetPath 目标路由路径
 * @returns 是否匹配
 */
function matchMenuDescendant(route: RouteData, targetPath: string): boolean {
  if (!route.children) return false
  return route.children.some((child) => {
    if (!child.path) return false
    if (targetPath === child.path || targetPath.startsWith(child.path + '/') || targetPath.startsWith(child.path + '?')) {
      return true
    }
    return matchMenuDescendant(child, targetPath)
  })
}

/**
 * 查找包含指定路由的一级菜单节点
 *
 * @param routes      顶级动态路由树
 * @param currentPath 当前路由路径
 * @returns 命中的一级菜单节点；未命中返回 null
 */
function findActiveTopMenu(routes: RouteData[], currentPath: string): RouteData | null {
  return (
    routes.find((menu) => {
      if (menu.hidden || menu.path === '/') return false
      return matchMenuDescendant(menu, currentPath)
    }) ?? null
  )
}

/**
 * 解析当前路径命中的一级菜单路径
 *
 * @param routes 顶级动态路由树
 * @param path   当前路由路径
 * @returns 一级菜单路径；未命中返回空字符串
 */
export function resolveMixTopPath(routes: RouteData[], path: string): string {
  return findActiveTopMenu(routes, path)?.path ?? ''
}

/**
 * 构建混合模式左侧菜单：
 *   - 选中的一级菜单存在可见子菜单时，展示其下级菜单；
 *   - 不存在可见子菜单（一级菜单或空目录）时，展示该菜单/目录自身。
 *
 * @param routes        顶级动态路由树
 * @param activeTopPath 当前选中一级菜单路径
 * @returns 左侧菜单列表
 */
export function getMixSidebarMenus(routes: RouteData[], activeTopPath: string): RouteData[] {
  if (!activeTopPath) return []
  const activeTopMenu = getMixTopMenus(routes).find((route) => route.path === activeTopPath)
  if (!activeTopMenu) return []
  if (hasVisibleChildren(activeTopMenu)) {
    return filterMenuRoutes(activeTopMenu.children ?? [])
  }
  return [activeTopMenu]
}
