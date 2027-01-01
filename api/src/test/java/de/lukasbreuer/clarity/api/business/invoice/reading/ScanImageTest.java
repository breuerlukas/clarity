package de.lukasbreuer.clarity.api.business.invoice.reading;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.CRC32;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class ScanImageTest {
  private static final byte[] PNG_SIGNATURE =
    {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n'};

  @Test
  void acceptsScan() throws IOException {
    assertTrue(ScanImage.of(ScannedInvoice.of(List.of("INVOICE")).png())
      .isReadable());
  }

  /**
   * A few bytes that claim 900 megapixels, as an image bomb does.
   */
  @Test
  void refusesImageLargerThanAnyScan() throws IOException {
    assertFalse(ScanImage.of(pngHeader(30_000, 30_000)).isReadable());
  }

  /**
   * Tesseract takes text on its standard input for a list of files to open.
   */
  @Test
  void refusesWhatIsNoPngOrJpeg() {
    assertFalse(ScanImage.of("/etc/hostname\n".getBytes(
      StandardCharsets.UTF_8)).isReadable());
    assertFalse(ScanImage.of("GIF89a".getBytes(StandardCharsets.UTF_8))
      .isReadable());
    assertFalse(ScanImage.of(new byte[0]).isReadable());
  }

  private byte[] pngHeader(int width, int height) throws IOException {
    var header = new ByteArrayOutputStream();
    var chunk = new DataOutputStream(header);
    chunk.writeBytes("IHDR");
    chunk.writeInt(width);
    chunk.writeInt(height);
    chunk.write(new byte[] {8, 2, 0, 0, 0});
    return png(header.toByteArray());
  }

  private byte[] png(byte[] header) throws IOException {
    var checksum = new CRC32();
    checksum.update(header);
    var png = new ByteArrayOutputStream();
    var output = new DataOutputStream(png);
    output.write(PNG_SIGNATURE);
    output.writeInt(header.length - 4);
    output.write(header);
    output.writeInt((int) checksum.getValue());
    return png.toByteArray();
  }
}