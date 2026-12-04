package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.domain.entity.QueryTemplate;
import com.laughing.es.tool.service.QueryTemplateService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 查询模板接口
 */
@RestController
@RequestMapping("/estool/es/templates")
@RequiredArgsConstructor
public class QueryTemplateController {

    private final QueryTemplateService queryTemplateService;

    /**
     * 获取所有模板
     */
    @GetMapping
    @OperationLog(module = "DSL工具", type = "QUERY", description = "查询所有查询模板")
    public Result<List<QueryTemplate>> list() {
        return Result.success(queryTemplateService.findAll());
    }

    /**
     * 根据分类获取模板
     */
    @GetMapping("/category/{category}")
    @OperationLog(module = "DSL工具", type = "QUERY", description = "'按分类查询模板: ' + #category")
    public Result<List<QueryTemplate>> listByCategory(@PathVariable String category) {
        return Result.success(queryTemplateService.findByCategory(category));
    }

    /**
     * 根据ID获取
     */
    @GetMapping("/{id}")
    @OperationLog(module = "DSL工具", type = "QUERY", description = "'查询模板详情 ID: ' + #id")
    public Result<QueryTemplate> getById(@PathVariable Long id) {
        return queryTemplateService.findById(id)
                .map(Result::success)
                .orElse(Result.error("模板不存在"));
    }

    /**
     * 创建模板
     */
    @PostMapping
    @OperationLog(module = "DSL工具", type = "CREATE", description = "'新增查询模板: ' + #template.name")
    public Result<QueryTemplate> create(@RequestBody QueryTemplate template) {
        return Result.success("创建成功", queryTemplateService.create(template));
    }

    /**
     * 更新模板
     */
    @PutMapping("/{id}")
    @OperationLog(module = "DSL工具", type = "UPDATE", description = "'更新查询模板: ' + #template.name")
    public Result<QueryTemplate> update(@PathVariable Long id, @RequestBody QueryTemplate template) {
        return Result.success("更新成功", queryTemplateService.update(id, template));
    }

    /**
     * 删除模板
     */
    @DeleteMapping("/{id}")
    @OperationLog(module = "DSL工具", type = "DELETE", description = "'删除查询模板 ID: ' + #id")
    public Result<Void> delete(@PathVariable Long id) {
        queryTemplateService.delete(id);
        return Result.success("删除成功", null);
    }
}