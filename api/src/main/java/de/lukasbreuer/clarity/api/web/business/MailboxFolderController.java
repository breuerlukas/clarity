package de.lukasbreuer.clarity.api.web.business;

import de.lukasbreuer.clarity.api.business.mail.Mailbox;
import de.lukasbreuer.clarity.api.business.mail.MailboxRepository;
import de.lukasbreuer.clarity.api.secret.SecretBox;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import de.lukasbreuer.clarity.api.web.request.UuidParameter;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/**
 * Logs in with the details the owner entered and lists the folders, so the
 * panel can offer them before a mailbox is saved. Error codes: 6000 invalid
 * mailbox, 6002 connection or login failed, 6004 the password is needed
 * again for another server or user name.
 */
@RestController
@RequiredArgsConstructor
public final class MailboxFolderController {
  private final MailboxRepository mailboxRepository;
  private final MailboxConnection connection;
  private final SecretBox secretBox;

  /**
   * For a saved mailbox an empty password uses the stored one, as long as
   * server and user name are the saved ones.
   */
  @RequestMapping(path = "/business/mailboxes/folders/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> findFolders(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var body = ApiRequestBody.of(payload, response);
    var draft = MailboxDraft.parseServer(body);
    var mailboxId = UuidParameter.parse(body.getString("id", 36));
    if (draft.isEmpty()) {
      return ApiResponse.error(6000).future();
    }
    if (draft.get().hasPassword()) {
      return connection.folders(draft.get());
    }
    return mailboxId.map(id -> findFolders(draft.get(), id))
      .orElseGet(() -> ApiResponse.error(6000).future());
  }

  private CompletableFuture<ApiResponse> findFolders(
    MailboxDraft draft, UUID mailboxId
  ) {
    return mailboxRepository.findById(mailboxId)
      .thenCompose(mailbox -> mailbox
        .map(stored -> findFolders(draft, stored))
        .orElseGet(() -> ApiResponse.error(6000).future()));
  }

  private CompletableFuture<ApiResponse> findFolders(
    MailboxDraft draft, Mailbox mailbox
  ) {
    return draft.withPasswordOf(mailbox, secretBox).map(connection::folders)
      .orElseGet(() -> ApiResponse.error(6004).future());
  }
}