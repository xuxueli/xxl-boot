---
name: xxl-boot-vue
description: 在 XXL-Boot 前后端分离的 Vue3 模式（xxl-boot-ui-vue 端口 3000，Element Plus + TypeScript）下新增或改造业务模块时加载。触发信号：修改 xxl-boot-ui-vue/src/modules、编辑 .vue 页面、新增标准 CRUD 模块、使用 Element Plus/useEnumOption/useDict。React 任务改用 xxl-boot-react；单体任务改用 xxl-boot-monolith。
---

# XXL-Boot · Vue3 分离模式开发 SKILL

把 `xxl-boot-api` + `xxl-boot-ui/xxl-boot-ui-vue` 当作脚手架，规范、快速地新增或改造业务模块。本 Skill 是 `AGENTS.md` 的落地手册：`AGENTS.md` 负责跨模式通用原则，本文件只补充 Vue 模式的流程、结构、落位与校验；两者冲突时以 `AGENTS.md` 为准。

适用：前端 Vue3（Element Plus + TS）；标准范本为前端 `xxl-boot-ui-vue/src/modules/framework/system/config/{types,api,pages}`、后端 `xxl-boot-api/.../framework/{controller,service,mapper,model}` 下的 `Config*`。

阅读顺序：规范基石（§1）→ 概览与命令（§2）→ 流程（§3）→ 数据与后端（§4-§5）→ 前端与 i18n（§6）→ 生成器、校验与参考（§7-§9）。

| 我要做 | 入口 |
|---|---|
| 判断是否适用 / 看模式与端口 | §2.1 / §2.2 |
| 环境启动与构建 | §2.4 |
| 布局、尺寸、主题（框架壳层） | §2.5 |
| 建表、菜单按钮、权限、枚举字典 | §4 |
| 后端接口与骨架 | §5 |
| 前端 types / api / 页面 / i18n | §6 |
| 用代码生成器出基线 | §7 |
| 交付前自查 | §8 |

## 1. 规范基石（遵循 AGENTS.md）

通用底线（沟通与注释、设计原则、变更边界、依赖版本、国际化、验收与提交）直接遵循 `AGENTS.md`（§三、§四、§十、§十一），本文件不重复；两者冲突时以 `AGENTS.md` 为准。验收以 §8「校验清单」为准，设计原则不过则其余项视为未通过。

## 2. 模式概览与快速开始

### 2.1 何时使用

| 场景 | 动作 |
|---|---|
| Vue3 新增带列表页的标准 CRUD 模块 | 按第四、五节完整落地 |
| 改造 `xxl-boot-ui-vue/src/modules/**` 页面 | 按 §6 对齐，不做无关重构 |
| 只改 `xxl-boot-api` 接口 | 取 §5；仍需确认前端形态 |
| 前端为 React / 单体为 FreeMarker | 改用 `xxl-boot-react` / `xxl-boot-monolith` |

### 2.2 模式速览

| 项 | 内容 |
|---|---|
| 运行模式 | 前后端分离 · Vue3 |
| 组成 | `xxl-boot-api` + `xxl-boot-ui/xxl-boot-ui-vue` |
| 端口 | api `8090`、vue `3000`（Vite 代理 `/api` → 8090） |
| 技术栈 | Spring Boot + MyBatis；Vue3 + Element Plus + TypeScript + Vite |
| 登录态 | XXL-SSO，登录态存 Redis（需先启动 Redis） |
| 后端落位 | Java `business/{module}/{business}`；Mapper XML `resources/mapper/business/{module}/{business}` |
| 前端落位 | `src/modules/business/{module}/{business}/{types,api,pages}` |
| 页面定位 | 菜单 `url` → `loadView` 映射 `pages/index.vue` |
| 权限模型 | 按钮统一 `v-hasPermi`；平台页用菜单级权限，业务页用 `{module}:{business}:add\|edit\|remove`；`v-hasRole` 仅超管专属 |
| 数据库脚本 | `doc/db/tables_xxl_boot.sql` + `doc/db/tables_xxl_boot_modular_vue.sql` |

### 2.3 工程结构

```text
xxl-boot-api/src/main
├── java/com/xxl/boot/api/framework/…                      ← 平台内置
├── java/com/xxl/boot/api/business/{module}/{business}/    ← 新增业务（与前端双层镜像）
├── resources/mapper/framework/{module}/                   ← 平台内置 Mapper XML
└── resources/mapper/business/{module}/{business}/         ← 业务 Mapper XML

xxl-boot-ui/xxl-boot-ui-vue/src
├── modules/framework/{domain}/{module}/                   ← 平台内置（types + api + pages）
├── modules/business/{module}/{business}/                  ← 新增业务（types + api + pages）
├── layout/                                                ← 布局与三种菜单导航（side / mix / top）
├── composables/                                           ← useEnumOption / useDict
├── components/                                            ← Pagination / RightToolbar / Editor / DictTag…
├── types/index.ts                                         ← Response / PageModel / TableState / FormState / NavType
├── directive/                                             ← v-hasPermi / v-hasRole
└── i18n/locales/{zh,en}.json                              ← 文案
```

- `{module}` 业务域、`{business}` 业务页/实体，均小写、避免父子同名。
- 后端包路径、Mapper XML 路径、前端模块目录三者 `{module}/{business}` 镜像。
- 业务代码只落 `business`，不落 `framework`。

### 2.4 环境与命令

- 初始化数据库：见 §4.1。
- 环境：Node 20+、JDK 17+、Maven 3.6+、Redis。
- 数据源：`xxl-boot-api/src/main/resources/application.properties`（默认 `127.0.0.1:3306/xxl_boot`，`root/root_pwd`）；默认账号 `admin`。
- 后端：`cd xxl-boot-api && mvn spring-boot:run`（8090）。
- 前端：`cd xxl-boot-ui/xxl-boot-ui-vue && npm i && npm run dev`（3000）。

```bash
cd xxl-boot-api && mvn -q compile
cd xxl-boot-ui/xxl-boot-ui-vue && npm run type-check && npm run build
```

### 2.5 布局、尺寸与主题（side / mix / top / AppSize / 主题）

