package de.lukasbreuer.clarity.api.business.invoice.reading;

import lombok.NoArgsConstructor;

import java.io.IOException;
import java.io.Writer;

/**
 * The text PDFBox writes out of a PDF, up to a limit. A PDF of a few
 * kilobytes can unfold into gigabytes of text; no invoice is that long, so
 * the text ends at the limit and PDFBox is told to stop.
 */
@NoArgsConstructor(staticName = "create")
final class PdfText extends Writer {
  private static final int MAXIMUM_LENGTH = 200_000;

  private final StringBuilder text = new StringBuilder();

  /**
   * @throws IOException Once the limit is reached, which stops PDFBox
   */
  @Override
  public void write(char[] characters, int offset, int length)
    throws IOException {
    var kept = Math.min(length, MAXIMUM_LENGTH - text.length());
    text.append(characters, offset, kept);
    if (kept < length) {
      throw new IOException("The PDF holds more text than an invoice");
    }
  }

  /**
   * The text is kept in memory, so there is nothing to flush.
   */
  @Override
  public void flush() {
  }

  /**
   * The text is kept in memory, so there is nothing to close.
   */
  @Override
  public void close() {
  }

  boolean isFull() {
    return text.length() >= MAXIMUM_LENGTH;
  }

  String collected() {
    return text.toString();
  }
}