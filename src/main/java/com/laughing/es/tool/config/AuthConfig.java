package com.laughing.es.tool.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * 登录配置 - 超级管理员配置
 */
@Data
@Configuration
@ConfigurationProperties(prefix = "es-tool.auth")
public class AuthConfig {

    /**
     * 超级管理员用户名
     */
    private String username = "admin";

    /**
     * 超级管理员密码
     */
    private String password = "admin@abc123";
}