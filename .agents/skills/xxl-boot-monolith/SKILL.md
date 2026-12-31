---
name: xxl-boot-monolith
description: 在 XXL-Boot 单体模式（xxl-boot-admin，Spring Boot + FreeMarker + AdminLTE，端口 8080）下新增或改造业务模块时加载。触发信号：修改 xxl-boot-admin、编辑 templates/**/*.ftl、使用 $.adminTable、编写 AdminLTE 列表页、调整单体 i18n 或菜单。前后端分离任务改用 xxl-boot-vue / xxl-boot-react。
---

# XXL-Boot · 单体模式开发 SKILL

把 `xxl-boot-admin` 当作脚手架，规范、快速地新增或改造单体模式业务模块。本 Skill 是 `AGENTS.md` 的落地手册：`AGENTS.md` 负责跨模式通用原则，本文件只补充单体模式的流程、结构、落位与校验；两者冲突时以 `AGENTS.md` 为准。

适用：`xxl-boot-admin`（Spring Boot + FreeMarker + AdminLTE，端口 8080）；标准范本为 `templates/framework/system/config.ftl` 与后端 `framework/.../system/Config*`。

阅读顺序：规范基石（§1）→ 概览与命令（§2）→ 流程（§3）→ 数据与后端（§4-§5）→ 页面与 i18n（§6）→ 生成器、校验与参考（§7-§9）。

| 我要做 | 入口 |
|---|---|
| 判断是否适用 / 看模式与端口 | §2.1 / §2.2 |
| 环境启动与构建 | §2.4 |
| 单体实现约定 | §2.5 |
| 建表、菜单、权限、枚举 | §4 |
| 后端接口与骨架 | §5 |
| FreeMarker 页面 / 注释 / i18n | §6 |
| 用代码生成器出基线 | §7 |
| 交付前自查 | §8 |

## 1. 规范基石（遵循 AGENTS.md）

通用底线（沟通与注释、设计原则、变更边界、依赖版本、国际化、验收与提交）直接遵循 `AGENTS.md`（§三、§四、§十、§十一），本文件不重复；两者冲突时以 `AGENTS.md` 为准。验收以 §8「校验清单」为准，设计原则不过则其余项视为未通过。

## 2. 模式概览与快速开始

### 2.1 何时使用

- 运行/改动对象是 `xxl-boot-admin`（端口 8080，FreeMarker 服务端渲染）。
- 新增一个既有后端接口又有 FreeMarker 页面的业务模块。
- 补一个标准 CRUD 页面（完整范例对照 `templates/framework/system/config.ftl`）。
- 调整单体模式菜单、i18n、枚举或 `admin.table.js` 相关交互。
- 不适用：任务涉及独立 Vue/React 前端时，改用 `xxl-boot-vue` / `xxl-boot-react`。

### 2.2 模式速览

| 项 | 内容 |
|---|---|
| 运行模式 | 单体 Monolith（页面与接口同工程） |
| 组成 | `xxl-boot-admin` |
| 端口 | `8080` |
| 技术栈 | Spring Boot + MyBatis + FreeMarker + AdminLTE/jQuery + bootstrap-table |
| 登录态 | XXL-SSO，登录态存 DB；所有业务方法加 `@XxlSso` |
| 业务落位 | Java `business/{module}`；FTL `templates/business/{module}`；Mapper XML `resources/mapper/business/{module}` |
| 数据库脚本 | `doc/db/tables_xxl_boot.sql` + `doc/db/tables_xxl_boot_monolith.sql` |
| 按钮级权限 | 平台暂未实现，单体页面按钮**不按权限显隐** |

### 2.3 工程结构

```
xxl-boot-admin/src
├── main/java/com/xxl/boot/admin
│   ├── framework/{controller/service/service.impl/mapper/model(constant,enums,consts)/web/util}
│   └── business/{module}/                     ← 新增业务落此（controller/service/mapper/model/enums）
└── main/resources
    ├── templates/framework/…                  ← 平台内置 FTL 页面
    ├── templates/business/{module}/…          ← 业务 FTL 页面
    ├── static/framework/admin.table.js        ← 列表/增删改通用封装
    ├── i18n/message_{zh_CN,en}.properties     ← 单体文案
    └── mapper/{framework|business/{module}}   ← Mapper XML
```