| 项 | 约定 |
|---|---|
| 模式类型 | `NavType = 'side' \| 'mix' \| 'top'` 定义在 `src/types/index.ts`；默认值在 `default-settings.ts`，不把类型定义放进默认配置模块 |
| 模式切换 | 仅 `Settings` 抽屉切换；切换时重置 mix 选中状态，非 `top` 模式展开侧栏；显隐由 `navType` 派生，不维护 `sidebar.hide` / `hideSideBar` |
| 组件映射 | side：`Sidebar/index.vue` + `SidebarShell` + `Breadcrumb`；mix：`MixSidebar.vue` + `MixTopBar.vue`；top：`TopBar.vue`，无侧栏与 Hamburger |
| side / top 菜单 | side 用 `fullRoutes` 全量；top 顶部渲染完整菜单树。`utils/menu.ts` 只放跨模式通用能力（隐藏过滤、包装节点提升、激活菜单解析、路径解析、搜索、可见数量） |
| mix 菜单 | `MixTopBar` 只渲染一级菜单，选中写 `useMixMenuStore.activeTopPath`；`MixSidebar` 固定展示：一级菜单有可见子菜单展示下级，无子菜单（一级菜单/空目录）展示自身 |
| mix 隔离与命名 | mix 派生只走 `utils/mixMenu.ts` + `store/modules/mixMenu.ts`；专属组件/模块用 `Mix` 前缀（`MixTopBar`、`MixSidebar`、`mixMenu`），不塞进通用 `Sidebar` / `utils/menu.ts`，不复用 side/top 菜单状态 |
| 展示壳与空目录 | `SidebarShell` 仅接收 `menus / activeMenu / menuKey` 渲染展示；`SidebarItem` 递归渲染菜单树；目录是否空统一按「可见子菜单」（过滤 `hidden`）判断，空目录仅展示不可点击 |
| 组件尺寸 | 指 Element Plus 组件全局尺寸（`large / default / small`），非页面布局尺寸；`AppSize` 定义在 `src/types/index.ts`，默认值在 `default-settings.ts` 的 `size`；状态收敛 `settingsStore.size` 并纳入 `CONFIGURABLE_KEYS`；仅 `Settings` 抽屉「系统布局配置」切换，由 `App.vue` 的 `el-config-provider :size` 生效 |
| 主题设置 | `Settings` 抽屉「主题设置」分组按「主题模式 → 主题颜色 → 侧边栏主题」排列；`settingsStore.isDark` 纳入 `CONFIGURABLE_KEYS`，`setDark` 同步根节点 `dark` class 与 `handleThemeStyle`；`App.vue` 首屏渲染前调用 `initSetting()` 防闪烁 |
| 设置抽屉写法 | 配置项直接 `v-model` 绑定 `settingsStore` 字段；纯赋值不建 setter action，有联动副作用（主题色、暗黑切换、动态标题、清标签页缓存）才用 Store action 或 computed setter；重复选项用数组 `v-for` 数据驱动，图标用 Element Plus 图标组件，禁止重复内联 SVG |

## 3. 标准落地流程

### 3.1 文件落地顺序

1. 建 `xxl-boot-spec/{yyyyMMdd}-{business}/plan.md`，确认字段、枚举、权限、页面形态。
2. 建表并落盘 SQL；后端生成 Entity/Mapper/Service/Controller（§5）。
3. 前端复制 `system/config` 三件套，替换命名、路径、字段（§6）。
4. 补 i18n `business.{module}.{business}`（zh/en 成对，§6.8）。
5. 插菜单/按钮并授权，联调页面（§4.2、§2.4）。
6. 按 §8 清单复核。

### 3.2 与 AGENTS.md §8.2 的衔接

需求落盘目录、`plan.md` 六大块模板、SQL 执行规范（`SET NAMES utf8mb4;` 与 utf8mb4 连接）以 `AGENTS.md` §8 为准；本节只给本模式的落地顺序与章节指向。

## 4. 数据与资源注册

### 4.1 数据库表与脚本

- 表名/字段/公共字段/索引约定见 `AGENTS.md` §5.1；建表与初始化 SQL 落盘到 `xxl-boot-spec/{yyyyMMdd}-{business}/`。
- 本模式初始化脚本：`doc/db/tables_xxl_boot.sql` + `doc/db/tables_xxl_boot_modular_vue.sql`；执行规范见 `AGENTS.md` §8.3。

### 4.2 菜单、权限与页面定位

```sql
SET NAMES utf8mb4;

-- 菜单（type=1；url 同时作为路由 path 与页面定位 key）
INSERT INTO `xxl_boot_resource` (`parent_id`,`name`,`type`,`permission`,`url`,`icon`,`order`,`status`,`visible`,`add_time`,`update_time`)
VALUES (0, '{businessName}管理', 1, '{module}:{business}', '/{module}/{business}', '', 999, 0, 0, now(), now());
SELECT @parentId := LAST_INSERT_ID();

-- 按钮（type=2）
INSERT INTO `xxl_boot_resource` (`parent_id`,`name`,`type`,`permission`,`url`,`icon`,`order`,`status`,`visible`,`add_time`,`update_time`)
VALUES (@parentId, '{businessName}新增', 2, '{module}:{business}:add', '', '', 1, 0, 0, now(), now()),
       (@parentId, '{businessName}修改', 2, '{module}:{business}:edit', '', '', 2, 0, 0, now(), now()),
       (@parentId, '{businessName}删除', 2, '{module}:{business}:remove', '', '', 3, 0, 0, now(), now());

-- 按钮 ID（多值插入 LAST_INSERT_ID 返回首行，自增连续）
SELECT @btnAddId := LAST_INSERT_ID();
SET @btnEditId = @btnAddId + 1, @btnDelId = @btnAddId + 2;

-- 授权（默认管理员 role_id=1）
INSERT INTO `xxl_boot_role_res` (`role_id`,`res_id`,`add_time`,`update_time`)
VALUES (1, @parentId, now(), now()),
       (1, @btnAddId, now(), now()),
       (1, @btnEditId, now(), now()),
       (1, @btnDelId, now(), now());
```

- 页面定位：菜单 `url='/{module}/{business}'` → `loadView` 匹配 `pages/index.vue`（自动补 `/index`）；子页面菜单 `url='/{module}/{business}/{sub}'` 支持 `pages/{sub}.vue` 或 `pages/{sub}/index.vue`；只认 `modules/framework|business/**`，无需改前端路由。
- 局部弹窗/抽屉用语义化文件名（如 `DictDataDrawer.vue`），不要用 `detail.vue`；它们不会被注册为路由。跨模块共享组件放 `src/components` 或 `layout/components`，业务模块只引用，不重复实现。
- 新菜单必须在 `xxl_boot_role_res` 授权，否则自定义角色看不到菜单与按钮。
- 权限优先 `v-hasPermi`，与资源表 `permission` 一致：平台页用菜单级权限（`system:config`、`authz:user`、`tool:codegen`），业务页用 `{module}:{business}:add|edit|remove`；`v-hasRole="['admin']"` 仅超管专属入口。

