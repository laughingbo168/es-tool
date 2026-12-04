package com.laughing.es.tool.controller;

import com.laughing.es.tool.domain.dto.EsDataTaskDTO;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.EsDataTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/** 后台数据任务管理接口。 */
@RestController
@RequestMapping("/estool/data/tasks")
@RequiredArgsConstructor
public class EsDataTaskController {
    private final EsDataTaskService dataTaskService;

    @GetMapping
    public Result<Page<EsDataTaskDTO>> list(@RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size) {
        return Result.success(dataTaskService.list(page, size));
    }

    @GetMapping("/{id}")
    public Result<EsDataTaskDTO> get(@PathVariable Long id) {
        return Result.success(dataTaskService.get(id));
    }

    @PostMapping("/{id}/cancel")
    public Result<EsDataTaskDTO> cancel(@PathVariable Long id) {
        return Result.success(dataTaskService.cancel(id));
    }

    @PostMapping("/{id}/retry")
    public Result<EsDataTaskDTO> retry(@PathVariable Long id) {
        return Result.success(dataTaskService.retry(id));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        Resource resource = dataTaskService.getResultFile(id);
        String fileName = URLEncoder.encode(dataTaskService.getResultFileName(id), StandardCharsets.UTF_8).replace("+", "%20");
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + fileName)
                .body(resource);
    }
}