### 2.4 环境与命令

- 数据库：按 `AGENTS.md`「SQL 执行规范」依次执行 `doc/db/tables_xxl_boot.sql` + `doc/db/tables_xxl_boot_monolith.sql`。
- 数据源：`xxl-boot-admin/src/main/resources/application.properties`（默认 `127.0.0.1:3306/xxl_boot`，`root/root_pwd`）；默认账号 `admin`。
- 启动：`cd xxl-boot-admin && mvn spring-boot:run`（8080）。
- 编译：`cd xxl-boot-admin && mvn -q compile`。

### 2.5 单体实现约定

遵循 `AGENTS.md`「设计原则」与「通用约定」，单体侧落地：

- 优先复用 `admin.table.js`、`common.macro.ftl`、已有 Controller/Service；不引入新的前端框架或第二套表格封装。
- 页面、弹窗、JS 初始化保持边界清晰；复杂页面拆 FTL 片段或独立 JS，避免模板里堆业务逻辑。
- Controller 只做视图/接口编排，业务规则放 Service；不为转发单独加一层。

## 3. 标准落地流程

### 3.1 文件落地顺序

1. 建 `xxl-boot-spec/{yyyyMMdd}-{business}/plan.md`，确认字段、枚举、权限、页面形态。
2. 建表并落盘 SQL（§4.1）。
3. 后端生成/手写 Entity/Mapper/Service/Controller（§5）。
4. 页面按 FreeMarker 骨架落位（§6）。
5. 插菜单并授权，启动联调（§4.2、§2.4）。
6. 按 §8 清单复核。

### 3.2 与 AGENTS.md §8.2 的衔接

需求落盘目录、`plan.md` 六大块模板、SQL 执行规范（`SET NAMES utf8mb4;` 与 utf8mb4 连接）以 `AGENTS.md` §8 为准；本节只给本模式的落地顺序与章节指向。

## 4. 数据与资源注册

### 4.1 数据库表与脚本

- 表名/字段/公共字段/索引约定见 `AGENTS.md` §5.1；建表与初始化 SQL 落盘到 `xxl-boot-spec/{yyyyMMdd}-{business}/`。
- 本模式初始化脚本：`doc/db/tables_xxl_boot.sql` + `doc/db/tables_xxl_boot_monolith.sql`；执行规范见 `AGENTS.md` §8.3。

### 4.2 菜单、权限与页面定位

```sql
SET NAMES utf8mb4;

-- 目录（需要时）：type=0
INSERT INTO `xxl_boot_resource` (`parent_id`,`name`,`type`,`permission`,`url`,`icon`,`order`,`status`,`visible`,`add_time`,`update_time`)
VALUES (0, '业务中心', 0, '', '', 'fa-cubes', 10, 0, 0, now(), now());
SELECT @catId := LAST_INSERT_ID();

-- 菜单：type=1，url 为上下文路径下的相对地址
INSERT INTO `xxl_boot_resource` (`parent_id`,`name`,`type`,`permission`,`url`,`icon`,`order`,`status`,`visible`,`add_time`,`update_time`)
VALUES (@catId, '{businessName}管理', 1, '{module}:{business}', '/{module}/{business}', 'fa-table', 1, 0, 0, now(), now());
SELECT @menuId := LAST_INSERT_ID();

-- 授权（默认管理员 role_id=1）
INSERT INTO `xxl_boot_role_res` (`role_id`,`res_id`,`add_time`,`update_time`)
VALUES (1, @catId, now(), now()),
       (1, @menuId, now(), now());
```

> 不要写成 `(1, LAST_INSERT_ID(), ...)`：插入 `xxl_boot_role_res` 后 `LAST_INSERT_ID()` 已变成角色资源关系表的自增 ID，不是菜单 ID。先把菜单 ID 存到 `@menuId`。