### 4.3 枚举与字典

| 能力 | 用法 | 说明 |
|---|---|---|
| 枚举下拉 | `const { XxxStatusEnum: statusOptions } = useEnumOption('XxxStatusEnum')` | 可一次传多个枚举名 |
| 枚举文案 | `enumTitle(statusOptions, code)` | 编码 → 标题，未匹配回退编码 |
| 数据字典 | `const { sys_user_sex } = useDict('sys_user_sex')` | 返回 `{ label, value }`，带 Pinia 缓存 |

- 业务枚举放 `business/{module}/{business}/enums`，实现 `EnumTool.IEnum`；`framework/constant/enums` 只放平台内置枚举。
- 新枚举统一命名 `XxxStatusEnum`；平台存量 `OrgStatuEnum`、`UserStatuEnum`、`ResourceStatuEnum` 属历史拼写，按实际类名使用，不自行改名。
- 下拉选项统一 `:key="item.code" :label="item.title" :value="item.code"`；状态筛选额外提供 `-1` 全部。
- 业务字段能落枚举/字典就不硬编码数字与文案；标签颜色可按编码映射，文案必须走 `enumTitle`。
- 重置密码等输入弹窗优先用 `modal.prompt`（支持 `inputValidator`），不直接调用 `ElMessageBox`。

## 5. 后端落位

> 公共接口契约以 `AGENTS.md`「后端通用规范」为准；React 与 Vue 共用同一个后端 `xxl-boot-api`，本节给出业务模块的文件清单与骨架，完整实现对照 `framework/.../system/Config*`。

### 5.1 文件清单

| 文件 | 位置 | 说明 |
|---|---|---|
| `Xxx.java` | `business/{module}/{business}/model/` | 实体，字段驼峰 |
| `XxxDTO.java` / `XxxAdaptor.java` | 同目录 `model/dto/`、`model/adaptor/` | 可选；列表需格式化时间/裁剪字段时使用 |
| `XxxMapper.java` | 同目录 `mapper/` | `insert/delete/update/load/pageList/pageListCount` |
| `XxxMapper.xml` | `resources/mapper/business/{module}/{business}/` | `resultMap` + 动态条件 |
| `XxxService.java` / `XxxServiceImpl.java` | 同目录 `service/`、`service/impl/` | 业务校验与编排 |
| `XxxController.java` | 同目录 `controller/` | `@RestController @RequestMapping("/{module}/{business}")` |

### 5.2 接口契约

| 方法 | 通道 | 入参 | 返回 |
|---|---|---|---|
| `pageList` | GET/POST | `offset`（默认 0）、`pagesize`（默认 10）、筛选项（状态默认 `-1`） | `Response<PageModel<XxxDTO>>` |
| `load` | GET | `id` | `Response<Xxx>` |
| `insert` | JSON Body | `Xxx` | `Response<String>` |
| `delete` | JSON 裸数组 | `List<Integer> ids` | `Response<String>` |
| `update` | JSON Body | `Xxx`（含 id） | `Response<String>` |

- 全部方法加 `@XxlSso`；方法顺序固定 `pageList / load / insert / delete / update`。
- 用户可见错误文案走 `I18nUtil.getString("key")`，键维护在 `xxl-boot-api/src/main/resources/i18n/message_zh.properties` / `message_en.properties`。

### 5.3 Entity / DTO / Adaptor

- Entity 字段与表字段一一对应，驼峰命名；`Date` 字段按代码生成器默认加 `@JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss", timezone = "GMT+8")`。
- 列表需统一格式化时间或隐藏敏感字段时，新增 DTO + Adaptor（参考 `ConfigDTO` / `ConfigAdaptor`）。
- `serialVersionUID` 可省略；set/get 用正常方法体，不折叠。

### 5.4 Service 校验

- 空值/必填：`StringTool.isBlank`；集合：`CollectionTool.isEmpty`；格式：`RegexTool.matches`。
- 唯一性字段先查再插/改，返回 `Response.ofFail(I18nUtil.getString("..."))`。
- 更新时先按主键回查：记录不存在、必填缺失、不可变字段（如配置 Key）被修改都要拒绝。
- `pageList` 在 Service 内完成 Entity → DTO；Controller 不写业务规则。
- `insert/update/delete` 按影响行数返回 `Response.ofSuccess()` / `Response.ofFail()`。

### 5.5 Mapper / XML

- Mapper 参数用 `@Param` 显式命名；XML 显式 `resultMap`，抽 `Base_Column_List`。
- `insert/update` 的 `add_time`、`update_time` 用 `NOW()`；`delete` 用 `<foreach>`。
- `pageList` / `pageListCount` 复用同一组 `<if>` 条件，`trim` 处理 `WHERE`，`LIMIT #{offset}, #{pagesize}`。
- 模糊查询 `LIKE CONCAT(CONCAT('%', #{name}), '%')`；状态 `-1` 不过滤。

### 5.6 Controller 骨架

```java
/**
 * Xxx 管理 Controller
 *
 * @author xuxueli yyyy-MM-dd
 */
@RestController
@RequestMapping("/{module}/{business}")
public class XxxController {

    @Resource
    private XxxService xxxService;

    /**
     * 分页查询 Xxx
     *
     * @param offset   偏移量
     * @param pagesize 每页条数
     * @param status   状态筛选，-1 表示全部
     * @param name     名称，模糊匹配
     * @return 分页结果
     */
    @RequestMapping("/pageList")
    @XxlSso
    public Response<PageModel<XxxDTO>> pageList(
            @RequestParam(required = false, defaultValue = "0") int offset,
            @RequestParam(required = false, defaultValue = "10") int pagesize,
            @RequestParam(required = false, defaultValue = "-1") int status,
            String name) {
        return Response.ofSuccess(xxxService.pageList(status, name, offset, pagesize));
    }

    /**
     * 查询 Xxx 详情
     *
     * @param id 主键
     * @return 详情数据
     */
    @RequestMapping("/load")
    @XxlSso
    public Response<Xxx> load(int id) {
        return xxxService.load(id);
    }

    /**
     * 新增 Xxx
     *
     * @param xxx 表单实体
     * @return 操作结果
     */
    @RequestMapping("/insert")
    @XxlSso
    public Response<String> insert(@RequestBody(required = false) Xxx xxx) {
        return xxxService.insert(xxx);
    }

    /**
     * 删除 Xxx（支持单条/批量）
     *
     * @param ids 待删除主键集合
     * @return 操作结果
     */
    @RequestMapping("/delete")
    @XxlSso
    public Response<String> delete(@RequestBody List<Integer> ids) {
        return xxxService.delete(ids);
    }

    /**
     * 修改 Xxx
     *
     * @param xxx 表单实体（含主键）
     * @return 操作结果
     */
    @RequestMapping("/update")
    @XxlSso
    public Response<String> update(@RequestBody(required = false) Xxx xxx) {
        return xxxService.update(xxx);
    }
}
```

