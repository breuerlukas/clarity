package de.lukasbreuer.clarity.api.business.mail;

import de.lukasbreuer.clarity.api.log.Log;
import jakarta.mail.Folder;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Store;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.function.Consumer;

/**
 * Reads the new mails of one folder, read-only: the folder is opened with
 * EXAMINE, so nothing is marked as seen, moved or deleted. The first read
 * goes back 90 days; later ones take the mails after the cursor, a limited
 * number per run, so a full mailbox is worked through over several runs.
 * The cursor moves on after every mail, whether it could be read or not, so
 * no mail is tried twice.
 */
@Component
@RequiredArgsConstructor(staticName = "create")
public final class MailFolderReader {
  private static final Duration FIRST_READ = Duration.ofDays(90);
  private static final int MAXIMUM_MAILS_PER_RUN = 100;
  private static final int MAXIMUM_MAIL_BYTES = 25 * 1024 * 1024;

  private final Log log;
  private final MailFolderCursorRepository cursorRepository;
  private final MailParser mailParser;

  /**
   * @throws jakarta.mail.FolderNotFoundException If the folder is gone
   */
  public void read(
    Store store, Mailbox mailbox, String folderName,
    Consumer<ReceivedMail> consumer
  ) throws MessagingException {
    var folder = store.getFolder(folderName);
    folder.open(Folder.READ_ONLY);
    try {
      read(mailbox, folderName, OpenMailFolder.of(folder), consumer);
    } finally {
      folder.close(false);
    }
  }

  /**
   * A first read that got through every mail moves the cursor to the end of
   * the folder, so older mails beyond the 90 days are never fetched.
   */
  private void read(
    Mailbox mailbox, String folderName, OpenMailFolder folder,
    Consumer<ReceivedMail> consumer
  ) throws MessagingException {
    var progress = MailFolderProgress.of(cursorRepository, mailbox,
      folderName, folder.uidValidity());
    var lastUid = progress.lastUid();
    var pending = folder.pending(lastUid, Instant.now().minus(FIRST_READ),
      MAXIMUM_MAILS_PER_RUN);
    for (var message : pending) {
      handOn(folder, message, consumer);
      progress.advanceTo(folder.uid(message));
    }
    if (lastUid.isEmpty() && pending.size() < MAXIMUM_MAILS_PER_RUN) {
      progress.advanceTo(folder.newestUid());
    }
  }

  /**
   * A mail that cannot be read is skipped rather than blocking the folder,
   * also one whose attachments exhaust the memory or the stack.
   */
  private void handOn(
    OpenMailFolder folder, Message message, Consumer<ReceivedMail> consumer
  ) {
    try {
      if (message.getSize() <= MAXIMUM_MAIL_BYTES) {
        consumer.accept(mailParser.parse(message));
      }
    } catch (MessagingException | IOException | RuntimeException |
      OutOfMemoryError | StackOverflowError exception) {
      log.warning("Skipped mail " + folder.uid(message) + ": " +
        exception.getMessage());
    }
  }
}