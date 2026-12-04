# ES 管理平台 · ES Management Platform

[简体中文](#es-管理平台) | [English](#es-management-platform)

---

# ES 管理平台

基于 Web 的 Elasticsearch 管理与查询工具，提供可视化的服务器管理、DSL 查询、索引管理、集群监控、数据导入导出等功能，并内置基于角色的认证授权体系。

## 功能特性

### 集群管理
- **服务器管理** - 多环境 ES 服务器配置、连接测试、搜索
- **集群监控** - 集群健康状态、QPS 趋势、节点资源监控

### 索引管理
- **索引列表** - 索引浏览、开关、别名管理、删除
- **索引模板** - mapping/settings 模板管理、分组管理
- **模板场景** - 将多个模板组合成场景，一键批量创建索引
- **索引创建** - 基于模板 + 规则批量创建、创建预览、执行日志、失败回滚
- **批量导入** - 导入 mapping JSON 生成模板
- **创建日志** - 创建记录查询、重试、回滚

### DSL 工具
- **DSL 查询** - Monaco Editor 语法高亮、查询执行、结果展示
- **DSL 生成器** - 可视化方式生成查询语句
- **语法参考** - 查询 / 过滤 / 聚合 / 排序语法示例
- **快捷模板** - 常用查询模板库

### 数据管理
- **查询历史** - 历史记录、重放查询、定时清理
- **数据导入** - JSON / CSV / SQL 格式导入
- **数据导出** - JSON / CSV / SQL 格式导出
- **任务中心** - 异步导入导出任务管理、重试、下载

### 系统管理
- **用户管理** - 用户增删改查、角色分配、重置密码、启停用
- **角色管理** - 角色增删改查、菜单权限配置
- **操作日志** - 基于 AOP 的操作日志记录、批量清理

### 其他
- **快速搜索** - 跨服务器快速检索
- **认证授权** - 登录、修改密码、基于角色的菜单权限控制
- **主题切换** - 内置多套主题（含暗色模式）

## 界面预览

<table>
  <tr>
    <td align="center"><img src="screenshots/mosaic/00-login.png" alt="登录" width="280"/><br/>登录</td>
    <td align="center"><img src="screenshots/mosaic/01-quick-search.png" alt="快速搜索" width="280"/><br/>快速搜索</td>
    <td align="center"><img src="screenshots/mosaic/02-server.png" alt="服务器管理" width="280"/><br/>服务器管理</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/03-monitor.png" alt="集群监控" width="280"/><br/>集群监控</td>
    <td align="center"><img src="screenshots/mosaic/04-index-list.png" alt="索引列表" width="280"/><br/>索引列表</td>
    <td align="center"><img src="screenshots/mosaic/06-index-scenario.png" alt="模板场景" width="280"/><br/>模板场景</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/07-index-create.png" alt="索引创建" width="280"/><br/>索引创建</td>
    <td align="center"><img src="screenshots/mosaic/08-index-import.png" alt="批量导入" width="280"/><br/>批量导入</td>
    <td align="center"><img src="screenshots/mosaic/10-query.png" alt="DSL 查询" width="280"/><br/>DSL 查询</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/11-dsl-generator.png" alt="DSL 生成器" width="280"/><br/>DSL 生成器</td>
    <td align="center"><img src="screenshots/mosaic/12-dsl-ref.png" alt="语法参考" width="280"/><br/>语法参考</td>
    <td align="center"><img src="screenshots/mosaic/13-templates.png" alt="快捷模板" width="280"/><br/>快捷模板</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/15-import.png" alt="数据导入" width="280"/><br/>数据导入</td>
    <td align="center"><img src="screenshots/mosaic/16-export.png" alt="数据导出" width="280"/><br/>数据导出</td>
  </tr>
</table>

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Spring Boot 3.5.9 + Spring Data JPA + H2 Database + Lombok |
| 前端 | React 18 + Ant Design 5 + Monaco Editor + ECharts + React Router 6 + TanStack Query + Axios |
| 构建 | Maven（frontend-maven-plugin 自动构建前端）+ Vite |
| 运行环境 | JDK 17 + Node.js 20 |
| ES 版本 | Elasticsearch 7.x / 8.x / OpenSearch 2.x |

## 项目结构

```
es-tool/
├── pom.xml                        # Maven 构建配置（含前端自动构建）
├── src/
│   ├── main/
│   │   ├── java/com/laughing/es/tool/
│   │   │   ├── adapter/           # ES 客户端适配层
│   │   │   ├── annotation/        # 注解（@OperationLog）
│   │   │   ├── aspect/            # AOP 切面（操作日志）
│   │   │   ├── config/            # 配置（CORS、认证、异步、Web MVC 等）
│   │   │   ├── controller/        # REST 控制器
│   │   │   ├── domain/            # 实体 / DTO
│   │   │   ├── repository/        # JPA 数据访问层
│   │   │   ├── service/           # 业务逻辑层
│   │   │   └── util/              # 工具类
│   │   └── resources/
│   │       ├── application.yml         # 主配置（端口、数据库、认证）
│   │       ├── application-dev.yml     # 开发环境配置
│   │       ├── application-prod.yml    # 生产环境配置
│   │       └── static/                 # 前端构建产物（打包后）
│   └── test/                      # 后端测试
├── ui/                            # 前端 React 项目
│   ├── src/                       # 前端源码（页面 / API / 主题）
│   ├── public/                    # 静态资源（Monaco Editor 等）
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/                          # 项目文档
│   ├── 索引创建模块设计文档.md
│   ├── AUTH_AND_PERMISSION_GUIDE.md
│   ├── OPERATION_LOG_GUIDE.md
│   ├── AOP_OPERATION_LOG_GUIDE.md
│   ├── SYSTEM_MANAGEMENT_README.md
│   └── ...
└── node/                          # 本地 Node 运行时（frontend-maven-plugin 下载）
```

## 快速开始

### 前置条件

- JDK 17+
- Maven 3.6+
- Node.js 20+（仅前端开发需要；使用 Maven 一体化构建时会自动下载）
- Elasticsearch 7.x / 8.x（或 OpenSearch 2.x）

### 一体化构建（推荐）

Maven 构建会自动下载 Node、安装前端依赖、构建前端并打包进 jar：

```bash
cd es-tool
mvn clean package -DskipTests
java -jar target/*.jar
```

构建完成后，前端静态资源已内置于 jar 中，无需单独部署前端。

### 后端单独启动

```bash
cd es-tool
mvn spring-boot:run
# 或编译后运行
mvn clean package -DskipTests
java -jar target/*.jar
```

后端默认端口：`8123`

### 前端单独启动（开发模式）

```bash
cd ui
npm install
npm run dev
```

前端开发服务器默认端口：`3000`，访问 `http://localhost:3000/estool/`。

> 开发模式下 API 请求通过 Vite 代理转发到后端，请确保 `ui/vite.config.js` 中 `proxy` 的 `target` 与后端实际端口一致。

### 生产构建

```bash
# 方式一：Maven 一体化构建（自动构建前端并打包）
mvn clean package -Pprod -DskipTests

# 方式二：手动构建前端
cd ui
npm run build
# 构建产物输出到 ui/dist/estool/，由后端静态资源服务
```

生产环境访问地址：`http://localhost:8123/estool/`

## 默认配置

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| 后端端口 | `8123` | 可在 `application.yml` 中修改 |
| 前端访问路径 | `/estool/` | 前端 `base` / 路由 `basename` |
| 超级管理员账号 | `admin` | 用户名 |
| 超级管理员密码 | `admin@abc123` | 密码 |
| 数据库 | H2 文件数据库 | 数据文件 `./data/estool.db` |
| H2 控制台 | `/h2-console` | 用户名 `sa`，密码为空 |

> 数据库、账号密码、日志级别等均可在 `src/main/resources/application*.yml` 中按环境调整。生产环境建议将 H2 替换为 MySQL，参考 `application-prod.yml` 中的注释配置。

## API 接口

所有接口以 `/estool` 为前缀。

### 认证 `/estool/auth`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/auth/login` | POST | 登录 |
| `/estool/auth/logout` | POST | 退出登录 |
| `/estool/auth/change-password` | POST | 修改密码 |

### 服务器管理 `/estool/es/servers`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/es/servers` | GET | 服务器列表 |
| `/estool/es/servers` | POST | 新增服务器 |
| `/estool/es/servers/{id}` | GET | 服务器详情 |
| `/estool/es/servers/{id}` | PUT | 更新服务器 |
| `/estool/es/servers/{id}` | DELETE | 删除服务器 |
| `/estool/es/servers/{id}/test` | POST | 测试连接 |
| `/estool/es/servers/search` | GET | 按名称搜索 |

### ES 查询 `/estool/es`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/es/{serverId}/query` | POST | 执行 DSL 查询 |
| `/estool/es/{serverId}/indices` | GET | 索引列表 |
| `/estool/es/{serverId}/indices/{indexName}` | GET | 索引详情 |
| `/estool/es/{serverId}/indices/{indexName}/aliases` | GET | 索引别名 |
| `/estool/es/{serverId}/indices/{indexName}/operations` | POST | 索引操作（开关等） |
| `/estool/es/{serverId}/indices/{indexName}/aliases` | POST | 添加别名 |
| `/estool/es/{serverId}/indices/{indexName}/aliases/{alias}` | DELETE | 删除别名 |
| `/estool/es/{serverId}/indices/{indexName}` | DELETE | 删除索引 |
| `/estool/es/{serverId}/indices` | DELETE | 批量删除索引 |
| `/estool/es/{serverId}/cluster/health` | GET | 集群健康状态 |
| `/estool/es/{serverId}/cluster/stats` | GET | 集群统计 |
| `/estool/es/{serverId}/cluster/nodes` | GET | 节点列表 |

### 查询历史 `/estool/es/query-history`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/es/query-history` | GET | 历史列表 |
| `/estool/es/query-history/recent` | GET | 最近历史 |
| `/estool/es/query-history/{id}` | GET | 历史详情 |
| `/estool/es/query-history` | POST | 保存历史 |
| `/estool/es/query-history/{id}` | DELETE | 删除单条 |
| `/estool/es/query-history/before` | DELETE | 删除指定日期之前 |
| `/estool/es/query-history/before-days` | DELETE | 删除 N 天之前 |

### 查询模板 `/estool/es/templates`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/es/templates` | GET | 模板列表 |
| `/estool/es/templates/category/{category}` | GET | 按分类查询 |
| `/estool/es/templates/{id}` | GET | 模板详情 |
| `/estool/es/templates` | POST | 新增模板 |
| `/estool/es/templates/{id}` | PUT | 更新模板 |
| `/estool/es/templates/{id}` | DELETE | 删除模板 |

### 索引管理 `/estool/indices`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/indices` | GET | 索引列表 |
| `/estool/indices/refresh` | POST | 刷新索引 |
| `/estool/indices/load` | POST | 加载索引 |

### 索引创建 `/estool/indices/create`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/indices/create/parse` | POST | 解析 mapping |
| `/estool/indices/create/preview` | POST | 创建预览 |
| `/estool/indices/create/execute` | POST | 执行创建 |
| `/estool/indices/create/logs` | GET | 创建日志列表 |
| `/estool/indices/create/logs/recent` | GET | 最近创建日志 |
| `/estool/indices/create/logs/{id}` | GET | 日志详情 |
| `/estool/indices/create/logs/{id}/cancel` | POST | 取消 |
| `/estool/indices/create/logs/{id}/rollback` | POST | 回滚 |

### 索引模板 `/estool/templates`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/templates` | GET | 模板列表 |
| `/estool/templates/{id}` | GET | 模板详情 |
| `/estool/templates` | POST | 新增模板 |
| `/estool/templates/batch` | POST | 批量新增 |
| `/estool/templates/{id}` | PUT | 更新模板 |
| `/estool/templates/{id}` | DELETE | 删除模板 |

### 模板分组 `/estool/template-groups`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/template-groups` | GET | 分组列表 |
| `/estool/template-groups` | POST | 新增分组 |
| `/estool/template-groups/{id}` | PUT | 更新分组 |
| `/estool/template-groups/{id}` | DELETE | 删除分组 |

### 模板场景 `/estool/template-scenarios`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/template-scenarios` | GET | 场景列表 |
| `/estool/template-scenarios/{id}` | GET | 场景详情 |
| `/estool/template-scenarios` | POST | 新增场景 |
| `/estool/template-scenarios/{id}` | PUT | 更新场景 |
| `/estool/template-scenarios/{id}/copy` | POST | 复制场景 |
| `/estool/template-scenarios/{id}/status` | POST | 变更状态 |
| `/estool/template-scenarios/{id}/preview` | POST | 场景预览 |
| `/estool/template-scenarios/{id}/execute` | POST | 执行场景 |
| `/estool/template-scenarios/{id}` | DELETE | 删除场景 |

### 数据导入 `/estool/data/import`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/data/import/parse` | POST | 解析导入数据 |
| `/estool/data/import/execute` | POST | 执行导入 |

### 数据导出 `/estool/data/export`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/data/export/json` | POST | 导出 JSON |
| `/estool/data/export/csv` | POST | 导出 CSV |
| `/estool/data/export/sql` | POST | 导出 SQL |
| `/estool/data/export/preview` | GET | 导出预览 |

### 数据任务 `/estool/data/tasks`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/data/tasks` | GET | 任务列表 |
| `/estool/data/tasks/{id}` | GET | 任务详情 |
| `/estool/data/tasks/{id}/cancel` | POST | 取消任务 |
| `/estool/data/tasks/{id}/retry` | POST | 重试任务 |
| `/estool/data/tasks/{id}/download` | GET | 下载结果 |

### DSL 生成器 `/estool/dsl`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/dsl/fields/{serverId}/{indexName}` | GET | 索引字段 |
| `/estool/dsl/operators` | GET | 操作符列表 |
| `/estool/dsl/generate` | POST | 生成 DSL |

### 系统管理 `/estool/system`

| 端点 | 方法 | 说明 |
|------|------|------|
| `/estool/system/user/list` | GET | 用户列表 |
| `/estool/system/user/{id}` | GET | 用户详情 |
| `/estool/system/user` | POST | 新增 / 更新用户 |
| `/estool/system/user/{id}` | DELETE | 删除用户 |
| `/estool/system/user/{id}/reset-password` | POST | 重置密码 |
| `/estool/system/role/list` | GET | 角色列表 |
| `/estool/system/role/all` | GET | 全部角色 |
| `/estool/system/role/{id}` | GET | 角色详情 |
| `/estool/system/role` | POST | 新增 / 更新角色 |
| `/estool/system/role/{id}` | DELETE | 删除角色 |
| `/estool/system/operation-log/list` | GET | 操作日志列表 |
| `/estool/system/operation-log/{id}` | DELETE | 删除日志 |
| `/estool/system/operation-log/clear` | DELETE | 清空日志 |
| `/estool/system/operation-log/batch-delete` | DELETE | 批量删除日志 |

## 开发说明

### 前端开发

```bash
cd ui
npm install
npm run dev      # 开发模式（热更新）
npm run build    # 生产构建
npm run preview  # 预览生产构建
```

### Maven Profile

项目内置 `dev`（默认）与 `prod` 两个 Profile，用于区分静态资源加载方式与日志级别：

```bash
mvn clean package -Pdev
mvn clean package -Pprod
```

### 代码规范

后端基于 Spring Boot 三层架构（Controller → Service → Repository），操作日志通过 `@OperationLog` 注解 + AOP 自动记录。

## 相关文档

- [索引创建模块设计文档](./docs/索引创建模块设计文档.md)
- [认证与权限说明](./docs/AUTH_AND_PERMISSION_GUIDE.md)
- [系统管理模块说明](./docs/SYSTEM_MANAGEMENT_README.md)
- [操作日志说明](./docs/OPERATION_LOG_GUIDE.md)
- [AOP 操作日志指南](./docs/AOP_OPERATION_LOG_GUIDE.md)
- [操作日志快速上手](./docs/OPERATION_LOG_QUICKSTART.md)
- [菜单权限测试](./docs/MENU_PERMISSION_TEST.md)
- [错误页配置](./docs/ERROR_PAGE_CONFIG.md)

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源，允许自由使用、修改与分发，使用时请保留版权声明。

---

# ES Management Platform

A web-based Elasticsearch management and query tool, providing visualized server management, DSL querying, index management, cluster monitoring, data import/export, with a built-in role-based authentication and authorization system.

## Features

### Cluster Management
- **Server Management** - Multi-environment ES server configuration, connection testing, search
- **Cluster Monitoring** - Cluster health status, QPS trends, node resource monitoring

### Index Management
- **Index List** - Index browsing, open/close, alias management, deletion
- **Index Templates** - mapping/settings template management, grouping
- **Template Scenarios** - Combine multiple templates into scenarios for one-click batch index creation
- **Index Creation** - Batch creation based on templates + rules, preview, execution logs, rollback on failure
- **Batch Import** - Import mapping JSON to generate templates
- **Creation Logs** - Creation record query, retry, rollback

### DSL Tools
- **DSL Query** - Monaco Editor syntax highlighting, query execution, result display
- **DSL Generator** - Visual query generation
- **Syntax Reference** - Query / filter / aggregation / sorting syntax examples
- **Quick Templates** - Common query template library

### Data Management
- **Query History** - History records, query replay, scheduled cleanup
- **Data Import** - Import in JSON / CSV / SQL format
- **Data Export** - Export in JSON / CSV / SQL format
- **Task Center** - Asynchronous import/export task management, retry, download

### System Management
- **User Management** - User CRUD, role assignment, password reset, enable/disable
- **Role Management** - Role CRUD, menu permission configuration
- **Operation Logs** - AOP-based operation logging, batch cleanup

### Others
- **Quick Search** - Cross-server quick retrieval
- **Authentication & Authorization** - Login, password change, role-based menu permission control
- **Theme Switching** - Built-in multiple themes (including dark mode)

## Screenshots

<table>
  <tr>
    <td align="center"><img src="screenshots/mosaic/00-login.png" alt="Login" width="280"/><br/>Login</td>
    <td align="center"><img src="screenshots/mosaic/01-quick-search.png" alt="Quick Search" width="280"/><br/>Quick Search</td>
    <td align="center"><img src="screenshots/mosaic/02-server.png" alt="Server Management" width="280"/><br/>Server Management</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/03-monitor.png" alt="Cluster Monitoring" width="280"/><br/>Cluster Monitoring</td>
    <td align="center"><img src="screenshots/mosaic/04-index-list.png" alt="Index List" width="280"/><br/>Index List</td>
    <td align="center"><img src="screenshots/mosaic/06-index-scenario.png" alt="Template Scenario" width="280"/><br/>Template Scenario</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/07-index-create.png" alt="Index Creation" width="280"/><br/>Index Creation</td>
    <td align="center"><img src="screenshots/mosaic/08-index-import.png" alt="Batch Import" width="280"/><br/>Batch Import</td>
    <td align="center"><img src="screenshots/mosaic/10-query.png" alt="DSL Query" width="280"/><br/>DSL Query</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/11-dsl-generator.png" alt="DSL Generator" width="280"/><br/>DSL Generator</td>
    <td align="center"><img src="screenshots/mosaic/12-dsl-ref.png" alt="Syntax Reference" width="280"/><br/>Syntax Reference</td>
    <td align="center"><img src="screenshots/mosaic/13-templates.png" alt="Quick Templates" width="280"/><br/>Quick Templates</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/mosaic/15-import.png" alt="Data Import" width="280"/><br/>Data Import</td>
    <td align="center"><img src="screenshots/mosaic/16-export.png" alt="Data Export" width="280"/><br/>Data Export</td>
  </tr>
</table>

## Tech Stack

| Layer | Technology |
|------|------|
| Backend | Spring Boot 3.5.9 + Spring Data JPA + H2 Database + Lombok |
| Frontend | React 18 + Ant Design 5 + Monaco Editor + ECharts + React Router 6 + TanStack Query + Axios |
| Build | Maven (frontend-maven-plugin auto-builds frontend) + Vite |
| Runtime | JDK 17 + Node.js 20 |
| ES Versions | Elasticsearch 7.x / 8.x / OpenSearch 2.x |

## Project Structure

```
es-tool/
├── pom.xml                        # Maven build config (with frontend auto-build)
├── src/
│   ├── main/
│   │   ├── java/com/laughing/es/tool/
│   │   │   ├── adapter/           # ES client adapter layer
│   │   │   ├── annotation/        # Annotations (@OperationLog)
│   │   │   ├── aspect/            # AOP aspects (operation logs)
│   │   │   ├── config/            # Config (CORS, auth, async, Web MVC, etc.)
│   │   │   ├── controller/        # REST controllers
│   │   │   ├── domain/            # Entities / DTOs
│   │   │   ├── repository/        # JPA data access layer
│   │   │   ├── service/           # Business logic layer
│   │   │   └── util/              # Utilities
│   │   └── resources/
│   │       ├── application.yml         # Main config (port, database, auth)
│   │       ├── application-dev.yml     # Dev environment config
│   │       ├── application-prod.yml    # Prod environment config
│   │       └── static/                 # Frontend build output (after packaging)
│   └── test/                      # Backend tests
├── ui/                            # Frontend React project
│   ├── src/                       # Frontend source (pages / API / theme)
│   ├── public/                    # Static assets (Monaco Editor, etc.)
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/                          # Project documentation
│   ├── 索引创建模块设计文档.md
│   ├── AUTH_AND_PERMISSION_GUIDE.md
│   ├── OPERATION_LOG_GUIDE.md
│   ├── AOP_OPERATION_LOG_GUIDE.md
│   ├── SYSTEM_MANAGEMENT_README.md
│   └── ...
└── node/                          # Local Node runtime (downloaded by frontend-maven-plugin)
```

## Quick Start

### Prerequisites

- JDK 17+
- Maven 3.6+
- Node.js 20+ (frontend development only; auto-downloaded during the Maven unified build)
- Elasticsearch 7.x / 8.x (or OpenSearch 2.x)

### Unified Build (Recommended)

The Maven build automatically downloads Node, installs frontend dependencies, builds the frontend, and packages it into the jar:

```bash
cd es-tool
mvn clean package -DskipTests
java -jar target/*.jar
```

After building, the frontend static resources are bundled inside the jar — no separate frontend deployment is required.

### Run Backend Only

```bash
cd es-tool
mvn spring-boot:run
# or compile then run
mvn clean package -DskipTests
java -jar target/*.jar
```

Default backend port: `8123`

### Run Frontend Only (Development)

```bash
cd ui
npm install
npm run dev
```

Default frontend dev server port: `3000`, access `http://localhost:3000/estool/`.

> In development mode, API requests are proxied to the backend via Vite. Make sure the `proxy.target` in `ui/vite.config.js` matches the actual backend port.

### Production Build

```bash
# Option 1: Maven unified build (auto-build frontend and package)
mvn clean package -Pprod -DskipTests

# Option 2: Build frontend manually
cd ui
npm run build
# Output goes to ui/dist/estool/, served by backend static resources
```

Production access URL: `http://localhost:8123/estool/`

## Default Configuration

| Item | Default | Description |
|--------|--------|------|
| Backend port | `8123` | Changeable in `application.yml` |
| Frontend path | `/estool/` | Frontend `base` / route `basename` |
| Super admin username | `admin` | Username |
| Super admin password | `admin` | Password |
| Database | H2 file database | Data file `./data/estool.db` |
| H2 console | `/h2-console` | Username `sa`, empty password |

> Database, credentials, log level, etc. can be adjusted per environment in `src/main/resources/application*.yml`. In production, consider replacing H2 with MySQL — see the commented config in `application-prod.yml`.

## API Endpoints

All endpoints are prefixed with `/estool`.

### Authentication `/estool/auth`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/auth/login` | POST | Login |
| `/estool/auth/logout` | POST | Logout |
| `/estool/auth/change-password` | POST | Change password |

### Server Management `/estool/es/servers`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/es/servers` | GET | List servers |
| `/estool/es/servers` | POST | Create server |
| `/estool/es/servers/{id}` | GET | Get server detail |
| `/estool/es/servers/{id}` | PUT | Update server |
| `/estool/es/servers/{id}` | DELETE | Delete server |
| `/estool/es/servers/{id}/test` | POST | Test connection |
| `/estool/es/servers/search` | GET | Search by name |

### ES Query `/estool/es`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/es/{serverId}/query` | POST | Execute DSL query |
| `/estool/es/{serverId}/indices` | GET | List indices |
| `/estool/es/{serverId}/indices/{indexName}` | GET | Get index detail |
| `/estool/es/{serverId}/indices/{indexName}/aliases` | GET | Get index aliases |
| `/estool/es/{serverId}/indices/{indexName}/operations` | POST | Index operations (open/close, etc.) |
| `/estool/es/{serverId}/indices/{indexName}/aliases` | POST | Add alias |
| `/estool/es/{serverId}/indices/{indexName}/aliases/{alias}` | DELETE | Remove alias |
| `/estool/es/{serverId}/indices/{indexName}` | DELETE | Delete index |
| `/estool/es/{serverId}/indices` | DELETE | Batch delete indices |
| `/estool/es/{serverId}/cluster/health` | GET | Cluster health |
| `/estool/es/{serverId}/cluster/stats` | GET | Cluster stats |
| `/estool/es/{serverId}/cluster/nodes` | GET | List nodes |

### Query History `/estool/es/query-history`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/es/query-history` | GET | List history |
| `/estool/es/query-history/recent` | GET | Recent history |
| `/estool/es/query-history/{id}` | GET | Get history detail |
| `/estool/es/query-history` | POST | Save history |
| `/estool/es/query-history/{id}` | DELETE | Delete one |
| `/estool/es/query-history/before` | DELETE | Delete before a date |
| `/estool/es/query-history/before-days` | DELETE | Delete before N days |

### Query Templates `/estool/es/templates`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/es/templates` | GET | List templates |
| `/estool/es/templates/category/{category}` | GET | List by category |
| `/estool/es/templates/{id}` | GET | Get template detail |
| `/estool/es/templates` | POST | Create template |
| `/estool/es/templates/{id}` | PUT | Update template |
| `/estool/es/templates/{id}` | DELETE | Delete template |

### Index Management `/estool/indices`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/indices` | GET | List indices |
| `/estool/indices/refresh` | POST | Refresh indices |
| `/estool/indices/load` | POST | Load indices |

### Index Creation `/estool/indices/create`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/indices/create/parse` | POST | Parse mapping |
| `/estool/indices/create/preview` | POST | Creation preview |
| `/estool/indices/create/execute` | POST | Execute creation |
| `/estool/indices/create/logs` | GET | List creation logs |
| `/estool/indices/create/logs/recent` | GET | Recent creation logs |
| `/estool/indices/create/logs/{id}` | GET | Get log detail |
| `/estool/indices/create/logs/{id}/cancel` | POST | Cancel |
| `/estool/indices/create/logs/{id}/rollback` | POST | Rollback |

### Index Templates `/estool/templates`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/templates` | GET | List templates |
| `/estool/templates/{id}` | GET | Get template detail |
| `/estool/templates` | POST | Create template |
| `/estool/templates/batch` | POST | Batch create |
| `/estool/templates/{id}` | PUT | Update template |
| `/estool/templates/{id}` | DELETE | Delete template |

### Template Groups `/estool/template-groups`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/template-groups` | GET | List groups |
| `/estool/template-groups` | POST | Create group |
| `/estool/template-groups/{id}` | PUT | Update group |
| `/estool/template-groups/{id}` | DELETE | Delete group |

### Template Scenarios `/estool/template-scenarios`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/template-scenarios` | GET | List scenarios |
| `/estool/template-scenarios/{id}` | GET | Get scenario detail |
| `/estool/template-scenarios` | POST | Create scenario |
| `/estool/template-scenarios/{id}` | PUT | Update scenario |
| `/estool/template-scenarios/{id}/copy` | POST | Copy scenario |
| `/estool/template-scenarios/{id}/status` | POST | Change status |
| `/estool/template-scenarios/{id}/preview` | POST | Scenario preview |
| `/estool/template-scenarios/{id}/execute` | POST | Execute scenario |
| `/estool/template-scenarios/{id}` | DELETE | Delete scenario |

### Data Import `/estool/data/import`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/data/import/parse` | POST | Parse import data |
| `/estool/data/import/execute` | POST | Execute import |

### Data Export `/estool/data/export`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/data/export/json` | POST | Export JSON |
| `/estool/data/export/csv` | POST | Export CSV |
| `/estool/data/export/sql` | POST | Export SQL |
| `/estool/data/export/preview` | GET | Export preview |

### Data Tasks `/estool/data/tasks`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/data/tasks` | GET | List tasks |
| `/estool/data/tasks/{id}` | GET | Get task detail |
| `/estool/data/tasks/{id}/cancel` | POST | Cancel task |
| `/estool/data/tasks/{id}/retry` | POST | Retry task |
| `/estool/data/tasks/{id}/download` | GET | Download result |

### DSL Generator `/estool/dsl`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/dsl/fields/{serverId}/{indexName}` | GET | Get index fields |
| `/estool/dsl/operators` | GET | List operators |
| `/estool/dsl/generate` | POST | Generate DSL |

### System Management `/estool/system`

| Endpoint | Method | Description |
|------|------|------|
| `/estool/system/user/list` | GET | List users |
| `/estool/system/user/{id}` | GET | Get user detail |
| `/estool/system/user` | POST | Create / update user |
| `/estool/system/user/{id}` | DELETE | Delete user |
| `/estool/system/user/{id}/reset-password` | POST | Reset password |
| `/estool/system/role/list` | GET | List roles |
| `/estool/system/role/all` | GET | All roles |
| `/estool/system/role/{id}` | GET | Get role detail |
| `/estool/system/role` | POST | Create / update role |
| `/estool/system/role/{id}` | DELETE | Delete role |
| `/estool/system/operation-log/list` | GET | List operation logs |
| `/estool/system/operation-log/{id}` | DELETE | Delete log |
| `/estool/system/operation-log/clear` | DELETE | Clear logs |
| `/estool/system/operation-log/batch-delete` | DELETE | Batch delete logs |

## Development

### Frontend Development

```bash
cd ui
npm install
npm run dev      # development (hot reload)
npm run build    # production build
npm run preview  # preview production build
```

### Maven Profiles

The project has built-in `dev` (default) and `prod` profiles, used to distinguish static resource loading and log levels:

```bash
mvn clean package -Pdev
mvn clean package -Pprod
```

### Code Conventions

The backend follows the Spring Boot three-tier architecture (Controller → Service → Repository). Operation logs are recorded automatically via the `@OperationLog` annotation + AOP.

## Related Documentation

- [Index Creation Module Design Doc](./docs/索引创建模块设计文档.md)
- [Authentication & Permission Guide](./docs/AUTH_AND_PERMISSION_GUIDE.md)
- [System Management Guide](./docs/SYSTEM_MANAGEMENT_README.md)
- [Operation Log Guide](./docs/OPERATION_LOG_GUIDE.md)
- [AOP Operation Log Guide](./docs/AOP_OPERATION_LOG_GUIDE.md)
- [Operation Log Quickstart](./docs/OPERATION_LOG_QUICKSTART.md)
- [Menu Permission Test](./docs/MENU_PERMISSION_TEST.md)
- [Error Page Config](./docs/ERROR_PAGE_CONFIG.md)

## License

This project is open-sourced under the [MIT License](./LICENSE). You are free to use, modify, and distribute it, provided the copyright notice is retained.
