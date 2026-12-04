package com.laughing.es.tool.controller;

import com.laughing.es.tool.domain.dto.ConnectionTestResultDTO;
import com.laughing.es.tool.domain.entity.EsServer;
import com.laughing.es.tool.service.EsServerService;
import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * ES服务器管理接口
 */
@RestController
@RequestMapping("/estool/es/servers")
@RequiredArgsConstructor
public class EsServerController {

    private final EsServerService esServerService;

    /**
     * 获取所有服务器
     */
    @GetMapping
    @OperationLog(module = "集群管理", type = "QUERY", description = "查询服务器列表")
    public Result<List<EsServer>> list() {
        return Result.success(esServerService.findAll());
    }

    /**
     * 根据ID获取服务器
     */
    @GetMapping("/{id}")
    @OperationLog(module = "集群管理", type = "QUERY", description = "'查询服务器详情 ID: ' + #id")
    public Result<EsServer> getById(@PathVariable Long id) {
        return esServerService.findById(id)
                .map(Result::success)
                .orElse(Result.error("服务器不存在"));
    }

    /**
     * 创建服务器
     */
    @PostMapping
    @OperationLog(module = "集群管理", type = "CREATE", description = "'新增服务器: ' + #server.name")
    public Result<EsServer> create(@RequestBody EsServer server) {
        return Result.success("添加成功", esServerService.create(server));
    }

    /**
     * 更新服务器
     */
    @PutMapping("/{id}")
    @OperationLog(module = "集群管理", type = "UPDATE", description = "'更新服务器: ' + #server.name")
    public Result<EsServer> update(@PathVariable Long id, @RequestBody EsServer server) {
        return Result.success("更新成功", esServerService.update(id, server));
    }

    /**
     * 删除服务器
     */
    @DeleteMapping("/{id}")
    @OperationLog(module = "集群管理", type = "DELETE", description = "'删除服务器 ID: ' + #id")
    public Result<Void> delete(@PathVariable Long id) {
        esServerService.delete(id);
        return Result.success("删除成功", null);
    }

    /**
     * 测试连接
     */
    @PostMapping("/{id}/test")
    @OperationLog(module = "集群管理", type = "QUERY", description = "'测试服务器连接 ID: ' + #id")
    public Result<ConnectionTestResultDTO> testConnection(@PathVariable Long id) {
        ConnectionTestResultDTO result = esServerService.testConnection(id);
        return result.isSuccess()
                ? Result.success("连接成功", result)
                : Result.<ConnectionTestResultDTO>builder()
                        .code(500)
                        .message("连接失败: " + result.getMessage())
                        .data(result)
                        .build();
    }

    /**
     * 搜索服务器
     */
    @GetMapping("/search")
    @OperationLog(module = "集群管理", type = "QUERY", description = "#name != null && !name.isBlank() ? '搜索服务器: ' + #name : '查询所有服务器'")
    public Result<List<EsServer>> search(@RequestParam(required = false) String name) {
        if (name == null || name.isBlank()) {
            return Result.success(esServerService.findAll());
        }
        return Result.success(esServerService.searchByName(name));
    }
}