## 6. 前端与页面落位

> **唯一范本**：`xxl-boot-ui-vue/src/modules/framework/system/config/{types,api,pages}`；范本与本节冲突时，先以实际代码为准修正本节，新增规范先改范本再回写本节。
> 新模块复制范本，把 `Config` / `ConfigForm` / `ConfigQuery` 替换为 `Xxx` / `XxxForm` / `XxxQuery`，`configApi` → `{business}Api`，`ConfigStatusEnum` → `XxxStatusEnum`，`system/config` → `{module}/{business}`，`system.config.*` → `business.{module}.{business}.*`，权限同步替换。

### 6.1 文件落位与命名/路由

| 文件 | 路径 | 职责 |
|---|---|---|
| types | `src/modules/business/{module}/{business}/types/index.ts` | 实体、查询、表单类型 |
| api | `src/modules/business/{module}/{business}/api/index.ts` | `{business}Api` 命名空间，方法名对齐 Controller |
| view | `src/modules/business/{module}/{business}/pages/index.vue` | 列表页 + 页内编辑弹窗 |
| 子页面 | `pages/{sub}.vue` 或 `pages/{sub}/index.vue` | 详情、多页签、复杂独立交互（范本 `system/message/pages/ReadUsers.vue`） |

- 标准 CRUD 编辑弹窗保留在 `index.vue`，用 `formState` 管理，不拆文件。
- 页面、接口、类型同模块聚合，无 barrel 登记；全局基础类型统一从 `@/types` 引用。

| 项 | 规则 | 示例 |
|---|---|---|
| 目录 / 接口 / 菜单 url | 目录 `{module}/{business}`；接口 `/{module}/{business}`；菜单 url `/{module}/{business}` | `demo/customer` |
| API 命名空间 | `{business}Api` | `customerApi` |
| 组件名 | `defineOptions({ name: 'Xxx' })`，PascalCase | `Customer` |
| 权限标识 | `{module}:{business}:add\|edit\|remove` | `demo:customer:delete` |
| i18n 节点 | `business.{module}.{business}` | `business.demo.customer` |

### 6.2 types：`types/index.ts`

| 类型 | 用途 | 要求 |
|---|---|---|
| `Xxx` | 实体，对应后端 Entity/DTO | 字段全部可选；`Date` 用 `string` |
| `XxxQuery` | 搜索栏 + 列表入参 | 分页接口含 `pageNum`、`pageSize`；筛选字段可选；分页字段由 API 内部转换 |
| `XxxForm` | 新增/修改入参 | `Pick<Xxx, 可编辑字段>`，排除 `addTime`/`updateTime` |

```ts
/**
 * @fileoverview Xxx 类型定义
 * @description 实体、查询与表单类型，对应后端 Xxx.java
 * @author xuxueli yyyy-MM-dd
 */

/** Xxx 实体（对应后端 Xxx.java） */
export interface Xxx {
  /** 主键 */
  id?: number
  /** 名称 */
  name?: string
  /** 状态：0-正常、1-停用 */
  status?: number
  /** 备注 */
  remark?: string
  /** 添加时间 */
  addTime?: string
  /** 更新时间 */
  updateTime?: string
}

/** 搜索栏查询参数（含分页，前端表单形态） */
export interface XxxQuery {
  /** 当前页码 */
  pageNum: number
  /** 每页条数 */
  pageSize: number
  /** 名称，模糊匹配 */
  name?: string
  /** 状态筛选，-1 表示全部 */
  status?: number
}

/** 新增/修改表单：复用实体中的可编辑字段，避免字段定义重复 */
export type XxxForm = Pick<Xxx, 'id' | 'name' | 'status' | 'remark'>
```

- 多实体模块（如字典）在同一 `types/index.ts` 按实体追加 `XxxItem` / `XxxItemQuery` / `XxxItemForm`；只读模块只保留实体与 Query，不造无用 Form。
- 字段注释写清含义与枚举取值；状态字段统一 `0-正常、1-停用`（按业务可替换但需写清）。
- 搜索参数与表单不复用同一类型；筛选项有页面默认值时可声明可选，默认值只放页面初始状态。

### 6.3 api：`api/index.ts`

- 只导出 `{business}Api` 对象；方法顺序 `pageList / load / [业务方法] / insert / delete / update`，命名与后端 Controller 一致，禁止 `import as` 改名。
- `pageList/load` 用 `params`；`insert/update/delete` 用 `data`；`pageList` 内部把 `pageNum/pageSize` 转为 `offset/pagesize`；`delete` 传裸数组 `Array.isArray(ids) ? ids : [ids]`。
- 业务方法（如 `loadByKey`、`markRead`、`updateSort`）放在 `load` 之后、`insert` 之前。

> 平台/特殊模块例外**不得扩散到普通业务模块**。

| 特殊场景 | 例外 |
|---|---|
| 树形模块（组织、资源） | 用 `treeList` 代替 `pageList`；无 `load` 时保留 `load` + `updateSort` |
| 用户模块 | 后端沿用 `/add`，前端方法名保持 `add`，与 Controller 对齐；无 `/load` 时用列表行回填 |
| 只读模块（日志） | 只有 `pageList / delete` |
| 多实体模块（字典） | 主实体 `pageList/load` → 子实体 `itemPageList/itemLoad/itemInsert/itemDelete/itemUpdate` → 辅助方法 → 主实体 `insert/delete/update` |
| 代码生成器 | 分页键沿用 `pageSize`（非 `pagesize`），使用 `detail/createTable/preview` |