- 菜单由 `templates/framework/base/index.ftl` 遍历 `resourceList`（`IndexController` 注入）渲染，无需改路由代码。
- 单体暂不支持按钮级权限，只注册 `type=1` 菜单并授权即可，不生成 `type=2` 按钮。

### 4.3 枚举与字典

- 业务枚举统一放 `business/{module}/enums`，实现 `EnumTool.IEnum`；`framework/constant/enums` 只放平台内置枚举。
- 页面下拉在 `Controller.index()` 用 `model.addAttribute("XxxStatusEnum", XxxStatusEnum.values())` 注入，FTL 用 `<#list XxxStatusEnum as item>` 渲染。
- 前端若需经 `loadEnumItem` 拉取：`DictController.loadEnum` 已支持动态扫描 `com.xxl.boot` 下实现 `IEnum` 的枚举包。

## 5. 后端落位

### 5.1 文件清单

> 命名约定：单体包路径按模块落位 `business/{module}`；本示例 module=`{module}`、business=`{business}`，页面为 `templates/business/{module}/{business}.ftl`。代码与 SQL 中的 `{module}`、`{business}`、`{businessName}`、`Xxx`/`xxx` 均为占位符，落地时替换为实际命名。

以业务 `Xxx`、模块 `{module}`、接口路径 `/{module}/{business}` 为例，包前缀 `com.xxl.boot.admin.business.{module}`：

| 文件 | 位置 |
|---|---|
| `Xxx.java` | `business/{module}/model/Xxx.java` |
| `XxxDTO.java` | `business/{module}/model/dto/XxxDTO.java`（可选，列表展示用） |
| `XxxAdaptor.java` | `business/{module}/model/adaptor/XxxAdaptor.java`（可选） |
| `XxxMapper.java` | `business/{module}/mapper/XxxMapper.java` |
| `XxxMapper.xml` | `resources/mapper/business/{module}/XxxMapper.xml` |
| `XxxService.java` | `business/{module}/service/XxxService.java` |
| `XxxServiceImpl.java` | `business/{module}/service/impl/XxxServiceImpl.java` |
| `XxxController.java` | `business/{module}/controller/XxxController.java` |
| `xxx.ftl` | `templates/business/{module}/{business}.ftl` |

### 5.2 接口契约

- 契约与参数通道以 `AGENTS.md` §6.2 为准；单体 Controller 的数据接口需同时加 `@ResponseBody` 与 `@XxlSso`，返回结构与分页入参保持一致。
- 用户可见错误文案遵循 `AGENTS.md` §4.4，统一走 `I18nUtil.getString("key")`。

### 5.3 Service / Mapper

- Service 接口 + `impl`（`@Service`）；`pageList` 返回 `PageModel`，entity 列表经 Adaptor 转 DTO。
- 所有用户可见错误统一走 `I18nUtil.getString("xxx")`，禁止硬编码中文；键维护在 `resources/i18n/message_zh_CN.properties` / `message_en.properties`（存量代码逐步迁移，新增/修改代码必须遵守）。
- Mapper 接口与 XML 按 `AGENTS.md`「后端通用规范」；分页参数为 `offset/pagesize`。

### 5.4 Controller 骨架（视图 + 数据接口共存）

- 页面入口：`@RequestMapping` + `@XxlSso`，向 `Model` 注入页面所需枚举，返回视图名 `/business/{module}/{business}`。
- 数据接口：`pageList/load/insert/delete/update` 加 `@ResponseBody`、`@XxlSso`，返回 `Response` / `Response<PageModel<XxxDTO>>`；参数通道与返回结构遵循 `AGENTS.md`「后端通用规范」。
- 参考实现：`framework/controller/system/ConfigController.java`。

