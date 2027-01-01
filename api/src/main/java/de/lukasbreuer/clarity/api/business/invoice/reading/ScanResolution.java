package de.lukasbreuer.clarity.api.business.invoice.reading;

import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.pdmodel.common.PDRectangle;

/**
 * The resolution a PDF page is rendered at for Tesseract: 300 DPI, which it
 * reads best, or less for a page so large that its image would not fit into
 * a sensible amount of memory. A page can claim any size it likes, and up to
 * A3 nothing changes.
 */
@RequiredArgsConstructor(staticName = "of")
final class ScanResolution {
  private static final float PREFERRED_DPI = 300;
  private static final float POINTS_PER_INCH = 72;
  private static final double MAXIMUM_PIXELS = 20_000_000;

  private final PDRectangle page;

  float dpi() {
    return (float) Math.min(PREFERRED_DPI,
      Math.sqrt(MAXIMUM_PIXELS / squareInches()));
  }

  private double squareInches() {
    return Math.abs((double) page.getWidth() * page.getHeight()) /
      (POINTS_PER_INCH * POINTS_PER_INCH);
  }
}