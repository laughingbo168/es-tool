package com.laughing.es.tool.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.List;

/**
 * Web MVC 配置 - SPA 路由配置
 */
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        List.of(
                "/",
                "/login",
                "/quick-search",
                "/server",
                "/engine",
                "/query",
                "/monitor",
                "/history",
                "/import",
                "/export",
                "/dsl-ref",
                "/templates",
                "/dsl-generator",
                "/index/list",
                "/index/template",
                "/index/create",
                "/index/scenario",
                "/index/import",
                "/index/logs",
                "/system/user",
                "/system/role",
                "/system/log",
                "/estool",
                "/estool/",
                "/estool/login",
                "/estool/quick-search",
                "/estool/server",
                "/estool/engine",
                "/estool/query",
                "/estool/monitor",
                "/estool/history",
                "/estool/import",
                "/estool/export",
                "/estool/dsl-ref",
                "/estool/templates",
                "/estool/dsl-generator",
                "/estool/index/list",
                "/estool/index/template",
                "/estool/index/create",
                "/estool/index/scenario",
                "/estool/index/import",
                "/estool/index/logs",
                "/estool/system/user",
                "/estool/system/role",
                "/estool/system/log"
        ).forEach(path -> registry.addViewController(path).setViewName("forward:/estool/index.html"));
    }
}