```java
/**
 * Xxx 管理 Controller
 *
 * @author xuxueli 2026-11-21
 */
@Controller
@RequestMapping("/{module}/{business}")
public class XxxController {

    /** Xxx 业务服务 */
    @Resource
    private XxxService xxxService;

    /**
     * Xxx 管理页面入口
     *
     * @param model 视图模型，注入页面所需枚举
     * @return 页面视图名
     */
    @RequestMapping
    @XxlSso
    public String index(Model model) {
        model.addAttribute("XxxStatusEnum", XxxStatusEnum.values());
        return "/business/{module}/{business}";
    }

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
    @ResponseBody
    @XxlSso
    public Response<PageModel<XxxDTO>> pageList(@RequestParam(required = false, defaultValue = "0") int offset,
                                                 @RequestParam(required = false, defaultValue = "10") int pagesize,
                                                 int status,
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
    @ResponseBody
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
    @ResponseBody
    @XxlSso
    public Response<String> insert(@RequestBody Xxx xxx) {
        return xxxService.insert(xxx);
    }

    /**
     * 删除 Xxx（支持单条/批量）
     *
     * @param ids 待删除主键集合
     * @return 操作结果
     */
    @RequestMapping("/delete")
    @ResponseBody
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
    @ResponseBody
    @XxlSso
    public Response<String> update(@RequestBody Xxx xxx) {
        return xxxService.update(xxx);
    }
}
```

### 5.5 页面与视图路径

- FTL 文件放 `templates/business/{module}/{business}.ftl`；`XxxController.index()` 返回 `/business/{module}/{business}`。
- 菜单 `url` 写 `/{module}/{business}`，`framework/base/index.ftl` 会自动拼上 `${request.contextPath}`，不要手写上下文路径。

## 6. 前端与页面落位

### 6.1 文件落位与视图路径

- FTL 文件放 `templates/business/{module}/{business}.ftl`；`XxxController.index()` 返回视图名 `/business/{module}/{business}`。
- 菜单 `url` 与 `@RequestMapping` 一致，写 `/{module}/{business}`（§4.2、§5.5）。

### 6.2 标准 CRUD 骨架

先通读 `templates/framework/system/config.ftl`，再按 5 块组织：

1. 头：`<#import "/framework/common/common.macro.ftl" as netCommon>` + `<@netCommon.commonStyle />`（按需加 bootstrap-table / iCheck css）。
2. 查询区 `#data_filter`：`.searchBtn` / `.resetBtn` + 输入控件；select 用 `<#list XxxStatusEnum as item>` 渲染。
3. 按钮区 `#data_operation`：`.add`、`.update`（`selectOnlyOne` 单选）、`.delete`（`selectAny` 多选）。
   - ⚠️ 单体页面按钮**不按权限显隐**（平台暂未做按钮级权限），不要照搬 Vue/React 的 `v-hasPermi` / `hasPermi`。
4. 表格 `#data_list`（`table table-bordered table-striped`，thead 留空） + `#addModal` / `#updateModal` 两个 Bootstrap modal；更新 modal 末尾放 `<input type="hidden" name="id">`。
5. 底部：`<@netCommon.commonScript />` + `bootstrap-table.min.js` + `admin.table.js` + `$(function(){...})`。

```ftl
<#-- 查询区示例：状态枚举由 Controller.index() 注入 -->
<select class="form-control status">
    <option value="-1">${I18n.system_all}</option>
    <#list XxxStatusEnum as item>
        <option value="${item.code}">${item.title}</option>
    </#list>
</select>
```

