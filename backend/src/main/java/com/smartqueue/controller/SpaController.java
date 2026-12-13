package com.smartqueue.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Forwards React Router client-side routes to index.html when served from Spring Boot.
 */
@Controller
public class SpaController {

    @GetMapping({
            "/",
            "/login/{*path}",
            "/register/{*path}",
            "/customer/{*path}",
            "/owner/{*path}",
            "/q/{*path}",
            "/join-queue"
    })
    public String forwardSpaRoutes() {
        return "forward:/index.html";
    }
}
