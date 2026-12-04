package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.*;
import com.laughing.es.tool.service.IndexTemplateScenarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/estool/template-scenarios")
@RequiredArgsConstructor
public class IndexTemplateScenarioController {
    private final IndexTemplateScenarioService service;

    @GetMapping public Result<List<IndexTemplateScenarioDTO>> list() { return Result.success(service.list()); }
    @GetMapping("/{id}") public Result<IndexTemplateScenarioDTO> get(@PathVariable Long id) { return Result.success(service.get(id)); }
    @PostMapping @OperationLog(module = "索引管理", type = "CREATE", description = "创建模板场景") public Result<IndexTemplateScenarioDTO> create(@RequestBody IndexTemplateScenarioDTO dto) { return Result.success(service.create(dto)); }
    @PutMapping("/{id}") @OperationLog(module = "索引管理", type = "UPDATE", description = "更新模板场景") public Result<IndexTemplateScenarioDTO> update(@PathVariable Long id, @RequestBody IndexTemplateScenarioDTO dto) { return Result.success(service.update(id, dto)); }
    @PostMapping("/{id}/copy") public Result<IndexTemplateScenarioDTO> copy(@PathVariable Long id) { return Result.success(service.copy(id)); }
    @PostMapping("/{id}/status") public Result<IndexTemplateScenarioDTO> status(@PathVariable Long id, @RequestBody Map<String, String> body) { return Result.success(service.changeStatus(id, body.get("status"))); }
    @DeleteMapping("/{id}") public Result<Void> delete(@PathVariable Long id) { service.delete(id); return Result.success(null); }
    @PostMapping("/{id}/preview") public Result<IndexTemplateScenarioPreviewDTO> preview(@PathVariable Long id, @RequestBody IndexTemplateScenarioExecuteDTO dto) { return Result.success(service.preview(id, dto)); }
    @PostMapping("/{id}/execute") @OperationLog(module = "索引管理", type = "CREATE", description = "执行模板场景") public Result<IndexTemplateScenarioExecutionResultDTO> execute(@PathVariable Long id, @RequestBody IndexTemplateScenarioExecuteDTO dto) { return Result.success(service.execute(id, dto)); }
}