```js
/**
 * 列表：分页/查询按表单参数提交（Controller 用 @RequestParam）
 * 说明：bootstrap-table 的 offset/limit 需映射为后端 offset/pagesize
 */
$.adminTable.initTable({
    table: '#data_list',
    url: base_url + '/{module}/{business}/pageList',
    queryParams: function (params) {
        return {
            status: $('#data_filter .status').val(),
            name: $('#data_filter .name').val(),
            offset: params.offset,      // bootstrap-table 分页 → offset/pagesize
            pagesize: params.limit
        };
    },
    columns: [
        // 勾选列：批量删除依赖该列
        { checkbox: true, field: 'state', width: '5', widthUnit: '%' },
        { title: I18n.xxx_name, field: 'name' },
        // 状态列：0-正常、1-停用，文案走 i18n
        { title: I18n.system_status, field: 'status', formatter: function (value) { return value === 0 ? I18n.xxx_status_normal : I18n.xxx_status_disabled; } }
    ]
});

// 删除：JSON 裸数组提交（@RequestBody List<Integer>）
$.adminTable.initDelete({ url: base_url + '/{module}/{business}/delete' });

// 新增：JSON 提交（@RequestBody Xxx）
$.adminTable.initAdd({
    url: base_url + '/{module}/{business}/insert',
    rules: { name: { required: true, rangelength: [2, 50] } },
    messages: { name: { required: I18n.system_please_input + I18n.xxx_name } },
    readFormData: function () {
        return {
            name: $("#addModal .form input[name=name]").val(),
            status: $("#addModal .form input[name='status']:checked").val()
        };
    }
});

// 修改：JSON 提交（@RequestBody Xxx）
$.adminTable.initUpdate({
    url: base_url + '/{module}/{business}/update',
    writeFormData: function (row) {
        $("#updateModal .form input[name='id']").val(row.id);
        $("#updateModal .form input[name='name']").val(row.name);
        $("#updateModal .form input[name='status'][value='" + row.status + "']").iCheck('check');
    },
    readFormData: function () {
        return {
            id: $("#updateModal .form input[name=id]").val(),
            name: $("#updateModal .form input[name=name]").val(),
            status: $("#updateModal .form input[name='status']:checked").val()
        };
    }
});
```

- `admin.table.js` 的列表请求默认 `POST` + `application/x-www-form-urlencoded`，与 Controller `@RequestParam` 匹配；新增/更新/删除是 `POST` + JSON。
- 示例中的 `I18n.xxx_name` / `I18n.xxx_status_*` 需在 `message_zh_CN.properties`、`message_en.properties` 成对补齐。
- 页面内自定义 `$.ajax` 时按同样规则选择表单或 JSON，禁止把复杂参数拼到 URL。

### 6.3 注释规范（FTL / 内联 JS / Java）

- Java 侧遵循 `AGENTS.md`「注释规范」：类/方法 Javadoc，字段 Javadoc 置于上方。
- FTL 文件头使用 HTML 注释，包含功能描述与 `@author`；FreeMarker 逻辑使用 `<#-- ... -->`，避免输出到页面。
- 内联 JS 的具名函数使用 JSDoc；`$.adminTable` 等配置块用区块注释；核心分支用 `//` 说明原因。
- 模板区块用 `<!-- 查询区域 -->` 标注，不逐行注释。

```html
<!--
  Xxx 管理页面
  功能：查询 + 新增/修改/删除
  @author xuxueli 2026-11-21
-->
```

### 6.4 约束与禁止项

- 不引入新的前端框架或第二套表格封装；优先复用 `admin.table.js`、`common.macro.ftl` 与已有 Controller/Service。
- 单体页面按钮不按权限显隐，不硬套 Vue/React 的 `v-hasPermi` / `hasPermi`（平台暂未做按钮级权限）。
- 页面内自定义 `$.ajax` 按 §6.2 的通道规则选择表单或 JSON，禁止把复杂参数拼到 URL；禁止硬编码中文文案。

### 6.5 i18n（单体）

- 文案维护在 `xxl-boot-admin/src/main/resources/i18n/message_zh_CN.properties` 与 `message_en.properties`。
- 语言由 `application.properties` 的 `xxl.boot.i18n` 决定（如 `zh_CN` / `en`）。
- FTL 用 `${I18n.system_opt_add}` 等（`common.macro.ftl` 已通过 `<#global I18n = I18nUtil.getMultString()?eval />` 注入）；Java 用 `I18nUtil.getString("key")`。
- 新页面优先复用已有 `system_*` 键；新增业务键按模块前缀命名并 zh/en 成对补齐。

## 7. 代码生成器

后台「代码生成」页面或接口：

```json
POST /tool/codegen/genCode
{ "tableSql": "CREATE TABLE xxl_boot_xxx (...)", "author": "you",
  "packagePath": "com.xxl.boot.admin.business.{module}", "businessName": "Xxx" }
```

返回 7 段代码：`controller_code` / `service_code` / `service_impl_code` / `mapper_code` / `mapper_xml_code` / `entity_code` / `page_code`。模板在 `templates/framework/tool/codegen-module/*.ftl`。

