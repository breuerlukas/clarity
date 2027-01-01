package de.lukasbreuer.clarity.api.web.business;

import de.lukasbreuer.clarity.api.business.mail.MailSecurity;
import de.lukasbreuer.clarity.api.business.mail.Mailbox;
import de.lukasbreuer.clarity.api.secret.SecretBox;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class MailboxDraftTest {
  private final SecretBox secretBox = SecretBox.of(new byte[32]);
  private final Mailbox mailbox = Mailbox.create(UUID.randomUUID(),
    UUID.randomUUID(), "imap.breuer.example", 993, MailSecurity.SSL, "office",
    secretBox.encrypt("secret"), "INBOX", null, null, null, 0);

  @Test
  void usesStoredPasswordForSavedLogin() {
    assertEquals("secret", draft("IMAP.breuer.example", 993, "office")
      .withPasswordOf(mailbox, secretBox).orElseThrow().password());
  }

  /**
   * Otherwise the password could be sent to any server a request names.
   */
  @Test
  void keepsStoredPasswordFromAnotherLogin() {
    assertTrue(draft("imap.attacker.example", 993, "office")
      .withPasswordOf(mailbox, secretBox).isEmpty());
    assertTrue(draft("imap.breuer.example", 143, "office")
      .withPasswordOf(mailbox, secretBox).isEmpty());
    assertTrue(draft("imap.breuer.example", 993, "someone")
      .withPasswordOf(mailbox, secretBox).isEmpty());
  }

  private MailboxDraft draft(String host, int port, String username) {
    return MailboxDraft.parseServer(ApiRequestBody.create(new JSONObject()
      .put("host", host)
      .put("port", port)
      .put("security", "SSL")
      .put("username", username)
      .put("password", ""), null)).orElseThrow();
  }
}