package com.laughing.es.tool.domain.dto;

import lombok.Data;

/**
 * 用户DTO
 */
@Data
public class UserDTO {
    private Long id;
    private String username;
    private String realName;
    private String email;
    private String phone;
    private Long roleId;
    private String roleName;
    private String status;
}