```ts
/**
 * @fileoverview Xxx API
 * @description Xxx 接口，方法名与后端 XxxController 对齐
 * @author xuxueli yyyy-MM-dd
 */
import { request } from '@/utils/request'
import type { Xxx, XxxForm, XxxQuery } from '../types'
import type { PageModel, Response } from '@/types'

/** Xxx API，调用方式：xxxApi.pageList(...) */
export const xxxApi = {
  /**
   * 分页查询 Xxx
   *
   * @param query 页面查询条件（pageNum/pageSize + 筛选项）
   * @returns 分页结果
   */
  pageList(query: XxxQuery): Promise<Response<PageModel<Xxx>>> {
    const { pageNum, pageSize, ...search } = query
    return request({
      url: '/{module}/{business}/pageList',
      method: 'get',
      // 分页参数转为后端约定的 offset/pagesize
      params: { offset: (pageNum - 1) * pageSize, pagesize: pageSize, ...search }
    })
  },

  /**
   * 查询 Xxx 详情
   *
   * @param id 主键
   * @returns 详情数据
   */
  load(id: number): Promise<Response<Xxx>> {
    return request({ url: '/{module}/{business}/load', method: 'get', params: { id } })
  },

  /**
   * 新增 Xxx
   *
   * @param data 表单数据
   * @returns 保存结果
   */
  insert(data: XxxForm): Promise<Response<unknown>> {
    return request({ url: '/{module}/{business}/insert', method: 'post', data })
  },

  /**
   * 删除 Xxx（支持单条/批量）
   *
   * @param ids 单个主键或主键数组
   * @returns 删除结果
   */
  delete(ids: number | number[]): Promise<Response<unknown>> {
    // 后端约定 JSON 裸数组，单条也包装为数组
    return request({ url: '/{module}/{business}/delete', method: 'post', data: Array.isArray(ids) ? ids : [ids] })
  },

  /**
   * 更新 Xxx
   *
   * @param data 表单数据（含主键）
   * @returns 保存结果
   */
  update(data: XxxForm): Promise<Response<unknown>> {
    return request({ url: '/{module}/{business}/update', method: 'post', data })
  }
}
```

### 6.4 模板五区

固定顺序：搜索栏 → 操作按钮 → 数据列表 → 分页 → 编辑弹窗；区块注释保留。

```html
<!--
  Xxx（业务名称）
  功能：分页查询 + 新增/修改/删除
  @author xuxueli yyyy-MM-dd
-->
<template>
  <div class="app-container">
<!-- 搜索栏 -->
<el-form :model="queryParams" ref="queryRef" :inline="true" label-width="auto" v-show="table.showSearch">
  <el-form-item :label="t('business.xxx.name')" prop="name">
    <el-input v-model="queryParams.name" :placeholder="t('common.inputPlaceholder', [t('business.xxx.name')])" clearable style="width: 200px" @keyup.enter="handleQuery" />
  </el-form-item>
  <el-form-item :label="t('common.status')" prop="status">
    <el-select v-model="queryParams.status" :placeholder="t('business.xxx.statusPlaceholder')" clearable style="width: 200px">
      <el-option :label="t('common.all')" :value="-1" />
      <el-option v-for="item in statusOptions" :key="item.code" :label="item.title" :value="item.code" />
    </el-select>
  </el-form-item>
  <el-form-item>
    <el-button type="primary" icon="Search" @click="handleQuery">{{ t('common.search') }}</el-button>
    <el-button icon="Refresh" @click="resetQuery">{{ t('common.reset') }}</el-button>
  </el-form-item>
</el-form>

<!-- 操作按钮 -->
<el-row :gutter="10" class="mb8">
  <el-col :span="1.5">
    <el-button type="primary" plain icon="Plus" @click="openCreateForm" v-hasPermi="['{module}:{business}:add']">{{ t('common.add') }}</el-button>
  </el-col>
  <el-col :span="1.5">
    <el-button type="success" plain icon="Edit" :disabled="table.single" @click="openEditForm()" v-hasPermi="['{module}:{business}:edit']">{{ t('common.modify') }}</el-button>
  </el-col>
  <el-col :span="1.5">
    <el-button type="danger" plain icon="Delete" :disabled="table.multiple" @click="removeXxx()" v-hasPermi="['{module}:{business}:remove']">{{ t('common.delete') }}</el-button>
  </el-col>
  <RightToolbar v-model:showSearch="table.showSearch" @queryTable="getList" />
</el-row>

<!-- 数据列表 -->
<el-table v-loading="table.loading" :data="table.list" @selection-change="syncSelection">
  <el-table-column type="selection" width="55" align="center" />
  <el-table-column :label="t('common.id')" prop="id" align="center" width="80" />
  <el-table-column :label="t('business.xxx.name')" prop="name" align="center" width="180" show-overflow-tooltip />
  <el-table-column :label="t('common.status')" align="center" width="100">
    <template #default="scope">
      <el-tag :type="scope.row.status === 0 ? 'success' : 'danger'" size="small">{{ enumTitle(statusOptions, scope.row.status) }}</el-tag>
    </template>
  </el-table-column>
  <el-table-column :label="t('common.remark')" align="center" prop="remark" show-overflow-tooltip />
  <el-table-column :label="t('common.addTime')" align="center" prop="addTime" width="170" />
  <el-table-column :label="t('common.operation')" align="center" width="160" class-name="small-padding fixed-width">
    <template #default="scope">
      <el-button link type="primary" icon="Edit" @click="openEditForm(scope.row)" v-hasPermi="['{module}:{business}:edit']">{{ t('common.modify') }}</el-button>
      <el-button link type="primary" icon="Delete" @click="removeXxx(scope.row)" v-hasPermi="['{module}:{business}:remove']">{{ t('common.delete') }}</el-button>
    </template>
  </el-table-column>
</el-table>

<!-- 分页 -->
<Pagination v-show="table.total > 0" :total="table.total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

<!-- 新增或修改对话框 -->
<el-dialog :title="formState.title" v-model="formState.visible" width="500px" append-to-body :close-on-click-modal="false" @closed="resetForm">
  <el-form ref="formRef" :model="formState.form" :rules="formState.rules" label-width="100px">
    <el-form-item :label="t('business.xxx.name')" prop="name">
      <el-input v-model="formState.form.name" :placeholder="t('common.inputPlaceholder', [t('business.xxx.name')])" clearable />
    </el-form-item>
    <el-form-item :label="t('common.status')">
      <el-radio-group v-model="formState.form.status">
        <el-radio v-for="item in statusOptions" :key="item.code" :value="item.code">{{ item.title }}</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item :label="t('common.remark')">
      <el-input v-model="formState.form.remark" type="textarea" :placeholder="t('common.inputPlaceholder', [t('common.remark')])" clearable />
    </el-form-item>
  </el-form>
  <template #footer>
    <div class="dialog-footer">
      <el-button type="primary" @click="saveForm">{{ t('modal.confirmButton') }}</el-button>
      <el-button @click="closeForm">{{ t('modal.cancelButton') }}</el-button>
    </div>
  </template>
</el-dialog>
  </div>
</template>
```

