package com.networkiq.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.TrustManagerFactory;
import javax.net.ssl.X509TrustManager;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.cert.Certificate;
import java.security.cert.CertificateException;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.util.Collection;

@Slf4j
public final class InternalServiceClientFactory {

    private static final String[] CA_ENV_VARS = {
            "SSL_CERT_FILE",
            "NODE_EXTRA_CA_CERTS",
            "REQUESTS_CA_BUNDLE",
            "CURL_CA_BUNDLE"
    };

    private static final String[] FALLBACK_CA_PATHS = {
            "/etc/pki/ca-trust/source/anchors/vercel-proxy-ca.pem",
            "/etc/pki/tls/certs/ca-bundle.crt",
            "/etc/ssl/certs/ca-certificates.crt",
            "/etc/pki/ca-trust/extracted/pem/tls-ca-bundle.pem"
    };

    private InternalServiceClientFactory() {
    }

    public static RestTemplate create(int connectTimeoutMs, int readTimeoutMs) {
        SSLSocketFactory customSocketFactory = buildCombinedSocketFactory();
        SimpleClientHttpRequestFactory factory = customSocketFactory == null
                ? new SimpleClientHttpRequestFactory()
                : new SimpleClientHttpRequestFactory() {
                    @Override
                    protected void prepareConnection(HttpURLConnection connection, String httpMethod) throws IOException {
                        if (connection instanceof HttpsURLConnection https) {
                            https.setSSLSocketFactory(customSocketFactory);
                        }
                        super.prepareConnection(connection, httpMethod);
                    }
                };
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);
        return new RestTemplate(factory);
    }

    private static SSLSocketFactory buildCombinedSocketFactory() {
        String caPath = findCaBundlePath();
        if (caPath == null) {
            return null;
        }
        try {
            X509TrustManager defaultTm = loadTrustManager(null);
            KeyStore extraKs = KeyStore.getInstance(KeyStore.getDefaultType());
            extraKs.load(null, null);

            CertificateFactory cf = CertificateFactory.getInstance("X.509");
            int idx = 0;
            try (InputStream in = Files.newInputStream(Path.of(caPath))) {
                Collection<? extends Certificate> certs = cf.generateCertificates(in);
                for (Certificate cert : certs) {
                    extraKs.setCertificateEntry("extra-ca-" + (idx++), cert);
                }
            }
            if (idx == 0) {
                return null;
            }

            X509TrustManager extraTm = loadTrustManager(extraKs);
            X509TrustManager combined = new X509TrustManager() {
                @Override
                public void checkClientTrusted(X509Certificate[] chain, String authType) throws CertificateException {
                    try {
                        defaultTm.checkClientTrusted(chain, authType);
                    } catch (CertificateException ex) {
                        extraTm.checkClientTrusted(chain, authType);
                    }
                }

                @Override
                public void checkServerTrusted(X509Certificate[] chain, String authType) throws CertificateException {
                    try {
                        defaultTm.checkServerTrusted(chain, authType);
                    } catch (CertificateException ex) {
                        extraTm.checkServerTrusted(chain, authType);
                    }
                }

                @Override
                public X509Certificate[] getAcceptedIssuers() {
                    X509Certificate[] a = defaultTm.getAcceptedIssuers();
                    X509Certificate[] b = extraTm.getAcceptedIssuers();
                    X509Certificate[] merged = new X509Certificate[a.length + b.length];
                    System.arraycopy(a, 0, merged, 0, a.length);
                    System.arraycopy(b, 0, merged, a.length, b.length);
                    return merged;
                }
            };

            SSLContext ctx = SSLContext.getInstance("TLS");
            ctx.init(null, new TrustManager[]{combined}, null);
            log.info("Loaded {} extra CA certificate(s) from {} for internal service HTTPS calls", idx, caPath);
            return ctx.getSocketFactory();
        } catch (Exception ex) {
            log.warn("Could not load extra CA bundle from {} ({}); falling back to default JVM truststore", caPath, ex.getMessage());
            return null;
        }
    }

    private static String findCaBundlePath() {
        for (String envVar : CA_ENV_VARS) {
            String value = System.getenv(envVar);
            if (value != null && !value.isBlank() && Files.isRegularFile(Path.of(value.trim()))) {
                return value.trim();
            }
        }
        for (String fallback : FALLBACK_CA_PATHS) {
            if (Files.isRegularFile(Path.of(fallback))) {
                return fallback;
            }
        }
        return null;
    }

    private static X509TrustManager loadTrustManager(KeyStore ks) throws Exception {
        TrustManagerFactory tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        tmf.init(ks);
        for (TrustManager tm : tmf.getTrustManagers()) {
            if (tm instanceof X509TrustManager x509) {
                return x509;
            }
        }
        throw new IllegalStateException("No X509TrustManager available");
    }
}
