/**
 * 名称：混合菜单状态 Store
 * 功能：仅服务于 mix 模式，保存当前选中的一级菜单路径，与 side/top 模式菜单状态隔离
 * @author xuxueli 2026-12-27
 */
import { defineStore } from 'pinia'

/** 混合菜单状态 */
interface MixMenuState {
  /** 当前选中的一级菜单路径 */
  activeTopPath: string
}

const useMixMenuStore = defineStore('mixMenu', {
  state: (): MixMenuState => ({
    activeTopPath: ''
  }),
  actions: {
    /**
     * 设置当前选中的一级菜单路径
     *
     * @param path - 一级菜单路径
     */
    setActiveTopPath(path: string) {
      this.activeTopPath = path
    },
    /**
     * 重置选中状态（切换导航模式等场景下调用）
     */
    reset() {
      this.activeTopPath = ''
    }
  }
})

export default useMixMenuStore
