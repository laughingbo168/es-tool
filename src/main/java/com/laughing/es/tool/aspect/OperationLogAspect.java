package com.laughing.es.tool.aspect;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.entity.SysOperationLog;
import com.laughing.es.tool.service.SysOperationLogService;
import com.laughing.es.tool.annotation.OperationLog;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.expression.EvaluationContext;
import org.springframework.expression.ExpressionParser;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.support.StandardEvaluationContext;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.lang.reflect.Method;

/**
 * 操作日志AOP切面
 */
@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class OperationLogAspect {

    private final SysOperationLogService operationLogService;
    private static final ObjectMapper objectMapper = new ObjectMapper();
    private static final ExpressionParser parser = new SpelExpressionParser();

    @Around("@annotation(com.laughing.es.tool.annotation.OperationLog)")
    public Object around(ProceedingJoinPoint joinPoint) throws Throwable {
        long startTime = System.currentTimeMillis();

        // 获取方法签名和注解
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();
        OperationLog operationLog = method.getAnnotation(OperationLog.class);

        // 构建操作日志对象
        SysOperationLog sysOperationLog = new SysOperationLog();
        sysOperationLog.setUsername(getCurrentUsername());
        sysOperationLog.setModule(operationLog.module());
        sysOperationLog.setOperationType(operationLog.type());
        sysOperationLog.setDescription(parseDescription(operationLog.description(), joinPoint));
        sysOperationLog.setRequestUrl(getRequestUrl());
        sysOperationLog.setRequestMethod(method.getName());

        // 记录请求参数
        try {
            String params = objectMapper.writeValueAsString(joinPoint.getArgs());
            sysOperationLog.setRequestParams(params.length() > 2000 ? params.substring(0, 2000) + "..." : params);
        } catch (Exception e) {
            sysOperationLog.setRequestParams("参数序列化失败");
        }

        Object result = null;
        boolean success = true;
        String errorMsg = null;

        try {
            // 执行目标方法
            result = joinPoint.proceed();
            return result;
        } catch (Exception e) {
            success = false;
            errorMsg = e.getMessage();
            throw e;
        } finally {
            // 计算执行时长
            long executionTime = System.currentTimeMillis() - startTime;
            sysOperationLog.setExecuteTime(executionTime);
            sysOperationLog.setStatus(success ? "SUCCESS" : "FAILED");
            sysOperationLog.setErrorMessage(errorMsg);

            // 记录响应结果（仅成功时）
            if (success && result != null) {
                try {
                    String responseStr = objectMapper.writeValueAsString(result);
                    sysOperationLog.setResponseResult(responseStr.length() > 2000 ? responseStr.substring(0, 2000) + "..." : responseStr);
                } catch (Exception e) {
                    sysOperationLog.setResponseResult("响应序列化失败");
                }
            }

            // 异步保存日志（避免影响主流程性能）
            saveLogAsync(sysOperationLog);
        }
    }

    /**
     * 解析描述中的SpEL表达式
     */
    private String parseDescription(String description, ProceedingJoinPoint joinPoint) {
        if (description == null || description.isEmpty()) {
            return "";
        }

        // 如果没有SpEL表达式，直接返回
        if (!description.contains("#")) {
            return description;
        }

        try {
            MethodSignature signature = (MethodSignature) joinPoint.getSignature();
            String[] paramNames = signature.getParameterNames();
            Object[] args = joinPoint.getArgs();

            EvaluationContext context = new StandardEvaluationContext();
            for (int i = 0; i < paramNames.length; i++) {
                ((StandardEvaluationContext) context).setVariable(paramNames[i], args[i]);
            }

            return parser.parseExpression(description).getValue(context, String.class);
        } catch (Exception e) {
            log.warn("解析SpEL表达式失败: {}", description, e);
            return description;
        }
    }

    /**
     * 获取当前用户名
     */
    private String getCurrentUsername() {
        try {
            HttpServletRequest request = getRequest();
            if (request != null) {
                // 优先从 X-Username header 中获取（前端传递）
                String username = request.getHeader("X-Username");
                if (username != null && !username.isEmpty()) {
                    return username;
                }

                // 其次从 Authorization header 中解析 token
                String token = request.getHeader("Authorization");
                if (token != null && token.startsWith("Bearer ")) {
                    // 从数据库或缓存中查找用户信息
                    return extractUsernameFromToken(token);
                }
            }
        } catch (Exception e) {
            log.warn("获取当前用户失败", e);
        }
        return "anonymous";
    }

    /**
     * 从token中提取用户名
     */
    private String extractUsernameFromToken(String token) {
        // 简单实现：token格式为 Bearer user-token-{userId}-{timestamp}
        // 实际项目中应该使用JWT或其他安全方式
        try {
            String actualToken = token.replace("Bearer ", "");
            String[] parts = actualToken.split("-");
            if (parts.length >= 3) {
                return "user-" + parts[2];
            }
        } catch (Exception e) {
            log.warn("解析token失败", e);
        }
        return "unknown";
    }

    /**
     * 获取请求URL
     */
    private String getRequestUrl() {
        HttpServletRequest request = getRequest();
        if (request != null) {
            return request.getRequestURI();
        }
        return "";
    }

    /**
     * 获取HttpServletRequest
     */
    private HttpServletRequest getRequest() {
        try {
            ServletRequestAttributes attributes =
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            return attributes != null ? attributes.getRequest() : null;
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * 异步保存日志
     */
    private void saveLogAsync(SysOperationLog operationLog) {
        try {
            operationLogService.saveLog(operationLog);
        } catch (Exception e) {
            log.error("保存操作日志失败", e);
        }
    }
}
