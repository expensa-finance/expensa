package com.expensa.backend.comum.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Relógio da aplicação. Quem precisa de "agora" recebe o {@link Clock} injetado em
 * vez de chamar {@code Instant.now()}, para os testes poderem controlar o tempo
 * (por exemplo, o fim do bloqueio de login).
 */
@Configuration(proxyBeanMethods = false)
class RelogioConfig {

    @Bean
    Clock relogio() {
        return Clock.systemUTC();
    }
}
