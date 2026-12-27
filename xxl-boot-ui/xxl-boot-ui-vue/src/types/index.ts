/**
 * @fileoverview 通用基础结构
 * @description
 *    覆盖项目通用类型：后端统一返回、分页、枚举数据、字典数据、登录认证、动态路由、页面 UI 状态等；
 *    对应后端 com.xxl.tool.response.Response、com.xxl.sso.core.model.LoginInfo 等
 * @author xuxueli 2026-11-22
 */
import type { FormRules } from 'element-plus'

// --------------------------------- 通用返回结构 ---------------------------------

/**
 * 后端统一返回结构
 * - code：200 成功，301 未授权，其他为业务失败
 * - msg：提示信息
 * - data：返回数据
 */
export interface Response<T = unknown> {
  code: number
  msg: string
  data: T
}

/**
 * 后端分页返回结构（存放于 response.data）
 * - data：数据列表
 * - total：总条数
 */
export interface PageModel<T> {
  data: T[]
  total: number
}

// --------------------------------- 枚举数据（loadEnumItem） ---------------------------------

/**
 * 枚举项统一结构
 * 对应 loadEnumItem 接口返回项（如 MessageCategoryEnum、MessageStatusEnum）
 */
export interface EnumOption {
  /** 枚举编码 */
  code: number | string
  /** 展示标题 */
  title?: string
  [key: string]: unknown
}

// --------------------------------- 字典数据（useDict / loadDictItem） ---------------------------------

/**
 * 字典项通用结构（useDict 组合式函数返回的每一项）
 * 由后端 loadDictItem 字段映射为 { label, value }，供 el-option / DictTag 使用
 */
export interface DictTagOption {
  /** 展示文案 */
  label?: string | number
  /** 字典值 */
  value?: number | string
  /** Element Plus 标签类型（预留） */
  elTagType?: string
  /** Element Plus 标签自定义类（预留） */
  elTagClass?: string
}

// --------------------------------- 登录认证 ---------------------------------

/**
 * 登录用户信息
 * 对应 xxl-sso（com.xxl.sso.core.model.LoginInfo），/auth/loginCheck 返回
 */
export interface LoginInfo {
  /** 用户ID */
  userId: string | number
  /** 用户名 */
  userName: string
  /** 真实姓名 */
  realName: string
  /** 附加信息 */
  extraInfo?: Record<string, string>
  /** 角色标识集合 */
  roleList: string[]
  /** 权限标识集合 */
  permissionList: string[]
  [key: string]: unknown
}

// --------------------------------- 动态菜单（后端菜单） ---------------------------------

/**
 * 后端菜单节点（/getMenus 返回）
 * 仅业务字段，不含任何路由/组件语义，由前端适配为路由
 */
export interface MenuNode {
  /** 资源 ID */
  id: number
  /** 父节点 ID */
  parentId: number
  /** 菜单名称 */
  name: string
  /** 类型：0-目录、1-菜单 */
  type: number
  /** 菜单地址：内部路径或 http(s) 外链 */
  url?: string
  /** 图标标识（由 UI 库解析） */
  icon?: string
  /** 排序 */
  order?: number
  /** 显示状态：0-显示、1-隐藏 */
  visible: number
  /** 子菜单 */
  children?: MenuNode[]
}

// --------------------------------- 布局与导航 ---------------------------------

/** 菜单导航模式：side=左侧、mix=混合、top=顶部 */
export type NavType = 'side' | 'mix' | 'top'

/** 组件尺寸（Element Plus 组件全局尺寸）：large=较大、default=默认、small=稍小 */
export type AppSize = 'large' | 'default' | 'small'

// --------------------------------- 页面 UI 状态（列表页通用） ---------------------------------

/**
 * 表格 UI 状态（列表页通用）
 * 覆盖列表/分页/加载/搜索栏/多选等常见表格状态
 */
export interface TableState<T = unknown> {
  /** 数据列表 */
  list: T[]
  /** 总条数（分页接口） */
  total: number
  /** 加载状态 */
  loading: boolean
  /** 是否显示搜索栏 */
  showSearch?: boolean
  /** 选中行 ID 数组 */
  ids: number[]
  /** 是否单选（多选数量不为 1 时禁用"修改"） */
  single?: boolean
  /** 是否多选（无选中时禁用"删除"） */
  multiple?: boolean
}

/**
 * 表单弹窗 UI 状态（列表页通用）
 * 覆盖弹窗显隐、标题、表单数据与校验规则
 */
export interface FormState<T = unknown> {
  /** 弹窗显隐 */
  visible: boolean
  /** 弹窗标题 */
  title: string
  /** 表单数据 */
  form: T
  /** 校验规则 */
  rules: FormRules
}
