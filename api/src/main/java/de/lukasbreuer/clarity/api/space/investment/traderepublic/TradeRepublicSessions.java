package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import de.lukasbreuer.clarity.api.secret.SecretBox;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Opens and seals the session cookies of a link with the {@link SecretBox},
 * since they grant read access to the depot.
 */
@Component
@RequiredArgsConstructor
public final class TradeRepublicSessions {
  private final SecretBox secretBox;

  public TradeRepublicCookies cookies(TradeRepublicLink link) {
    return link.encryptedCookies() == null ? TradeRepublicCookies.empty() :
      TradeRepublicCookies.fromJson(secretBox.decrypt(
        link.encryptedCookies()));
  }

  public String seal(TradeRepublicCookies cookies) {
    return secretBox.encrypt(cookies.toJson());
  }
}
