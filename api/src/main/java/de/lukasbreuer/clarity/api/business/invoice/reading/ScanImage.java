package de.lukasbreuer.clarity.api.business.invoice.reading;

import lombok.RequiredArgsConstructor;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;
import java.util.Set;

/**
 * An image on its way to Tesseract, looked at before it is handed over.
 * Tesseract tries whatever it is given, and an image of a few kilobytes can
 * unfold into gigabytes of pixels. Only the header is read here, which tells
 * the format and the size without decoding a single pixel.
 */
@RequiredArgsConstructor(staticName = "of")
final class ScanImage {
  private static final Set<String> FORMATS = Set.of("png", "jpeg");
  private static final long MAXIMUM_PIXELS = 40_000_000;

  private final byte[] content;

  /**
   * Whether it is a PNG or JPEG no larger than a scanner or a camera makes.
   */
  boolean isReadable() {
    try (var stream = new MemoryCacheImageInputStream(
      new ByteArrayInputStream(content))) {
      var readers = ImageIO.getImageReaders(stream);
      return readers.hasNext() && isReadable(readers.next(), stream);
    } catch (IOException | RuntimeException exception) {
      return false;
    }
  }

  private boolean isReadable(ImageReader reader, ImageInputStream stream)
    throws IOException {
    try {
      reader.setInput(stream, true, true);
      return FORMATS.contains(reader.getFormatName()
        .toLowerCase(Locale.ROOT)) && pixels(reader) <= MAXIMUM_PIXELS;
    } finally {
      reader.dispose();
    }
  }

  private long pixels(ImageReader reader) throws IOException {
    return (long) reader.getWidth(0) * reader.getHeight(0);
  }
}