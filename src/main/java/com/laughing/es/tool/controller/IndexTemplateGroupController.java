package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.IndexTemplateGroupDTO;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.IndexTemplateGroupService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/estool/template-groups")
@RequiredArgsConstructor
public class IndexTemplateGroupController {
    private final IndexTemplateGroupService groupService;

    @GetMapping
    @OperationLog(module = "索引管理", type = "QUERY", description = "查询索引模板组")
    public Result<List<IndexTemplateGroupDTO>> list() { return Result.success(groupService.list()); }

    @PostMapping
    @OperationLog(module = "索引管理", type = "CREATE", description = "'新增索引模板组: ' + #dto.name")
    public Result<IndexTemplateGroupDTO> create(@RequestBody IndexTemplateGroupDTO dto) { return Result.success(groupService.create(dto)); }

    @PutMapping("/{id}")
    @OperationLog(module = "索引管理", type = "UPDATE", description = "'更新索引模板组: ' + #dto.name")
    public Result<IndexTemplateGroupDTO> update(@PathVariable Long id, @RequestBody IndexTemplateGroupDTO dto) { return Result.success(groupService.update(id, dto)); }

    @DeleteMapping("/{id}")
    @OperationLog(module = "索引管理", type = "DELETE", description = "'删除索引模板组 ID: ' + #id")
    public Result<Void> delete(@PathVariable Long id) { groupService.delete(id); return Result.success(null); }
}