> 生成结果的单体专属修正：
> - Controller 的 `@RequestMapping("/${classNameLower}")`、`return "${classNameLower}"` 是占位形态，应改成 `/{module}/{business}` 与 `/business/{module}/{business}`；
> - 页面查询参数 `param` 是占位，字段控件是通用 `input`，需按实际查询字段与业务改为对应控件；
> - 生成代码没有 DTO/Adaptor，需按列表展示需要补充；
> - 其余固定缺口（查询条件、校验、i18n、树表）按 `AGENTS.md`「代码生成器」逐项补齐。

## 8. 校验清单

**顺序固定：先过「设计原则」，再按分组核对实现细节。设计原则不过，其余项一律视为未通过。**

### 8.1 设计原则（见 AGENTS.md 第三节）

- [ ] 逐条对照 `AGENTS.md` 第三节「设计原则」自查通过；反向自查：本改动无过度设计（抽象 / 分层 / 配置多余），也无重复实现（同一职责多处代码）。

### 8.2 需求与落盘

- [ ] `xxl-boot-spec/{yyyyMMdd}-{business}/` 已创建，`plan.md` 六大块与 SQL 已落盘并同步（模板见 `AGENTS.md` §8.1）。
- [ ] 已加载 `xxl-boot-monolith`，未混用 Vue/React 写法（`AGENTS.md` §1.1）。
- [ ] 视图名 `/business/{module}/{business}` 与 FTL 文件位置一致；菜单 `url` 与 `@RequestMapping` 一致（§6.1、§5.5）。

### 8.3 后端与数据库

- [ ] `mvn -q compile` 通过（在 `xxl-boot-admin` 下）；接口契约与代码生成补齐项符合 `AGENTS.md` §6、§9（§5.2）。
- [ ] 校验、唯一性、空参数提示符合业务规则；错误文案走 `I18nUtil`（§5.3、§5.4）。
- [ ] SQL 含 `SET NAMES utf8mb4;` 且按 `AGENTS.md` §8.3 执行后中文无乱码。

### 8.4 前端与 i18n

- [ ] FTL：`commonStyle/commonScript`、`admin.table.js` 引入完整；`#data_filter/#data_operation/#data_list/#addModal/#updateModal` id 规范（§6.2）。
- [ ] 按钮未硬套权限指令（单体无按钮级权限）；表单校验提示符合业务规则（§6.4）。
- [ ] 注释符合 `AGENTS.md` §4.3：Java 文件/方法/字段 Javadoc 齐全，FTL 文件头含 `@author`，核心分支注释清晰（§6.3）。
- [ ] i18n：后端错误文案走 `I18nUtil`，页面走 `I18n.*`；新增文案 zh/en 成对，页面无硬编码中文（注释除外）（§6.5、`AGENTS.md` §4.4）。

### 8.5 菜单与权限

- [ ] 菜单已插资源表（`type=1`）并在 `xxl_boot_role_res` 授权；不生成 `type=2` 按钮（§4.2）。

### 8.6 联调与交付

- [ ] 按 §2.4 启动：侧边栏可见、点击可打开页面、CRUD/搜索可用；空参数后端友好提示。
- [ ] 无死代码、调试残留、测试数据。

## 9. 参考实现

| 用途 | 路径 |
|---|---|
| 标准 CRUD 页面 | `xxl-boot-admin/src/main/resources/templates/framework/system/config.ftl` |
| 前端表格封装 | `xxl-boot-admin/src/main/resources/static/framework/admin.table.js` |
| Controller 范例 | `xxl-boot-admin/src/main/java/com/xxl/boot/admin/framework/controller/system/ConfigController.java` |
| 菜单渲染 | `xxl-boot-admin/src/main/resources/templates/framework/base/index.ftl` |
| i18n 宏与 `base_url` | `xxl-boot-admin/src/main/resources/templates/framework/common/common.macro.ftl` |
| 代码生成模板 | `xxl-boot-admin/src/main/resources/templates/framework/tool/codegen-module/*.ftl` |
| 代码生成接口 | `xxl-boot-admin/src/main/java/com/xxl/boot/admin/framework/controller/tool/CodeGenController.java` |
