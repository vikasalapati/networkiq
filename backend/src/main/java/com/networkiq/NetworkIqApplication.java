package com.networkiq;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@SpringBootApplication
public class NetworkIqApplication {

    public static void main(String[] args) {
        configureDatasourceFromEnv();
        SpringApplication.run(NetworkIqApplication.class, args);
    }

    /**
     * Automatically translates standard cloud Postgres connection strings
     * (POSTGRES_URL_NON_POOLING, DATABASE_URL, POSTGRES_URL) into Spring JDBC
     * properties when SPRING_DATASOURCE_URL is not explicitly set.
     */
    static void configureDatasourceFromEnv() {
        String explicitJdbc = System.getenv("SPRING_DATASOURCE_URL");
        if (explicitJdbc != null && !explicitJdbc.isBlank()) {
            System.out.println("[NetworkIQ] Using explicit SPRING_DATASOURCE_URL");
            return;
        }

        String[] candidates = {"POSTGRES_URL_NON_POOLING", "DATABASE_URL", "POSTGRES_URL"};
        for (String envName : candidates) {
            String raw = System.getenv(envName);
            if (raw == null || raw.isBlank()) {
                continue;
            }
            if (applyParsedPostgresUrl(envName, raw.trim())) {
                return;
            }
        }

        String pgHost = firstNonBlank(System.getenv("PGHOST"), System.getenv("POSTGRES_HOST"));
        if (pgHost != null) {
            System.out.println("[NetworkIQ] Using PGHOST/POSTGRES_HOST datasource config (host=" + pgHost + ")");
        } else {
            System.out.println("[NetworkIQ] WARNING: No SPRING_DATASOURCE_URL, DATABASE_URL, POSTGRES_URL, or PGHOST set; defaulting to localhost:5432/networkiq");
        }
    }

    static boolean applyParsedPostgresUrl(String sourceName, String rawUrl) {
        try {
            if (rawUrl.startsWith("jdbc:postgresql://")) {
                System.setProperty("spring.datasource.url", rawUrl);
                System.out.println("[NetworkIQ] Using JDBC URL from " + sourceName);
                return true;
            }
            if (!rawUrl.startsWith("postgres://") && !rawUrl.startsWith("postgresql://")) {
                System.err.println("[NetworkIQ] Skipping " + sourceName + ": unsupported URI scheme");
                return false;
            }

            URI uri = URI.create(rawUrl);
            String host = uri.getHost();
            if (host == null || host.isBlank()) {
                System.err.println("[NetworkIQ] Skipping " + sourceName + ": missing host");
                return false;
            }

            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String rawPath = uri.getPath();
            String database = (rawPath != null && rawPath.length() > 1) ? rawPath.substring(1) : "postgres";

            String userInfo = uri.getRawUserInfo();
            if (userInfo != null && !userInfo.isBlank()) {
                int sep = userInfo.indexOf(':');
                String username = sep >= 0 ? userInfo.substring(0, sep) : userInfo;
                String password = sep >= 0 ? userInfo.substring(sep + 1) : "";
                username = URLDecoder.decode(username, StandardCharsets.UTF_8);
                password = URLDecoder.decode(password, StandardCharsets.UTF_8);
                if (isBlank(System.getenv("SPRING_DATASOURCE_USERNAME"))) {
                    System.setProperty("spring.datasource.username", username);
                }
                if (isBlank(System.getenv("SPRING_DATASOURCE_PASSWORD"))) {
                    System.setProperty("spring.datasource.password", password);
                }
            }

            List<String> params = new ArrayList<>();
            boolean hasSslMode = false;
            boolean hasPrepareThreshold = false;
            boolean isPgBouncer = (port == 6543);
            String rawQuery = uri.getRawQuery();
            if (rawQuery != null && !rawQuery.isBlank()) {
                for (String pair : rawQuery.split("&")) {
                    if (pair.isBlank()) {
                        continue;
                    }
                    if (pair.startsWith("channel_binding=")) {
                        continue;
                    }
                    if (pair.startsWith("sslmode=")) {
                        hasSslMode = true;
                    }
                    if (pair.startsWith("prepareThreshold=")) {
                        hasPrepareThreshold = true;
                    }
                    if (pair.equals("pgbouncer=true")) {
                        isPgBouncer = true;
                        continue;
                    }
                    params.add(pair);
                }
            }

            boolean isLocalHost = host.equals("localhost") || host.equals("127.0.0.1") || host.equals("postgres");
            if (!hasSslMode && !isLocalHost) {
                params.add("sslmode=require");
            }
            if (isPgBouncer && !hasPrepareThreshold) {
                params.add("prepareThreshold=0");
            }

            String jdbcUrl = "jdbc:postgresql://" + host + ":" + port + "/" + database
                    + (params.isEmpty() ? "" : "?" + String.join("&", params));
            System.setProperty("spring.datasource.url", jdbcUrl);
            System.out.println("[NetworkIQ] Configured datasource from " + sourceName + " -> " + host + ":" + port + "/" + database);
            return true;
        } catch (Exception ex) {
            System.err.println("[NetworkIQ] Failed to parse " + sourceName + ": " + ex.getMessage());
            return false;
        }
    }

    private static String firstNonBlank(String a, String b) {
        if (!isBlank(a)) return a;
        if (!isBlank(b)) return b;
        return null;
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
