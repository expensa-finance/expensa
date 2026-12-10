package com.expensa.backend.comum.seguranca;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;

/** bcrypt, com prefixo {@code {bcrypt}} no hash para dar para trocar de algoritmo depois. */
@Configuration(proxyBeanMethods = false)
class CodificadorDeSenhaConfig {

    @Bean
    PasswordEncoder codificadorDeSenha() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}
