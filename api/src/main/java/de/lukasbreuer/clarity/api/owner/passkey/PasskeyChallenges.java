package de.lukasbreuer.clarity.api.owner.passkey;

import com.google.common.cache.Cache;
import com.google.common.cache.CacheBuilder;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;

/**
 * The random values a device has to sign to log in. Each one works once and
 * for five minutes, so a recorded login cannot be replayed. They are capped
 * because anyone may ask for one.
 */
@Component
public final class PasskeyChallenges {
  private final Cache<String, Boolean> open = CacheBuilder.newBuilder()
    .expireAfterWrite(Duration.ofMinutes(5))
    .maximumSize(1000)
    .build();
  private final SecureRandom random = new SecureRandom();

  public String issue() {
    var bytes = new byte[32];
    random.nextBytes(bytes);
    var challenge = Base64.getUrlEncoder().withoutPadding()
      .encodeToString(bytes);
    open.put(challenge, true);
    return challenge;
  }

  public boolean redeem(String challenge) {
    return open.asMap().remove(challenge) != null;
  }
}