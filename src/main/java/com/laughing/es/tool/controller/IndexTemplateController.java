package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.IndexTemplateBatchCreateDTO;
import com.laughing.es.tool.domain.dto.IndexTemplateBatchCreateResultDTO;
import com.laughing.es.tool.domain.dto.IndexTemplateDTO;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.IndexTemplateService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 索引模板控制器
 */
@RestController
@RequestMapping("/estool/templates")
@RequiredArgsConstructor
public class IndexTemplateController {

    private final IndexTemplateService indexTemplateService;

    /**
     * 查询模板列表
     */
    @GetMapping
    @OperationLog(module = "索引管理", type = "QUERY", description = "查询索引模板列表")
    public Result<List<IndexTemplateDTO>> list(@RequestParam(required = false) String name,
                                               @RequestParam(required = false) Long groupId,
                                               @RequestParam(defaultValue = "false") boolean ungrouped) {
        List<IndexTemplateDTO> templates = indexTemplateService.list(name, groupId, ungrouped);
        return Result.success(templates);
    }

    /**
     * 获取单个模板
     */
    @GetMapping("/{id}")
    @OperationLog(module = "索引管理", type = "QUERY", description = "'查询索引模板详情 ID: ' + #id")
    public Result<IndexTemplateDTO> get(@PathVariable Long id) {
        IndexTemplateDTO template = indexTemplateService.getById(id);
        if (template == null) {
            return Result.error("模板不存在");
        }
        return Result.success(template);
    }

    /**
     * 创建模板
     */
    @PostMapping
    @OperationLog(module = "索引管理", type = "CREATE", description = "'新增索引模板: ' + #dto.name")
    public Result<IndexTemplateDTO> create(@RequestBody IndexTemplateDTO dto) {
        IndexTemplateDTO template = indexTemplateService.create(dto);
        return Result.success(template);
    }

    @PostMapping("/batch")
    @OperationLog(module = "索引管理", type = "CREATE", description = "批量导入索引模板")
    public Result<IndexTemplateBatchCreateResultDTO> batchCreate(@RequestBody IndexTemplateBatchCreateDTO dto) {
        return Result.success(indexTemplateService.batchCreate(dto));
    }

    /**
     * 更新模板
     */
    @PutMapping("/{id}")
    @OperationLog(module = "索引管理", type = "UPDATE", description = "'更新索引模板: ' + #dto.name")
    public Result<IndexTemplateDTO> update(@PathVariable Long id, @RequestBody IndexTemplateDTO dto) {
        IndexTemplateDTO template = indexTemplateService.update(id, dto);
        return Result.success(template);
    }

    /**
     * 删除模板
     */
    @DeleteMapping("/{id}")
    @OperationLog(module = "索引管理", type = "DELETE", description = "'删除索引模板 ID: ' + #id")
    public Result<Void> delete(@PathVariable Long id) {
        indexTemplateService.delete(id);
        return Result.success(null);
    }
}
