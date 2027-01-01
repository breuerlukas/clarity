package de.lukasbreuer.clarity.api.web.settings;

import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class NotificationDraftTest {
  private final NotificationDraft stored = draft("smtp.breuer.example", 465,
    "office");

  @Test
  void keepsStoredPasswordForSavedLogin() {
    assertTrue(draft("SMTP.breuer.example", 465, "office")
      .hasLoginOf(stored.settings()));
  }

  /**
   * Otherwise a test mail would carry the password to any server named.
   */
  @Test
  void asksForPasswordOfAnotherLogin() {
    assertFalse(draft("smtp.attacker.example", 465, "office")
      .hasLoginOf(stored.settings()));
    assertFalse(draft("smtp.breuer.example", 587, "office")
      .hasLoginOf(stored.settings()));
    assertFalse(draft("smtp.breuer.example", 465, "someone")
      .hasLoginOf(stored.settings()));
  }

  private NotificationDraft draft(String host, int port, String username) {
    return NotificationDraft.parse(ApiRequestBody.create(new JSONObject()
      .put("enabled", true)
      .put("host", host)
      .put("port", port)
      .put("security", "SSL")
      .put("username", username)
      .put("password", "")
      .put("sender", "clarity@breuer.example")
      .put("recipient", "lukas@breuer.example")
      .put("language", "de")
      .put("consent_events", true)
      .put("sync_events", true)
      .put("price_events", true), null)).orElseThrow();
  }
}