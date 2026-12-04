package com.laughing.es.tool.annotation;

import java.lang.annotation.*;

/**
 * 操作日志注解
 * 用于标记需要记录操作日志的方法
 */
@Target({ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
@Documented
public @interface OperationLog {

    /**
     * 操作模块（如：集群管理、索引管理等）
     */
    String module();

    /**
     * 操作类型（CREATE/UPDATE/DELETE/QUERY）
     */
    String type() default "QUERY";

    /**
     * 操作描述（支持SpEL表达式）
     * 例如："新增服务器: #server.name"
     */
    String description() default "";
}