平台内置页面按钮用菜单级权限（如 `v-hasPermi="['system:config']"`）；业务页面按钮用 `{module}:{business}:add|edit|remove`；行内按钮同样受权限控制；`v-hasRole="['admin']"` 仅用于超管专属入口。

### 6.5 script 四区与状态收敛

固定顺序：响应式数据 → 分页检索 → 数据操作（增删改） → 页面初始化。

```ts
<script setup lang="ts">
defineOptions({ name: 'Xxx' })
import { ref } from 'vue'
import { t } from '@/i18n'
import { Pagination, RightToolbar } from '@/components'
import { useEnumOption, enumTitle } from '@/composables/useEnumOption'
import modal from '@/utils/modal'
import { xxxApi } from '../api'
import type { Xxx, XxxForm, XxxQuery } from '../types'
import type { FormInstance } from 'element-plus'
import type { FormState, TableState } from '@/types'

// ---------------------- 响应式数据 ----------------------

const queryRef = ref<FormInstance>() /* 搜索栏表单 */
const formRef = ref<FormInstance>() /* 编辑表单 */

// 状态选项，由后端枚举接口加载
const { XxxStatusEnum: statusOptions } = useEnumOption('XxxStatusEnum')

// 搜索栏筛选条件与分页参数
const queryParams = ref<XxxQuery>({
  pageNum: 1 /* 当前页码 */,
  pageSize: 10 /* 每页条数 */,
  name: undefined /* 名称，模糊匹配 */,
  status: -1 /* 状态筛选，-1 表示全部 */
})

// 列表数据与勾选状态，勾选结果决定顶部按钮是否可用
const table = ref<TableState<Xxx>>({
  list: [], // 数据列表
  total: 0, // 总条数
  loading: true, // 加载状态
  showSearch: true, // 是否显示搜索栏
  ids: [], // 勾选行主键
  single: true, // 修改按钮是否禁用
  multiple: true // 删除按钮是否禁用
})

// 编辑表单默认值：新增初始值与每次重置共用
const FORM_DEFAULTS: Readonly<XxxForm> = { status: 0 }

// 编辑弹窗状态
const formState = ref<FormState<XxxForm>>({
  visible: false, // 弹窗显隐
  title: '', // 弹窗标题
  form: { ...FORM_DEFAULTS }, // 表单数据
  rules: {
    // 校验规则
    name: [{ required: true, message: t('common.requiredMsg', [t('business.xxx.name')]), trigger: 'blur' }]
  }
})

// ---------------------- 分页检索 ----------------------

/**
 * 查询 Xxx 分页数据
 *
 * 失败提示由请求层统一处理，此处只负责复位 loading
 */
function getList() {
  table.value.loading = true
  // 分页参数由 API 内部转换为后端约定的 offset/pagesize
  xxxApi.pageList(queryParams.value)
    .then((response) => {
      table.value.list = response.data.data
      table.value.total = response.data.total
    })
    .catch(() => {
      // 错误已由请求层提示，继续走到 finally 复位 loading
    })
    .finally(() => {
      table.value.loading = false
    })
}

/** 搜索：回到第一页后查询 */
function handleQuery() {
  // 筛选条件已变化，回到第一页可避免停留在超出结果范围的页码
  queryParams.value.pageNum = 1
  getList()
}

/** 重置搜索条件后重新查询 */
function resetQuery() {
  queryRef.value?.resetFields()
  handleQuery()
}

// ---------------------- 数据操作（增删改） ----------------------

/**
 * 同步表格勾选结果，驱动批量修改/删除按钮状态
 *
 * @param selection 当前勾选行
 */
function syncSelection(selection: Xxx[]) {
  table.value.ids = selection.map((item) => item.id as number)
  table.value.single = selection.length !== 1
  table.value.multiple = !selection.length
}

/** 重置编辑表单：重置表单数据为默认值 + 清除表单校验状态 */
function resetForm() {
  formState.value.form = { ...FORM_DEFAULTS }
  formRef.value?.clearValidate()
}

/** 打开新增弹窗 */
function openCreateForm() {
  resetForm()
  formState.value.visible = true
  formState.value.title = t('common.titleAdd', [t('business.xxx.title')])
}

/**
 * 打开修改弹窗并回填详情
 *
 * @param row 行数据；顶部按钮调用时为空，此时回退到勾选行
 */
function openEditForm(row?: Xxx) {
  // 行按钮传行数据；顶部按钮取勾选的第一行
  const id = row ? row.id : table.value.ids[0]
  // 缺少 id 时直接返回，避免无效请求或误用勾选行
  if (id == null) return
  resetForm()
  xxxApi.load(id)
    .then((response) => {
      // 记录已被删除时不打开弹窗
      if (!response.data) return
      // 表单只保留可编辑字段，避免把时间/联查字段回传到后端
      const { addTime, updateTime, ...form } = response.data
      formState.value.form = form
      formState.value.visible = true
      formState.value.title = t('common.titleEdit', [t('business.xxx.title')])
    })
    .catch(() => {})
}

/** 校验通过后保存：有 id 走修改，否则新增 */
function saveForm() {
  formRef.value?.validate((valid) => {
    // 校验失败时保持弹窗打开，等待用户修正
    if (!valid) return
    const isEdit = formState.value.form.id != null
    const request = isEdit ? xxxApi.update(formState.value.form) : xxxApi.insert(formState.value.form)
    request
      .then(() => {
        modal.msgSuccess(t(isEdit ? 'common.updateSuccess' : 'common.addSuccess'))
        closeForm()
        getList()
      })
      .catch(() => {})
  })
}

/** 关闭弹窗：重置统一交给 @closed，保证 X / ESC / 按钮三条路径一致 */
function closeForm() {
  formState.value.visible = false
}

/**
 * 删除 Xxx（单条或批量），成功后刷新列表
 *
 * @param row 行数据；顶部按钮调用时为空，此时删除勾选行
 */
function removeXxx(row?: Xxx) {
  // 行按钮只删当前行；顶部按钮删除勾选行
  const ids = row ? (row.id != null ? [row.id] : []) : table.value.ids
  // 无记录可删时直接返回，避免弹出空删除确认框
  if (ids.length === 0) return
  const confirmText = row
    ? t('business.xxx.confirmDelete', [row.name ?? String(row.id)])
    : t('business.xxx.confirmBatchDelete', [ids.length])
  modal.confirm(confirmText)
    .then(() => xxxApi.delete(ids))
    .then(() => {
      // 删除当前页最后一条时回退一页，避免停留在空页
      if (table.value.list.length === ids.length && queryParams.value.pageNum > 1) {
        queryParams.value.pageNum -= 1
      }
      getList()
      modal.msgSuccess(t('common.deleteSuccess'))
    })
    .catch(() => {})
}

// ---------------------- 页面初始化 ----------------------

getList()
</script>
```

