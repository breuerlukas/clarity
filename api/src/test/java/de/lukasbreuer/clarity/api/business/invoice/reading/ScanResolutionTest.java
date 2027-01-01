package de.lukasbreuer.clarity.api.business.invoice.reading;

import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class ScanResolutionTest {
  private static final float POINTS_PER_INCH = 72;

  @Test
  void rendersUsualPagesAtFullResolution() {
    assertEquals(300, ScanResolution.of(PDRectangle.A4).dpi());
    assertEquals(300, ScanResolution.of(PDRectangle.A3).dpi());
    assertEquals(300, ScanResolution.of(new PDRectangle(0, 0)).dpi());
  }

  /**
   * A page of 139 by 139 inches would be 1.7 gigapixels at 300 DPI.
   */
  @Test
  void rendersHugePagesSmaller() {
    var page = new PDRectangle(10_000, 10_000);
    var side = page.getWidth() / POINTS_PER_INCH *
      ScanResolution.of(page).dpi();
    assertTrue(side * side <= 20_000_000);
    assertTrue(side * side > 19_000_000);
  }
}