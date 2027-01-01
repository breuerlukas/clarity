package de.lukasbreuer.clarity.api.business.mail;

import lombok.RequiredArgsConstructor;

import java.util.Optional;
import java.util.UUID;

/**
 * How far one folder has been read during a check, written down after every
 * mail. A check that is cut short (a restart, a mail that takes the api
 * down) goes on behind the last mail it finished instead of starting the
 * whole batch again and again.
 */
@RequiredArgsConstructor(staticName = "of")
final class MailFolderProgress {
  private final MailFolderCursorRepository cursorRepository;
  private final Mailbox mailbox;
  private final String folderName;
  private final long uidValidity;

  /**
   * Empty if the folder was never read or its UIDs changed since.
   */
  Optional<Long> lastUid() {
    return cursorRepository.findByMailboxIdAndFolder(mailbox.id(), folderName)
      .join()
      .filter(cursor -> cursor.isValidFor(uidValidity))
      .map(MailFolderCursor::lastUid);
  }

  void advanceTo(long lastUid) {
    var cursor = cursorRepository.findByMailboxIdAndFolder(mailbox.id(),
      folderName).join().orElseGet(() -> MailFolderCursor.create(
        UUID.randomUUID(), mailbox.id(), folderName, uidValidity, 0));
    cursor.advance(uidValidity, lastUid);
    cursorRepository.save(cursor).join();
  }
}