关键约定：

| 主题 | 约定 |
|---|---|
| 响应式 / 状态 | 一律 `ref`，禁止 `reactive`、`toRefs(data)`；状态收敛为 `queryParams` / `table` / `formState` |
| 分页 / 搜索 | 直接传 `queryParams.value`；取 `response.data.data/total`；`finally` 复位 loading；查询前 `pageNum = 1`；重置用 `resetFields()` |
| 编辑弹窗 | 默认值收敛 `FORM_DEFAULTS`；重置替换对象 + `clearValidate()`；`:close-on-click-modal="false"`、`@closed="resetForm"`；`closeForm()` 只隐藏；回填剥离时间与联查字段 |
| 校验 | 前端 `rules` 与后端校验一致（必填、长度、格式）；不可变字段（如配置 Key）编辑时 `:disabled="formState.form.id != null"` |
| 修改入口 | `openEditForm(row?)`：行按钮传行，顶部取勾选行，无 id 直接返回 |
| 勾选 | `@selection-change="syncSelection"` 同步 `ids/single/multiple`；列表刷新后如出现残留，可在 `getList` 成功回调显式复位 |
| 删除 | 单条确认展示业务名称（回退主键），批量展示条数；删完当前页最后一条先回退一页 |
| 请求链 | `load/insert/update/delete` 的 `then` 后补 `catch(() => {})`，错误由请求层提示 |
| 列表 / 枚举 | 首列 `prop="id"` 用 `common.id`，不用 `type="index"`；仅真实行号列（如拖拽排序字段表）才用 `common.serialNo`（序号）；状态文案统一 `enumTitle(statusOptions, code)`，禁止页面内重复写 `statusText` |

### 6.6 注释与结构

- `.vue` 文件头用 HTML 注释，包含页面名、功能、`@author 作者 yyyy-MM-dd`。
- 模板区块注释保留：`<!-- 搜索栏 -->`、`<!-- 操作按钮 -->`、`<!-- 数据列表 -->`、`<!-- 分页 -->`、`<!-- 新增或修改对话框 -->`；树表/只读/子页按业务命名。
- script 保留四段分区注释；函数用 JSDoc，复杂函数补 `@param` / `@returns`；核心分支用 `//` 说明原因。
- 禁止无意义注释、注释掉的死代码、调试输出。

### 6.7 禁止项

- 禁止页面内自行拼 `offset/pagesize`（由 `api.pageList` 转换）。
- 禁止用 `resetFields()` 重置编辑表单（会带回上次编辑值且不重置未声明 `prop` 的字段）。
- 禁止重复实现枚举文案查找、删除确认、弹窗状态等通用逻辑。
- 禁止拆分标准 CRUD 弹窗成碎片文件，或把详情/多页签硬塞进列表页。
- 禁止用 import alias 规避 API 重名，用命名空间区分。
- 禁止硬编码中文文案。

### 6.8 i18n（Vue）

- 文案文件：`src/i18n/locales/{zh,en}.json`；平台文案按业务域分区（`system.*`、`authz.*`、`tool.*`、`dashboard.*`），业务文案按 `business.{module}.{business}.*` 分区。
- 页面统一 `import { t } from '@/i18n'`；`t()` key 由 `zh.json` 推导为 `MessageKey`，先补文案再引用。
- 语言由后端 `system.i18n.language` 决定，启动经 `/loadBaseConfig` 调 `setLang` 同步，默认 `zh`。
- 禁止在模块顶层（`const/let` 初始化、静态配置对象）直接调用 `t()`；应在组件渲染期或函数内求值。
- 新增业务文案 zh/en 成对提交，页面禁止硬编码中文（注释除外）；通用词优先复用 `common.*`（`add/edit/delete/status/requiredMsg/titleAdd/titleEdit`）与 `common.noun.*`。
- 业务文案示例（`zh.json`；`en.json` 同步补齐）：

```json
{
  "business": {
    "xxx": {
      "title": "Xxx",
      "name": "名称",
      "statusPlaceholder": "状态",
      "confirmDelete": "是否确认删除\"{0}\"？",
      "confirmBatchDelete": "是否确认删除选中的 {0} 项？"
    }
  }
}
```

## 7. 代码生成器

后台「工具-代码生成」或接口 `POST /tool/codegen/createTable`，请求体 `{ "tableSql": "CREATE TABLE ...", "tplWebType": "element-plus-typescript" }`。

流程：`createTable` 建记录 → `update` 编辑字段（`queryType/htmlType/dictType/isQuery/isList/isInsert/isEdit/isRequired`）→ `preview` 预览 / `batchGenCode?ids=...` 下载 zip。

产物：
- 后端：`main/java/.../business/{module}/{business}/{model,mapper,service,service/impl,controller}` + `main/resources/mapper/business/{module}/{business}/{Business}Mapper.xml` + `{Business}-init.sql`
- 前端：`vue/business/{module}/{business}/{types,api,pages}`；字段 `id` 是强依赖；`tplCategory=tree` 时出 `index-tree.vue`

> 代码生成器页面本身是生成器控制台，非标准 CRUD：分页键沿用 `pageSize`，弹窗状态为创建/预览，属 §6.3、§6.4 的显式例外。

解压合并后必须修正：

| 缺口 | 修正 |
|---|---|
| 查询条件 | `pageList` 只生成 `offset/pagesize`，按 `isQuery` 补 Controller 参数、Service、Mapper XML `<if>` |
| 导出按钮 | 模板生成「导出」+ `handleExport` → `/export`，后端不生成该接口；删按钮/方法或补后端实现 |
| 校验 | 只有空值判断；补必填、长度、格式、唯一性与友好提示 |
| i18n | 模板硬编码中文；迁移到 `t()` 与 `business.*` |
| 表单默认值 | 模板未抽 `FORM_DEFAULTS`；按 §6.5 收敛 |
| 弹窗行为 | 补 `:close-on-click-modal="false"` / `@closed="resetForm"` |
| 字段类型 | 确认 `XxxForm` 的 `Pick` 字段与 `isInsert/isEdit` 一致；排除时间字段 |
| 树表 | `tplCategory=tree` 生成 `treeList`（后端按 `parent_id` 组 `children`）；确认父子字段命名与表结构一致 |

## 8. 校验清单

**顺序固定：先过「设计原则」，再按分组核对实现细节。设计原则不过，其余项一律视为未通过。**

