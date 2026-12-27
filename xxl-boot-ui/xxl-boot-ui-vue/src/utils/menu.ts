/**
 * 菜单领域工具模块（menu.ts）
 *
 * 职责：
 *   - 提供"后端路由树 → UI 菜单渲染"所需的工具，供 Sidebar、TopBar、MixTopBar、MixSidebar、HeaderSearch 等组件复用；
 *   - 收敛隐藏菜单过滤、包裹节点提升、激活菜单解析、路径解析、菜单搜索、可见菜单数量计算等公共逻辑；
 *   - 包含纯函数（无状态、无副作用）与组合式函数 useVisibleMenuCount（顶部可见菜单数量计算）。
 * @author xuxueli 2026-12-27
 */
import { isExternal, isHttp } from '@/utils/validate'
import { getNormalPath } from '@/utils/common'
import type { RouteData } from '@/store/modules/routes'
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 过滤隐藏菜单（hidden 标记为 true 的路由不展示）
 */
export function filterMenuRoutes(routes: RouteData[]): RouteData[] {
  return routes.filter((route) => !route.hidden)
}

/**
 * 提升 meta=null 的包装节点为首个子路由
 *   - 后端构建根节点"菜单"时会生成 meta=null 的 Layout 包装节点，仅含单个模拟子路由；
 *   - 渲染顶层菜单时直接用该子路由替代包装节点，避免多一层无效层级。
 */
export function promoteSingleChildRoutes(routes: RouteData[]): RouteData[] {
  return routes.map((menu) => {
    if (!menu.meta && menu.children && menu.children.length > 0) {
      return menu.children[0] as RouteData
    }
    return menu
  })
}

/**
 * 解析当前激活菜单路径：优先取 meta.activeMenu，否则取 route.path
 *
 * @param route 当前路由
 * @returns 激活菜单路径
 */
export function resolveActiveMenu(route: { path: string; meta?: { activeMenu?: string } }): string {
  return route.meta?.activeMenu || route.path
}

/**
 * 解析菜单路由路径（内部路由 / 外部链接 / query 统一处理）
 *   - 子路由本身是外部链接：直接返回，不走内部路由拼接；
 *   - 父级基准路径是外部链接：子路由也无法拼接，直接返回父级路径；
 *   - 绝对路径（以 / 开头）：直接使用（getNormalPath 规范化）；
 *   - 相对路径：拼接 basePath / routePath；
 *   - routeQuery 存在时一并返回，用于携带路由参数。
 */
export function resolveMenuPath(routePath: string | undefined, basePath?: string): string
export function resolveMenuPath(
  routePath: string | undefined,
  basePath?: string,
  routeQuery?: string
): string | { path: string; query: Record<string, unknown> }
export function resolveMenuPath(
  routePath: string | undefined,
  basePath = '',
  routeQuery?: string
): string | { path: string; query: Record<string, unknown> } {
  /* 子路由本身是外部链接：直接返回，不走内部路由拼接 */
  if (isExternal(routePath || '')) {
    return routePath as string
  }

  /* 父级基准路径是外部链接：子路由也无法拼接，直接返回父级路径 */
  if (isExternal(basePath)) {
    return basePath
  }

  /* 以 / 开头的是绝对路径，无需拼接 basePath */
  if (routePath && routePath.startsWith('/')) {
    /* routeQuery 是 JSON 字符串，解析为对象后和 path 一起返回 */
    if (routeQuery) {
      return { path: getNormalPath(routePath), query: JSON.parse(routeQuery) as Record<string, unknown> }
    }
    return getNormalPath(routePath)
  }

  /* 相对路径：拼接 basePath / routePath；有 query 时一并携带 */
  if (routeQuery) {
    return { path: getNormalPath(basePath + '/' + routePath), query: JSON.parse(routeQuery) as Record<string, unknown> }
  }
  return getNormalPath(basePath + '/' + (routePath || ''))
}

/**
 * 菜单搜索项：可搜索菜单节点
 */
export interface MenuSearchItem {
  path: string
  title: string[]
  icon: string
  query?: string
}

/**
 * 递归遍历路由树生成可搜索菜单列表
 *   - 每项含 path / title（路径层级串联）/ icon / query；
 *   - 叶节点（无 children 或 children 为空）才加入结果，非叶节点作为前缀聚合；
 *   - 供 HeaderSearch 菜单搜索复用。
 */
export function resolveMenuSearchItems(routes: RouteData[], basePath = '', prefixTitle: string[] = []): MenuSearchItem[] {
  let res: MenuSearchItem[] = []
  for (const r of routes) {
    /* 跳过隐藏路由 */
    if (r.hidden) {
      continue
    }

    /* 节点初始化：无 path 的纯目录节点以空串占位，仅作子路由前缀 */
    const p = r.path ? (r.path.length > 0 && r.path[0] === '/' ? r.path : '/' + r.path) : ''
    const data: MenuSearchItem = {
      path: !isHttp(r.path as string) ? getNormalPath(p) : (r.path as string),
      title: [...prefixTitle],
      icon: ''
    }

    /* 有 meta.title 时追加到标题链中 */
    if (r.meta && r.meta.title) {
      data.title = [...data.title, r.meta.title]
      data.icon = r.meta.icon as string

      /* 叶节点：目录无下级时不可跳转，仅菜单加入搜索结果 */
      if ((!r.children || r.children.length === 0) && r.meta.menuType !== 0) {
        res.push(data)
      }
    }

    /* 携带 query 参数 */
    if (r.query) {
      data.query = r.query as string
    }

    /* 递归子路由 */
    if (r.children) {
      const tempRoutes = resolveMenuSearchItems(r.children, data.path, data.title)
      if (tempRoutes.length >= 1) {
        res = [...res, ...tempRoutes]
      }
    }
  }
  return res
}

/**
 * 组合式函数：顶部可见菜单数量（useVisibleMenuCount）
 *   - 根据容器宽度动态计算顶部可显示的菜单数量，超出部分折叠到"更多"下拉；
 *   - 供 TopBar、MixTopBar 顶部导航复用。
 *
 * @param defaultValue - 初始可见数量，挂载后立即根据容器宽度重新计算
 * @returns visibleNumber：可见菜单数量（响应式）
 */
export function useVisibleMenuCount(defaultValue = 5) {
  const visibleNumber = ref(defaultValue) /* 可见菜单数量阈值，动态计算 */

  /*
   * 根据容器宽度计算可显示的菜单数量
   */
  function setVisibleNumber() {
    /* 可视区域1/3计算可显示菜单 */
    const width = document.body.getBoundingClientRect().width / 3
    visibleNumber.value = Math.max(1, parseInt(String(width / 85)))
  }

  onMounted(() => {
    setVisibleNumber()
    window.addEventListener('resize', setVisibleNumber)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('resize', setVisibleNumber)
  })

  return { visibleNumber }
}
