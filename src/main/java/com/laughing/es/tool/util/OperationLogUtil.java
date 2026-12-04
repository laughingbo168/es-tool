package com.laughing.es.tool.util;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.entity.SysOperationLog;
import com.laughing.es.tool.service.SysOperationLogService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * 操作日志工具类
 */
@Slf4j
@Component
public class OperationLogUtil {

    private static SysOperationLogService operationLogService;
    private static final ObjectMapper objectMapper = new ObjectMapper();

    public OperationLogUtil(SysOperationLogService operationLogService) {
        OperationLogUtil.operationLogService = operationLogService;
    }

    /**
     * 记录操作日志
     */
    public static void log(String username, String module, String operationType,
                          String description, Object requestParams, Object responseResult,
                          String status, String errorMessage, Long executeTime) {
        try {
            SysOperationLog operationLog = SysOperationLog.builder()
                    .username(username)
                    .module(module)
                    .operationType(operationType)
                    .description(description)
                    .requestParams(objectMapper.writeValueAsString(requestParams))
                    .responseResult(objectMapper.writeValueAsString(responseResult))
                    .status(status)
                    .errorMessage(errorMessage)
                    .executeTime(executeTime)
                    .build();

            // 获取请求信息
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes != null) {
                HttpServletRequest request = attributes.getRequest();
                operationLog.setRequestUrl(request.getRequestURI());
                operationLog.setRequestMethod(request.getMethod());
                operationLog.setIpAddress(getIpAddress(request));
            }

            operationLogService.saveLog(operationLog);
        } catch (Exception e) {
            log.error("记录操作日志失败", e);
        }
    }

    /**
     * 记录成功操作
     */
    public static void logSuccess(String username, String module, String operationType,
                                 String description, Object requestParams, Object responseResult, Long executeTime) {
        log(username, module, operationType, description, requestParams, responseResult, "SUCCESS", null, executeTime);
    }

    /**
     * 记录失败操作
     */
    public static void logFail(String username, String module, String operationType,
                              String description, Object requestParams, String errorMessage, Long executeTime) {
        log(username, module, operationType, description, requestParams, null, "FAIL", errorMessage, executeTime);
    }

    /**
     * 获取IP地址
     */
    private static String getIpAddress(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("X-Real-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("Proxy-Client-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("WL-Proxy-Client-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        // 多个代理时，第一个为真实IP
        if (ip != null && ip.contains(",")) {
            ip = ip.split(",")[0].trim();
        }
        return ip;
    }
}