### 8.1 设计原则（见 AGENTS.md 第三节）

- [ ] 逐条对照 `AGENTS.md` 第三节「设计原则」自查通过；反向自查：本改动无过度设计（抽象 / 分层 / 配置多余），也无重复实现（同一职责多处代码）。

### 8.2 需求与落盘

- [ ] `xxl-boot-spec/{yyyyMMdd}-{business}/` 已创建，`plan.md` 六大块与 SQL 已落盘并同步（模板见 `AGENTS.md` §8.1）。
- [ ] 已加载 `xxl-boot-vue`，未混用 React/单体写法（`AGENTS.md` §1.1）。
- [ ] 目录为 `business/{module}/{business}`，接口路径、菜单 url、权限标识一致（§2.3、§4.2）。
- [ ] 标准模块只有 `types/api/pages` 三件套；详情/多页签才拆子页面（§6.1）。

### 8.3 后端与数据库

- [ ] `mvn -q compile` 通过；方法顺序 `pageList/load/insert/delete/update`；全部 `@XxlSso`（§5.6）。
- [ ] `pageList` 支持 `isQuery` 字段；Mapper XML 条件与 `pageListCount` 一致（§5.5）。
- [ ] 校验、唯一性、友好提示齐全；错误文案走 `I18nUtil`（§5.4）。
- [ ] Entity/DTO/Adaptor 与表字段一致；时间字段格式统一（§5.3）。
- [ ] SQL 含 `SET NAMES utf8mb4;` 且执行后中文无乱码（`AGENTS.md` §8.3）。

### 8.4 前端与 i18n

- [ ] `types` 三类齐全（`Xxx`、`XxxQuery`、`XxxForm`），只读/树形/多实体按 §6.2 取子集。
- [ ] `api` 以 `{business}Api` 导出，方法顺序与后端一致，删除传裸数组；平台例外按 §6.3 核对。
- [ ] 页面模板五区齐全，script 四区齐全，状态收敛为 `queryParams/table/formState`（§6.4、§6.5）。
- [ ] 列表直传 `queryParams.value`，分页由 API 转换；`finally` 复位 loading。
- [ ] 编辑弹窗 `@closed="resetForm"`、`:close-on-click-modal="false"`；重置用 `FORM_DEFAULTS` + `clearValidate()`。
- [ ] 详情回填只提交可编辑字段，已剥离 `addTime`/`updateTime` 与联查字段。
- [ ] 枚举文案走 `enumTitle`，无页面内硬编码状态文案（§4.3）。
- [ ] 文案走 `t()`，按业务域分区，zh/en 成对，无硬编码中文（§6.8、`AGENTS.md` §4.4）。
- [ ] 涉及布局/菜单导航时：使用 `NavType` 类型；mix 菜单数据走独立 `Mix*` / `mixMenu` 链路，未重新引入 `sidebar.hide` / `mixScope` 等命令式联动（§2.5）。
- [ ] 涉及组件尺寸时：使用 `AppSize` 类型与 `settingsStore.size`，经 `el-config-provider :size` 响应式生效，纳入保存/重置，未在顶栏或独立 localStorage 重复维护（§2.5）。
- [ ] 涉及主题模式时：走 `settingsStore.isDark` / `setDark`，纳入保存/重置，首屏前应用根节点 `dark` class，未在顶栏或独立 localStorage 重复维护（§2.5）。
- [ ] 注释符合 `AGENTS.md` §4.3：文件头含 `@author`，函数与核心分支注释齐全，无死代码（§6.6）。
- [ ] `npm run type-check` 与 `npm run build` 通过（§2.4）。

### 8.5 菜单与权限

- [ ] 菜单/按钮已插库并在 `xxl_boot_role_res` 授权；菜单可见、页面能打开（§4.2）。
- [ ] `v-hasPermi` 与资源表 `permission` 一致（平台菜单级 / 业务按钮级）；行内按钮同样受控；`v-hasRole` 仅超管专属（§4.2）。

### 8.6 联调与交付

- [ ] 按 §2.4 启动服务：列表/新增/修改/删除/搜索可用；无权限按钮隐藏；空参数后端友好提示。
- [ ] 无死代码、调试残留、测试数据。

## 9. 参考实现

| 用途 | 路径 |
|---|---|
| 前端标准范本 | `xxl-boot-ui/xxl-boot-ui-vue/src/modules/framework/system/config/{types,api,pages}` |
| 组合式函数 | `xxl-boot-ui/xxl-boot-ui-vue/src/composables/{useEnumOption,useDict}.ts` |
| 公共组件 | `xxl-boot-ui/xxl-boot-ui-vue/src/components/index.ts` |
| 全局类型 | `xxl-boot-ui/xxl-boot-ui-vue/src/types/index.ts` |
| 布局与导航模式 | `xxl-boot-ui/xxl-boot-ui-vue/src/layout/index.vue`、`layout/components/{Navbar,Sidebar}` |
| 混合菜单工具/状态 | `xxl-boot-ui/xxl-boot-ui-vue/src/utils/mixMenu.ts`、`store/modules/mixMenu.ts` |
| 权限指令 | `xxl-boot-ui/xxl-boot-ui-vue/src/directive/modules/{hasPermi,hasRole}.ts` |
| i18n | `xxl-boot-ui/xxl-boot-ui-vue/src/i18n/index.ts`、`i18n/locales/{zh,en}.json` |
| 后端 Controller 范本 | `xxl-boot-api/src/main/java/com/xxl/boot/api/framework/controller/system/ConfigController.java` |
| 后端 Service 范本 | `xxl-boot-api/src/main/java/com/xxl/boot/api/framework/service/ConfigService.java`、`.../service/impl/ConfigServiceImpl.java` |
| 后端 Mapper / Model 范本 | `xxl-boot-api/src/main/java/com/xxl/boot/api/framework/mapper/system/ConfigMapper.java`、`xxl-boot-api/src/main/resources/mapper/framework/system/ConfigMapper.xml`、`.../framework/model/{entity,dto,adaptor}/Config*.java` |
| 后端代码生成模板 | `xxl-boot-api/src/main/resources/templates/tool/codegen/java/*.ftl` |
| Vue 代码生成模板 | `xxl-boot-api/src/main/resources/templates/tool/codegen/vue3/*.ftl` |
| 菜单 SQL 模板 | `xxl-boot-api/src/main/resources/templates/tool/codegen/sql/sql.ftl` |
| 代码生成前端页 | `xxl-boot-ui/xxl-boot-ui-vue/src/modules/framework/tool/codegen/` |
